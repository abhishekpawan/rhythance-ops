// Signing up and the other ways into an account (R-10, gate), in English and in French:
//   /signup               a jobseeker signs up (the form's own checks, an address that is taken, the server's answer)
//   /verification-pending where the person is sent next
//   /forgot-password      asks for a reset link (the auth service has no mail server here; the screen's own answer)
//   /reset-password       a recovery link (made without mail) sets a new password; a bad link says so
//   /complete-signup      an invited recruiter opens the invitation, verifies a phone number with the code the stand-in
//                         approves (000000) and sets a password
// Sign-in itself is in sign-in.spec.ts. Accounts made here have the address prefix `journey.` and are removed after each
// test. No message leaves this machine: the phone codes and the e-mails go to the recorders.
import { expect, test as base } from "../support/fixtures";
import { PASSWORD, SMS_CODE } from "../support/accounts";
import { screenText } from "../support/screen";
import {
  verifyPhone,
  accountByEmail,
  bodyOf,
  makeAccount,
  makeInvitedAccount,
  recoveryToken,
  sessionTokens,
  storedAccount,
  sweepAccounts,
  watchCalls,
} from "../support/auth-screens";

base.describe.configure({ mode: "serial" });

const WORDS = {
  en: {
    mismatch: "Passwords do not match",
    short: "Password must be at least 8 characters",
    upper: "Password must contain at least one uppercase letter",
    taken:
      "This email is already registered. Please use a different email or log in.",
    checkEmail: "Check your email",
    invalidLink: "Invalid Reset Link",
    verifyPhone: "Verify Phone Number",
    verifyCode: "Verify Code",
  },
  fr: {
    mismatch: "Les mots de passe ne correspondent pas",
    short: "Le mot de passe doit contenir au moins 8 caractères",
    upper: "Le mot de passe doit contenir au moins une lettre majuscule",
    // the screen holds this sentence in English whatever the language (inbox row from R-10)
    taken:
      "This email is already registered. Please use a different email or log in.",
    checkEmail: "Vérifiez votre email",
    invalidLink: "Lien de r\u00e9initialisation invalide",
    verifyPhone: "V\u00e9rifier le num\u00e9ro de t\u00e9l\u00e9phone",
    verifyCode: "V\u00e9rifier le code",
  },
} as const;

const NEW_PASSWORD = "Journey-Passw0rd9";
const SIGNUP_EMAIL = "journey.signup@example.test";

for (const language of ["en", "fr"] as const) {
  const W = WORDS[language];

  base.describe(`sign up in ${language}`, () => {
    base.use({ language });
    base.afterEach(() => sweepAccounts());

    base(
      "the form refuses what it should before anything is sent",
      async ({ page }) => {
        const calls = watchCalls(page);
        await page.goto("/signup");
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await page.locator("#name").fill("Signup Journey");
        await page.locator("#email").fill(SIGNUP_EMAIL);
        await page.locator("#password").fill("short");
        await page.locator("#confirmPassword").fill("other");
        await expect(
          page.locator(".error-message", { hasText: W.short })
        ).toBeVisible();
        await page.locator("#password").fill("longenough1");
        await expect(
          page.locator(".error-message", { hasText: W.upper })
        ).toBeVisible();
        await page.locator("#password").fill(NEW_PASSWORD);
        await page.locator("#confirmPassword").fill(NEW_PASSWORD + "x");
        await expect(
          page.locator(".error-message", { hasText: W.mismatch })
        ).toBeVisible();
        await page.locator('form button[type="submit"]').click();
        expect(calls.of("POST", /register$/)).toHaveLength(0);
        expect(await accountByEmail(SIGNUP_EMAIL)).toBeUndefined();
      }
    );

    base(
      "an address that has an account is refused, in English in both languages",
      async ({ page }) => {
        await page.goto("/signup");
        await page.locator("#email").fill("admin@example.test");
        await expect(page.locator(".error-message")).toContainText(W.taken);
        await expect(page.locator('form button[type="submit"]')).toBeDisabled();
      }
    );

    base(
      "a jobseeker signs up and is sent to the verification page",
      async ({ page }) => {
        const calls = watchCalls(page);
        await page.goto("/signup");
        await page.locator("#name").fill("Signup Journey");
        await page.locator("#email").fill(SIGNUP_EMAIL);
        await expect(page.locator(".success-icon").first()).toBeVisible();
        await verifyPhone(page, "+1 416 555 0142", W);
        await page.locator("#password").fill(NEW_PASSWORD);
        await page.locator("#confirmPassword").fill(NEW_PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await expect(page).toHaveURL(/\/verification-pending$/);
        const sent = calls.of("POST", /register$/);
        expect(sent).toHaveLength(1);
        expect(bodyOf(sent[0])).toMatchObject({
          email: SIGNUP_EMAIL,
          password: NEW_PASSWORD,
          name: "Signup Journey",
          phoneNumber: "+14165550142",
        });
        const stored = await accountByEmail(SIGNUP_EMAIL);
        expect(stored?.app_metadata.user_type, JSON.stringify(stored)).toBe("jobseeker");
        expect(stored?.app_metadata.user_role).toEqual([]);
        expect(stored?.user_metadata.name).toBe("Signup Journey");
        expect(stored?.user_metadata.phoneNumber).toBe("+14165550142");
        expect(stored?.user_metadata.phoneNumber).toBe("+14165550142");
        expect(stored?.app_metadata.twofa_phone).toBeUndefined();
        await expect(page.locator(".auth-card-title")).toHaveText(W.checkEmail);
        expect(await screenText(page, ".centered-card")).toMatchSnapshot([
          "auth",
          `verification-pending.${language}.txt`,
        ]);
      }
    );
  });

  base.describe(`reset a password in ${language}`, () => {
    base.use({ language });
    base.afterEach(() => sweepAccounts());

    base("the request page says to check the e-mail", async ({ page }) => {
      const made = await makeAccount({
        tag: "forgot",
        type: "jobseeker",
        name: "Forgot Journey",
      });
      await page.goto("/forgot-password");
      await page.locator("#email").fill(made.email);
      await page.locator('form button[type="submit"]').click();
      await expect(page.locator(".auth-card-title")).toHaveText(W.checkEmail);
      expect(await screenText(page, ".centered-card")).toMatchSnapshot([
        "auth",
        `forgot-sent.${language}.txt`,
      ]);
    });

    base(
      "a recovery link opens the form; a new password is set and works",
      async ({ page }) => {
        const made = await makeAccount({
          tag: "reset",
          type: "jobseeker",
          name: "Reset Journey",
        });
        const token = await recoveryToken(made.email);
        await page.goto(`/reset-password?token=${token}&type=recovery`);
        await expect(page.locator("#password")).toBeVisible({
          timeout: 45_000,
        });
        await page.locator("#password").fill(NEW_PASSWORD);
        await page.locator("#confirmPassword").fill(NEW_PASSWORD + "x");
        await page.locator('form button[type="submit"]').click();
        await expect(
          page.locator(".error-message", { hasText: W.mismatch })
        ).toBeVisible();
        await page.locator("#confirmPassword").fill(NEW_PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await expect(page.locator("#password")).toHaveCount(0);
        expect(await screenText(page, ".centered-card")).toMatchSnapshot([
          "auth",
          `reset-done.${language}.txt`,
        ]);
        // the new password signs in, the old one no longer does
        await sessionTokens(made.email, NEW_PASSWORD);
        const old = await fetch(
          `${process.env.E2E_SERVER_URL}/api/auth/login`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: made.email, password: PASSWORD }),
          }
        );
        expect(old.status).toBe(401);
      }
    );

    base("a link with no token says it is not valid", async ({ page }) => {
      await page.goto("/reset-password");
      await expect(page.locator("#password")).toHaveCount(0);
      await expect(page.locator(".auth-card-title")).toHaveText(W.invalidLink, {
        timeout: 45_000,
      });
      expect(await screenText(page, ".centered-card")).toMatchSnapshot([
        "auth",
        `reset-invalid.${language}.txt`,
      ]);
    });
  });
}

base.describe("complete sign-up of an invited recruiter", () => {
  base.use({ language: "en" });
  base.afterEach(() => sweepAccounts());

  base(
    "the invitation, the phone code and a password finish the account",
    async ({ page }) => {
      const made = await makeInvitedAccount({
        tag: "invited",
        name: "Invited Journey",
      });
      const { access, refresh } = await sessionTokens(made.email);
      const calls = watchCalls(page);
      await page.goto(
        `/complete-signup?access_token=${access}&refresh_token=${refresh}&type=invite`
      );
      await expect(page.locator("#password")).toBeVisible({ timeout: 45_000 });
      await verifyPhone(page, "+1 416 555 0141", WORDS.en);
      await page.locator("#password").fill(NEW_PASSWORD);
      await page.locator("#confirmPassword").fill(NEW_PASSWORD);
      await page.locator('form button[type="submit"]').click();
      await expect(page.locator(".auth-card-title")).toContainText("Account");
      const sent = calls.of("POST", /complete-onboarding$/);
      expect(sent).toHaveLength(1);
      expect(bodyOf(sent[0])).toEqual({
        password: NEW_PASSWORD,
        phoneNumber: "+14165550141",
      });
      // the code is entered with the person's own id, so the server keeps the proof of that number
      const proof = calls.of("POST", /verify-otp$/);
      expect(proof).toHaveLength(1);
      expect(bodyOf(proof[0])).toEqual({
        phoneNumber: "+14165550141",
        code: SMS_CODE,
        userId: made.id,
      });
      const stored = await storedAccount(made.id);
      expect(stored.user_metadata.onboarding_complete).toBe(true);
      expect(stored.user_metadata.phone_verified).toBe(true);
      expect(stored.app_metadata.twofa_phone).toBe("+14165550141");
      expect(stored.app_metadata.verified_phone).toBeUndefined();
      expect(await screenText(page, ".centered-card")).toMatchSnapshot([
        "auth",
        "complete-signup-done.en.txt",
      ]);
    }
  );

  base("a staff account that was not invited is told it cannot be set up here and nothing is stored", async ({ page }) => {
    const made = await makeAccount({
      tag: "notinvited",
      type: "recruiter",
      name: "Not Invited Journey",
      userMetadata: { onboarding_complete: false, phone_verified: false },
    });
    const { access, refresh } = await sessionTokens(made.email);
    await page.goto(
      `/complete-signup?access_token=${access}&refresh_token=${refresh}&type=invite`
    );
    await expect(page.locator("#password")).toBeVisible({ timeout: 45_000 });
    await verifyPhone(page, "+1 416 555 0142", WORDS.en);
    await page.locator("#password").fill(NEW_PASSWORD);
    await page.locator("#confirmPassword").fill(NEW_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page.locator(".error-container")).toContainText(
      "This account cannot be set up from this page"
    );
    const stored = await storedAccount(made.id);
    expect(stored.user_metadata.onboarding_complete).toBe(false);
    expect(stored.app_metadata.twofa_phone).toBeUndefined();
    expect(stored.app_metadata.verified_phone).toBeUndefined();
  });

  base("an address with no invitation is told so", async ({ page }) => {
    await page.goto("/complete-signup");
    await expect(page.locator(".auth-card-title")).toBeVisible();
    expect(await screenText(page, ".centered-card")).toMatchSnapshot([
      "auth",
      "complete-signup-invalid.en.txt",
    ]);
  });
});
