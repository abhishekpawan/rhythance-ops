// Position Matching and a jobseeker's own positions, in English and in French (R-8, gate).
//   /position-matching        pick a client and one of its positions, the candidates ranked against it, assign and remove
//   /my-positions             a jobseeker's positions page (the caller of GET /api/positions/candidate/:id/assignments)
//
// The test database has no embeddings (the queue and the edge function that make them are left out, nothing may call a
// vendor), so each journey writes small synthetic vectors into its position and the four verified profiles and takes
// them out after; the ranking is then fixed. What is sent to the server is written here by hand: the assign body (the
// position's own dates and the e-mail choice), the removal's query and body, and the e-mail the server recorded (who,
// from whom, the subject; never the text) or the proof that none went. The position is made for 2028, a year in which
// nobody is busy, and has two places.
import { type Page } from "@playwright/test";
import { expect, signIn, test as base } from "../support/fixtures";
import { jobseekers } from "../support/accounts";
import { screenText } from "../support/screen";
import { choose } from "../support/ui";
import { FIXED_NOW } from "../../server/tests/seed/ids.mjs";
import {
  answered,
  assignmentsOf,
  assignThroughServer,
  bodyOf,
  createPositionThroughServer,
  mailCount,
  newMails,
  PEOPLE,
  setAgreementSigned,
  setEmbeddings,
  sweepPositions,
  watchPositionCalls,
} from "../support/position-screens";

base.describe.configure({ mode: "serial" });

const FROM = "Test Portal Ops Portal <assignments@example.test>";
const TITLE = "R8 Match Position";

/** The page with a client and one of its positions chosen, and the candidates drawn. */
async function openMatching(
  page: Page,
  language: string,
  cards: number,
  title = TITLE
) {
  await page.goto("/position-matching");
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await expect(page.locator(".custom-dropdown").first()).toBeVisible();
  await choose(page, 0, "Northwind");
  await expect(page.locator(".custom-dropdown")).toHaveCount(2);
  await choose(page, 1, title);
  await expect(page.locator(".candidate-card")).toHaveCount(cards, {
    timeout: 30_000,
  });
  await expect(
    page.locator(".candidates-content .loading-spinner")
  ).toHaveCount(0);
  await expect(page.locator(".slots-loading")).toHaveCount(0);
}

/** The whole page as text (the moment the position was made is replaced). */
const pageText = (page: Page) => screenText(page, ".position-matching");

for (const language of ["en", "fr"] as const) {
  base.describe(`matching in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    let position: Record<string, any>;
    base.beforeEach(async () => {
      await sweepPositions();
      position = await createPositionThroughServer(TITLE, {
        positionCode: "R8MATCH1",
        startDate: "2028-01-03",
        endDate: "2028-06-30",
        numberOfPositions: 2,
      });
      await setEmbeddings(position.id);
    });
    base.afterEach(async () => {
      await setEmbeddings(null);
      await sweepPositions();
    });

    base(
      'the candidates ranked against the position; "available only" off lists the busy one',
      async ({ page }) => {
        await openMatching(page, language, 3);
        expect(await pageText(page)).toMatchSnapshot([
          "positions",
          `matching-ranked.${language}.txt`,
        ]);
        // Sam Sinclair has an open-ended Forklift assignment from September: busy in 2028, listed once the filter is off
        await page.locator("label[for=onlyAvailableToggle]").click();
        await expect(page.locator(".candidate-card")).toHaveCount(4, {
          timeout: 30_000,
        });
        expect(await pageText(page)).toMatchSnapshot([
          "positions",
          `matching-ranked-all.${language}.txt`,
        ]);
      }
    );

    base(
      "assign the first candidate with the e-mail: the body, the row, the e-mail",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        await openMatching(page, language, 3);
        const before = mailCount();
        await page.locator(".assign-btn").first().click();
        expect(await screenText(page, ".confirmation-modal")).toMatchSnapshot([
          "positions",
          `matching-assign-modal.${language}.txt`,
        ]);
        await page.locator(".confirmation-modal button.success").click();
        const sent = await answered(calls.assigns);
        expect(new URL(sent.url()).pathname).toBe(
          `/api/positions/${position.id}/assign`
        );
        expect(bodyOf(sent)).toEqual({
          candidateId: PEOPLE.corp,
          startDate: "2028-01-03",
          endDate: "2028-06-30",
          sendEmail: true,
        });
        expect(await newMails(before, 1)).toEqual([
          {
            to: ["jobseeker.corp@example.test"],
            from: FROM,
            subject: `Assignment Confirmation: ${TITLE} at Northwind Test Staffing Client (Toronto)`,
          },
        ]);
        expect(await assignmentsOf(position.id)).toEqual([
          {
            candidate_id: PEOPLE.corp,
            start_date: "2028-01-03",
            end_date: "2028-06-30",
            status: "upcoming",
          },
        ]);
        await expect(page.locator(".slot-card.assigned")).toHaveCount(1);
      }
    );

    base(
      "assign without the e-mail: the box in the modal cleared, `sendEmail` false, nothing sent",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        await openMatching(page, language, 3);
        const before = mailCount();
        await page.locator(".assign-btn").nth(1).click();
        await page
          .locator(".confirmation-modal .modal-checkbox-input")
          .uncheck();
        expect(await screenText(page, ".confirmation-modal")).toMatchSnapshot([
          "positions",
          `matching-assign-modal-no-mail.${language}.txt`,
        ]);
        await page.locator(".confirmation-modal button.success").click();
        const sent = await answered(calls.assigns);
        expect(bodyOf(sent)).toEqual({
          candidateId: PEOPLE.hybrid,
          startDate: "2028-01-03",
          endDate: "2028-06-30",
          sendEmail: false,
        });
        expect(await newMails(before, 0)).toEqual([]);
        expect(await assignmentsOf(position.id)).toHaveLength(1);
      }
    );

    base("the box above the list sets the modal's choice", async ({ page }) => {
      const calls = watchPositionCalls(page);
      await openMatching(page, language, 3);
      const before = mailCount();
      await page.locator(".assignment-email-toggle input").uncheck();
      await page.locator(".assign-btn").first().click();
      await expect(
        page.locator(".confirmation-modal .modal-checkbox-input")
      ).not.toBeChecked();
      await page.locator(".confirmation-modal button.success").click();
      const sent = await answered(calls.assigns);
      expect(bodyOf(sent)).toMatchObject({
        candidateId: PEOPLE.corp,
        sendEmail: false,
      });
      expect(await newMails(before, 0)).toEqual([]);
    });

    base(
      "assign on a position with no end date: the page sends an empty end date, the assignment is open-ended (inbox 132)",
      async ({ page }) => {
        const open = await createPositionThroughServer("R8 Open Position", {
          positionCode: "R8OPEN1",
          startDate: "2028-01-03",
          endDate: "",
          numberOfPositions: 2,
        });
        await setEmbeddings(open.id);
        const calls = watchPositionCalls(page);
        await openMatching(page, language, 3, "R8 Open Position");
        const before = mailCount();
        await page.locator(".assign-btn").first().click();
        await page
          .locator(".confirmation-modal .modal-checkbox-input")
          .uncheck();
        await page.locator(".confirmation-modal button.success").click();
        // before the fix this was a 500 and nobody was assigned; `answered` checks the answer is not an error
        const sent = await answered(calls.assigns);
        expect(bodyOf(sent)).toEqual({
          candidateId: PEOPLE.corp,
          startDate: "2028-01-03",
          endDate: "",
          sendEmail: false,
        });
        expect(await newMails(before, 0)).toEqual([]);
        expect(await assignmentsOf(open.id)).toEqual([
          {
            candidate_id: PEOPLE.corp,
            start_date: "2028-01-03",
            end_date: null,
            status: "upcoming",
          },
        ]);
      }
    );

    base(
      "a position with no place left: every Assign button is shut",
      async ({ page }) => {
        const full = await createPositionThroughServer("R8 Full Position", {
          positionCode: "R8FULL1",
          startDate: "2028-01-03",
          endDate: "2028-06-30",
          numberOfPositions: 1,
        });
        await setEmbeddings(full.id);
        await assignThroughServer(full.id, PEOPLE.corp, {
          startDate: "2028-01-03",
          endDate: "2028-06-30",
        });
        const calls = watchPositionCalls(page);
        await openMatching(page, language, 2, "R8 Full Position");
        await expect(page.locator(".slot-card.assigned")).toHaveCount(1);
        await expect(page.locator(".assign-btn:not([disabled])")).toHaveCount(
          0
        );
        expect(calls.assigns.length).toBe(0);
      }
    );

    base(
      "remove a jobseeker with the e-mail, and without: the request and the e-mail",
      async ({ page }) => {
        await assignThroughServer(position.id, PEOPLE.corp, {
          startDate: "2028-01-03",
          endDate: "2028-06-30",
        });
        await assignThroughServer(position.id, PEOPLE.hybrid, {
          startDate: "2028-01-03",
          endDate: "2028-06-30",
        });
        const calls = watchPositionCalls(page);
        await openMatching(page, language, 1);
        await expect(page.locator(".slot-card.assigned")).toHaveCount(2);
        const before = mailCount();
        // the first slot is the last one assigned (Hana): removed with the e-mail (the box starts ticked)
        await page.locator(".remove-slot-btn").first().click();
        expect(await screenText(page, ".confirmation-modal")).toMatchSnapshot([
          "positions",
          `matching-remove-modal.${language}.txt`,
        ]);
        await page.locator(".confirmation-modal button.danger").click();
        const first = await answered(calls.unassigns);
        expect(new URL(first.url()).pathname).toBe(
          `/api/positions/${position.id}/assign/${PEOPLE.hybrid}`
        );
        expect(new URL(first.url()).search).toBe("?sendEmail=true");
        expect(bodyOf(first)).toEqual({ sendEmail: true });
        expect(await newMails(before, 1)).toEqual([
          {
            to: ["jobseeker.hybrid@example.test"],
            from: FROM,
            subject: "Position Assignment Update",
          },
        ]);
        await expect(page.locator(".slot-card.assigned")).toHaveCount(1);
        // the second: the box above the slots cleared, so nothing is sent
        await page.locator(".removal-email-toggle input").uncheck();
        await page.locator(".remove-slot-btn").first().click();
        await page.locator(".confirmation-modal button.danger").click();
        const second = await answered(calls.unassigns, 2);
        expect(new URL(second.url()).pathname).toBe(
          `/api/positions/${position.id}/assign/${PEOPLE.corp}`
        );
        expect(new URL(second.url()).search).toBe("?sendEmail=false");
        expect(bodyOf(second)).toEqual({ sendEmail: false });
        expect(await newMails(before + 1, 0)).toEqual([]);
        await expect(page.locator(".slot-card.assigned")).toHaveCount(0);
        expect(await assignmentsOf(position.id)).toEqual([]);
      }
    );
  });
}

// ---- a jobseeker's own positions ---------------------------------------------------------------------------------------

for (const language of ["en", "fr"] as const) {
  base.describe(`a jobseeker's positions in ${language}`, () => {
    base.use({ language });
    base.afterAll(async () => {
      await setAgreementSigned(PEOPLE.sin, false);
      await sweepPositions();
    });

    base(
      "Sam's positions, the four tabs, as text; the page asks for his own id",
      async ({ page }) => {
        await sweepPositions();
        // an upcoming one of his own, so that every tab has something (the seed has two current and one past)
        const future = await createPositionThroughServer("R8 Future Position", {
          positionCode: "R8FUT01",
          startDate: "2098-01-05",
          endDate: "2098-06-30",
          numberOfPositions: 1,
        });
        await assignThroughServer(future.id, PEOPLE.sin, {
          startDate: "2098-01-05",
          endDate: "2098-06-30",
        });
        // the app holds a jobseeker on the employment agreement page until it is signed: borrowed, put back after
        await setAgreementSigned(PEOPLE.sin, true);
        await signIn(page, jobseekers.sin, false);
        const asked: string[] = [];
        page.on("request", (r) => {
          const { pathname, search } = new URL(r.url());
          if (/\/api\/positions\/candidate\//.test(pathname))
            asked.push(`${pathname}${search}`);
        });
        // the page is opened from the menu (a fresh address opens the dashboard first), then its four tabs are pressed
        await page.locator('a[href="/my-positions"]').first().click();
        await expect(page).toHaveURL(/\/my-positions$/);
        for (const tab of ["all", "current", "future", "past"]) {
          await page.locator(`.jsp-tab.${tab}`).click();
          await expect(page.locator(`.jsp-tab.${tab}.active`)).toBeVisible();
          await expect(page.locator(".jsp-positions-container")).toBeVisible();
          // The page fetches again when its translations finish loading (`t` is one of its fetch's dependencies), so
          // on a slower machine the cards can give way to skeletons once more after they first showed (every run on
          // the Windows PC, 2026-12-10). Retry the whole check until the page has settled and reads as pinned.
          await expect(async () => {
            await page.waitForLoadState("networkidle");
            await expect(page.locator(".loading-spinner")).toHaveCount(0);
            // while it loads, the page shows skeletons, not the spinner: wait for the cards or the empty state
            await expect(page.locator('[class*="jsp-skeleton"]')).toHaveCount(
              0
            );
            await expect(
              page.locator(".jsp-position-card, .jsp-empty-state").first()
            ).toBeVisible();
            expect(
              await screenText(page, ".jsp-positions-container")
            ).toMatchSnapshot([
              "positions",
              `my-positions-${tab}.${language}.txt`,
            ]);
          }).toPass({ timeout: 20_000 });
        }
        expect(asked.length).toBeGreaterThan(0);
        for (const url of asked)
          expect(
            url.startsWith(
              `/api/positions/candidate/${PEOPLE.sin}/assignments?`
            ),
            url
          ).toBe(true);
      }
    );
  });
}

// inbox 139: a position whose end date has passed. An assignment made on it is closed a moment later (the expiry
// sweep), so the confirmation box warns first. The journey only opens the box and cancels: nothing is assigned.
for (const language of ["en", "fr"] as const) {
  base.describe(`an ended position in ${language}`, () => {
    base.use({ language, storageState: ".auth/admin.json" });
    // the day before the journeys' fixed "now" (the browser's and the test server's clock: support/fixtures.ts)
    const yesterday = new Date(Date.parse(FIXED_NOW) - 86_400_000)
      .toISOString()
      .slice(0, 10);
    base.beforeEach(async () => {
      await sweepPositions();
      const position = await createPositionThroughServer(TITLE, {
        positionCode: "R8ENDED1",
        startDate: "2025-01-06",
        endDate: yesterday,
        numberOfPositions: 2,
      });
      await setEmbeddings(position.id);
    });
    base.afterEach(async () => {
      await setEmbeddings(null);
      await sweepPositions();
    });

    base(
      "the confirmation box warns that the position has ended; cancel sends nothing",
      async ({ page }) => {
        const calls = watchPositionCalls(page);
        await page.goto("/position-matching");
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await choose(page, 0, "Northwind");
        await expect(page.locator(".custom-dropdown")).toHaveCount(2);
        await choose(page, 1, TITLE);
        // in 2025 some of the four are busy: list them all, so a card is there to click
        await page.locator("label[for=onlyAvailableToggle]").click();
        await expect(page.locator(".assign-btn").first()).toBeVisible({
          timeout: 30_000,
        });
        await page.locator(".assign-btn").first().click();
        const warning =
          language === "en"
            ? /Warning: This position ended on .+\. An assignment made now is closed right away\. Change the position's end date first\./
            : /Avertissement : Ce poste a pris fin le .+\. Une affectation faite maintenant est fermée aussitôt\. Modifiez d'abord la date de fin du poste\./;
        await expect(page.locator(".confirmation-modal")).toContainText(
          warning
        );
        await page
          .locator(".confirmation-modal")
          // the box's Cancel is not translated (ConfirmationModal's default label): "Cancel" in French too
          .getByRole("button", { name: "Cancel", exact: true })
          .click();
        await expect(page.locator(".confirmation-modal")).toHaveCount(0);
        expect(calls.assigns).toHaveLength(0);
      }
    );
  });
}
