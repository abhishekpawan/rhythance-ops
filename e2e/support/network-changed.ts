// The CI runners on the home PC share the PC's network (WSL mirrored networking over a phone hotspot). When that
// network changes (a new IPv6 address, the hotspot reconnecting), Chromium drops every request it has in flight with
// net::ERR_NETWORK_CHANGED, even the ones to localhost, and a page can stay blank. CI allows one retry
// (playwright.config.ts), and only for a group whose browser saw that error: any other retry fails at once, so a real
// flake still fails the run. The mark is per group (the test's describe path), because Playwright retries a serial
// group as a whole.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { BrowserContext, TestInfo } from "@playwright/test";

const MARKS = path.resolve("test-results", "network-changed");

const markFor = (testInfo: TestInfo) =>
  path.join(
    MARKS,
    createHash("sha1")
      .update(testInfo.titlePath.slice(0, -1).join(" > "))
      .digest("hex")
  );

/** Before the test: a retry is allowed only after a network change. Then records any network change in this test. */
export function watchNetworkChanges(
  context: BrowserContext,
  testInfo: TestInfo
) {
  if (testInfo.retry > 0 && !existsSync(markFor(testInfo)))
    throw new Error(
      "retried, but the browser saw no network change (net::ERR_NETWORK_CHANGED) in this group: " +
        "retries are only for that; this is a real failure"
    );
  context.on("requestfailed", (request) => {
    if (!request.failure()?.errorText.includes("ERR_NETWORK_CHANGED")) return;
    mkdirSync(MARKS, { recursive: true });
    writeFileSync(markFor(testInfo), `${request.url()}\n`, { flag: "a" });
  });
}
