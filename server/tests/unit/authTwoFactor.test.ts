// R-10: the pure parts of the two-step login (services/staffTwoFactor.ts), the staff-address rule
// (utils/recruiterEmail.ts) and the sign-in error codes (routes/authSignIn.ts). Which number a code goes to is decided
// here: for staff the pinned one only (DEV-14, inbox 169), never the profile's and never one the caller sends.
import { describe, expect, it, vi } from "vitest";

const settings = vi.hoisted(() => {
  process.env.SUPABASE_URL = "http://127.0.0.1:9";
  process.env.SUPABASE_SERVICE_KEY = "unit-test-fake-key";
  process.env.SUPABASE_ANON_KEY = "unit-test-fake-key";
  return { values: {} as Record<string, string> };
});
vi.mock("../../src/services/portalSettings.js", () => ({
  getPortalSettingSync: (key: string) => settings.values[key] ?? "",
}));
import { isRecruiterEmail } from "../../src/utils/recruiterEmail.js";
import {
  isStaffUser,
  mayPinFirstNumber,
  pinnedPhone,
  sessionIdFromToken,
  twoFactorPhone,
} from "../../src/services/staffTwoFactor.js";
import { provenPhone, proofUpdate } from "../../src/services/phoneProof.js";
import { normalizeToE164, parseE164 } from "../../src/utils/phoneNumber.js";
import { signInFailure } from "../../src/routes/authSignIn.js";

const account = (
  app: Record<string, unknown> = {},
  meta: Record<string, unknown> = {}
) => ({
  id: "u",
  app_metadata: app,
  user_metadata: meta,
});

describe("isStaffUser", () => {
  it("admin and recruiter accounts by app_metadata; a jobseeker, nothing and an unknown type are not", () => {
    expect(isStaffUser(account({ user_type: "admin" }))).toBe(true);
    expect(isStaffUser(account({ user_type: "recruiter" }))).toBe(true);
    expect(isStaffUser(account({ user_type: "jobseeker" }))).toBe(false);
    expect(isStaffUser(account({ user_type: "superadmin" }))).toBe(false);
    expect(isStaffUser(account())).toBe(false);
  });

  it("the editable metadata cannot make or remove staff while app_metadata names a type", () => {
    expect(
      isStaffUser(account({ user_type: "jobseeker" }, { user_type: "admin" }))
    ).toBe(false);
    expect(
      isStaffUser(
        account({ user_type: "recruiter" }, { user_type: "jobseeker" })
      )
    ).toBe(true);
  });

  it("without a type in app_metadata the metadata decides (a database before migration 034)", () => {
    expect(isStaffUser(account({}, { user_type: "recruiter" }))).toBe(true);
    expect(isStaffUser(account({}, { user_type: "jobseeker" }))).toBe(false);
  });
});

describe("pinnedPhone and twoFactorPhone", () => {
  it("the pinned number is a non-empty string in app_metadata", () => {
    expect(pinnedPhone(account({ twofa_phone: "+15555550161" }))).toBe(
      "+15555550161"
    );
    for (const v of ["", undefined, null, 5, ["+1555"]]) {
      expect(pinnedPhone(account({ twofa_phone: v })), String(v)).toBeNull();
    }
  });

  it("the pinned number wins over the profile's number", () => {
    expect(
      twoFactorPhone(
        account(
          { twofa_phone: "+15555550161" },
          { phoneNumber: "+15555550162" }
        )
      )
    ).toBe("+15555550161");
  });

  it("a staff account with no pinned number has none: the number in its profile, which the person edits, is never used", () => {
    for (const type of ["recruiter", "admin"]) {
      const staff = (meta: Record<string, unknown>) =>
        account({ user_type: type }, meta);
      expect(
        twoFactorPhone(staff({ phoneNumber: "+1 555 555 0100" }))
      ).toBeNull();
      expect(twoFactorPhone(staff({ phoneNumber: "15555550100" }))).toBeNull();
      expect(
        twoFactorPhone(staff({ phoneNumber: "  +15555550100  " }))
      ).toBeNull();
      expect(twoFactorPhone(staff({}))).toBeNull();
      // an empty pinned value is no pinned number
      expect(
        twoFactorPhone(
          account(
            { user_type: type, twofa_phone: "" },
            { phoneNumber: "+15555550100" }
          )
        )
      ).toBeNull();
    }
  });

  it("an account that is not staff keeps the profile's number, spaces removed and a + put in front (the demo's staff-looking addresses)", () => {
    const seeker = (meta: Record<string, unknown>) =>
      account({ user_type: "jobseeker" }, meta);
    expect(twoFactorPhone(seeker({ phoneNumber: "+1 555 555 0100" }))).toBe(
      "+15555550100"
    );
    expect(twoFactorPhone(seeker({ phoneNumber: "15555550100" }))).toBe(
      "+15555550100"
    );
    expect(twoFactorPhone(seeker({ phoneNumber: "  +15555550100  " }))).toBe(
      "+15555550100"
    );
  });

  it("no number anywhere is null: a blank profile number, a number that is not text", () => {
    expect(twoFactorPhone(account())).toBeNull();
    expect(twoFactorPhone(account({}, { phoneNumber: "   " }))).toBeNull();
    expect(
      twoFactorPhone(account({}, { phoneNumber: 15555550100 }))
    ).toBeNull();
    expect(twoFactorPhone(account({ twofa_phone: "" }, {}))).toBeNull();
  });
});

describe("mayPinFirstNumber (the one account that may pin its first phone number)", () => {
  const invited = (over: Record<string, unknown> = {}) => ({
    ...account({ user_type: "recruiter" }, { onboarding_complete: false }),
    invited_at: "2026-12-01T10:00:00Z",
    ...over,
  });

  it("an invited staff account that has not onboarded and has no pinned number may", () => {
    expect(mayPinFirstNumber(invited())).toBe(true);
    expect(mayPinFirstNumber(invited({ user_metadata: {} }))).toBe(true);
  });

  it("anyone else may not: not invited, a pinned number, onboarding done, a jobseeker", () => {
    expect(mayPinFirstNumber(invited({ invited_at: undefined }))).toBe(false);
    expect(mayPinFirstNumber(invited({ invited_at: null }))).toBe(false);
    expect(mayPinFirstNumber(invited({ invited_at: "" }))).toBe(false);
    expect(
      mayPinFirstNumber(
        invited({
          app_metadata: { user_type: "recruiter", twofa_phone: "+15555550161" },
        })
      )
    ).toBe(false);
    expect(
      mayPinFirstNumber(
        invited({ user_metadata: { onboarding_complete: true } })
      )
    ).toBe(false);
    expect(
      mayPinFirstNumber(invited({ app_metadata: { user_type: "jobseeker" } }))
    ).toBe(false);
  });

  it("the person cannot make themselves one by editing their profile: only invited_at counts, and it is not in user_metadata", () => {
    expect(
      mayPinFirstNumber(
        account(
          { user_type: "recruiter" },
          { onboarding_complete: false, invited_at: "2026-12-01T10:00:00Z" }
        )
      )
    ).toBe(false);
  });
});

describe("the proof of a number (app_metadata.verified_phone)", () => {
  const invited = {
    ...account({ user_type: "recruiter" }, {}),
    invited_at: "2026-12-01T10:00:00Z",
  };

  it("is read only from app_metadata and only as text", () => {
    expect(provenPhone(account({ verified_phone: "+15555550100" }))).toBe(
      "+15555550100"
    );
    expect(
      provenPhone(account({}, { verified_phone: "+15555550100" }))
    ).toBeNull();
    expect(provenPhone(account({ verified_phone: "" }))).toBeNull();
    expect(provenPhone(account({ verified_phone: 5 }))).toBeNull();
  });

  it("is recorded, in the one stored form, only for an account that may still pin a number", () => {
    expect(proofUpdate(invited, "+1 555 555 0100")).toEqual({
      app_metadata: { verified_phone: "+15555550100" },
    });
    expect(proofUpdate(invited, "15555550100")).toEqual({
      app_metadata: { verified_phone: "+15555550100" },
    });
    expect(proofUpdate(invited, "not a number")).toEqual({});
    expect(
      proofUpdate(account({ user_type: "recruiter" }), "+15555550100")
    ).toEqual({});
    expect(
      proofUpdate(account({ user_type: "jobseeker" }), "+15555550100")
    ).toEqual({});
  });
});

describe("parseE164 (the one form a phone number is stored and compared in)", () => {
  it("a number written any way becomes + and its digits", () => {
    for (const written of [
      "+14165550100",
      "14165550100",
      "+1 416 555 0100",
      "1 (416) 555-0100",
      "+1.416.555.0100",
      "  +1-416-555-0100  ",
    ]) {
      expect(parseE164(written), written).toBe("+14165550100");
    }
  });

  it("text that is not a number is null: letters, too short, too long, a leading zero, nothing", () => {
    for (const written of [
      "abc",
      "+abc",
      "+notanumber",
      "+1416555010a",
      "+123456",
      "+1234567890123456",
      "+0416555010",
      "0416555010",
      "",
      "+",
      "   ",
    ]) {
      expect(parseE164(written), written).toBeNull();
    }
    for (const value of [undefined, null, 14165550100, {}, ["+14165550100"]]) {
      expect(parseE164(value), String(value)).toBeNull();
    }
  });

  it("the older normalizeToE164 (spaces and a +, no check) agrees on every valid number", () => {
    for (const written of ["+1 416 555 0100", "14165550100"]) {
      expect(normalizeToE164(written)).toBe(parseE164(written));
    }
  });
});

describe("sessionIdFromToken", () => {
  const token = (payload: unknown) =>
    `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`;

  it("reads session_id from the payload", () => {
    expect(sessionIdFromToken(token({ session_id: "abc-123" }))).toBe(
      "abc-123"
    );
  });

  it("anything else is null: no id, an id that is not text, not a token, a broken payload", () => {
    expect(sessionIdFromToken(token({}))).toBeNull();
    expect(sessionIdFromToken(token({ session_id: 7 }))).toBeNull();
    expect(sessionIdFromToken("")).toBeNull();
    expect(sessionIdFromToken("not-a-token")).toBeNull();
    expect(sessionIdFromToken("a.%%%.c")).toBeNull();
  });
});

describe("isRecruiterEmail (the portal's staff address list)", () => {
  const set = (contains: string, excluded = "") => {
    settings.values = {
      "access.staffEmailContains": contains,
      "access.staffEmailExcluded": excluded,
    };
  };

  it("an empty list recognises nobody", () => {
    set("");
    expect(isRecruiterEmail("anyone@company.com")).toBe(false);
  });

  it("an entry matches anywhere in the address, case and spaces ignored", () => {
    set("@company.com, @other");
    expect(isRecruiterEmail("amy@company.com")).toBe(true);
    expect(isRecruiterEmail("  AMY@Company.COM ")).toBe(true);
    expect(isRecruiterEmail("amy@other.org")).toBe(true);
    expect(isRecruiterEmail("amy@gmail.com")).toBe(false);
  });

  it("an entry with no $ also matches a longer domain that merely contains it", () => {
    set("@company.com");
    expect(isRecruiterEmail("eve@company.com.evil.test")).toBe(true);
    expect(isRecruiterEmail("eve@company.community")).toBe(true);
  });

  it("an entry ending with $ must match the end of the address", () => {
    set("@company.com$");
    expect(isRecruiterEmail("amy@company.com")).toBe(true);
    expect(isRecruiterEmail("eve@company.com.evil.test")).toBe(false);
    expect(isRecruiterEmail("eve@company.community")).toBe(false);
  });

  it("the excluded list wins and is an exact address, case ignored", () => {
    set("@company.com", "Intern@company.com");
    expect(isRecruiterEmail("intern@company.com")).toBe(false);
    expect(isRecruiterEmail("intern2@company.com")).toBe(true);
  });

  it("an address that is not text is not staff", () => {
    set("@company.com");
    expect(isRecruiterEmail(undefined as any)).toBe(false);
    expect(isRecruiterEmail(null as any)).toBe(false);
  });
});

describe("signInFailure", () => {
  it("maps the auth service's error codes to ours and keeps its text", () => {
    expect(
      signInFailure({ code: "invalid_credentials", message: "m" })
    ).toEqual({ error: "m", code: "INVALID_CREDENTIALS" });
    expect(
      signInFailure({ code: "over_request_rate_limit", message: "m" })
    ).toEqual({ error: "m", code: "TOO_MANY_ATTEMPTS" });
    expect(
      signInFailure({ code: "over_email_send_rate_limit", message: "m" })
    ).toEqual({ error: "m", code: "TOO_MANY_ATTEMPTS" });
    expect(signInFailure({ code: "user_banned", message: "m" })).toEqual({
      error: "m",
      code: "ACCOUNT_DISABLED",
    });
    expect(signInFailure({ code: "anything_else", message: "m" })).toEqual({
      error: "m",
      code: "SIGN_IN_FAILED",
    });
    expect(signInFailure({ message: "m" })).toEqual({
      error: "m",
      code: "SIGN_IN_FAILED",
    });
  });
});
