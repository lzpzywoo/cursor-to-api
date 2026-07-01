import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { proxyLaunchEnv, proxyLaunchSummary } from "./proxy-env.mjs";
import { hasCursorApiKey } from "./paths.mjs";
import { resolveAgent } from "./resolve-agent.mjs";

const require = createRequire(import.meta.url);
const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** @returns {string} */
export function resolveProxyCli() {
  try {
    return require.resolve("cursor-api-proxy/dist/cli.js");
  } catch {
    return "cursor-api-proxy";
  }
}

/**
 * @param {{ stdio?: import("node:child_process").StdioOptions }} [opts]
 * @returns {import("node:child_process").ChildProcess | null}
 */
export function startProxyProcess(opts = {}) {
  const agent = resolveAgent();
  if (!agent) {
    console.error("Cursor CLI (agent) not found.");
    console.error("Install: https://cursor.com/docs/cli/using");
    if (process.platform === "win32") {
      console.error("Expected: %LOCALAPPDATA%\\cursor-agent\\agent.cmd");
    }
    return null;
  }

  if (!hasCursorApiKey()) {
    console.warn("Tip: set CURSOR_API_KEY in .env or run `agent login`");
  }

  const env = proxyLaunchEnv();
  const cli = resolveProxyCli();
  const useNode = cli.endsWith(".js");

  console.log("Starting cursor-api-proxy:");
  for (const [k, v] of proxyLaunchSummary()) console.log(`  ${k.padEnd(34)} ${v}`);
  console.log("");

  const child = useNode
    ? spawn(process.execPath, [cli], {
        stdio: opts.stdio ?? "inherit",
        env,
        cwd: PACKAGE_ROOT,
      })
    : spawn(
        process.platform === "win32" ? "npx.cmd" : "npx",
        ["cursor-api-proxy"],
        { stdio: opts.stdio ?? "inherit", env, shell: process.platform === "win32", cwd: PACKAGE_ROOT },
      );

  child.on("exit", (code) => {
    if (code && code !== 0) console.error(`Proxy exited with code ${code}`);
  });

  return child;
}
