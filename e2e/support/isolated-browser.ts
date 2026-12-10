// Launch options that start Chromium in its own network namespace (support/chromium-isolated.sh) when the machine asks
// for it with E2E_ISOLATE_NET=1, as the self-hosted CI runners do: several jobs run side by side there, and every
// Docker container another job starts or stops would otherwise make Chromium drop its requests (net::ERR_NETWORK_CHANGED,
// even to localhost). Anywhere else: no options, Playwright starts its browser as usual. Linux only.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { LaunchOptions } from "@playwright/test";

/** The headless shell Playwright would start itself: same revision, same place. */
function headlessShell() {
  const require = createRequire(import.meta.url);
  const core = path.dirname(
    require.resolve("playwright-core/package.json", {
      paths: [path.dirname(require.resolve("@playwright/test"))],
    })
  );
  const { browsers } = JSON.parse(
    readFileSync(path.join(core, "browsers.json"), "utf8")
  ) as { browsers: { name: string; revision: string }[] };
  const shell = browsers.find((b) => b.name === "chromium-headless-shell");
  if (!shell)
    throw new Error("playwright-core lists no chromium-headless-shell");
  return path.join(
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
      path.join(os.homedir(), ".cache", "ms-playwright"),
    `chromium_headless_shell-${shell.revision}`,
    "chrome-headless-shell-linux64",
    "chrome-headless-shell"
  );
}

export function isolatedLaunchOptions(): LaunchOptions {
  if (process.env.E2E_ISOLATE_NET !== "1") return {};
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env))
    if (v !== undefined) env[k] = v;
  env.CHROMIUM_REAL = headlessShell();
  return {
    executablePath: fileURLToPath(
      new URL("./chromium-isolated.sh", import.meta.url)
    ),
    env,
  };
}
