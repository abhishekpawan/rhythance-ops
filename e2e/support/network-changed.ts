// The CI runners on the home PC share one network: the PC's own (WSL mirrored networking over a phone hotspot) and
// the interfaces Docker adds and removes whenever a job side by side starts or stops its test database. Each of those
// is a network change to Chromium, which then drops every request it has in flight with net::ERR_NETWORK_CHANGED, even
// the ones to localhost, and a page can stay blank or half-loaded (run 48473279338: three parts, each at another
// job's database start or stop). CI allows one retry (playwright.config.ts), and only for a spec file whose browser
// saw that error: any other retry fails at once, so a real flake still fails the run. The mark is per file, because
// Playwright retries a serial file as a whole.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { BrowserContext, TestInfo } from "@playwright/test";

const MARKS = path.resolve("test-results", "network-changed");

const markFor = (testInfo: TestInfo) =>
  path.join(MARKS, createHash("sha1").update(testInfo.file).digest("hex"));

/** Before the test: a retry is allowed only after a network change. Then records any network change in this test. */
export function watchNetworkChanges(
  context: BrowserContext,
  testInfo: TestInfo
) {
  if (testInfo.retry > 0 && !existsSync(markFor(testInfo)))
    throw new Error(
      "retried, but the browser saw no network change (net::ERR_NETWORK_CHANGED) in this file: " +
        "retries are only for that; this is a real failure"
    );
  context.on("requestfailed", (request) => {
    if (!request.failure()?.errorText.includes("ERR_NETWORK_CHANGED")) return;
    mkdirSync(MARKS, { recursive: true });
    writeFileSync(markFor(testInfo), `${request.url()}\n`, { flag: "a" });
  });
}
