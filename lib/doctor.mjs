import { loadEnvFile, findEnvFile, hasCursorApiKey, maskSecret, envFileCandidates } from "./paths.mjs";
import { resolveAgent } from "./resolve-agent.mjs";
import { proxyLaunchSummary } from "./proxy-env.mjs";

const TARGET = (process.env.CURSOR_PROXY_TARGET || "http://127.0.0.1:8765").replace(/\/$/, "");
const PROXY_PORT = Number(new URL(TARGET).port || 8765);

async function proxyHealthy() {
  try {
    const res = await fetch(`${TARGET}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function proxyAgentWorks() {
  try {
    const res = await fetch(`${TARGET}/v1/models`, { signal: AbortSignal.timeout(15000) });
    if (res.ok) return true;
    const text = await res.text();
    return !text.includes("Command not found: agent") && !text.includes("Authentication required");
  } catch {
    return false;
  }
}

export async function runDoctor() {
  loadEnvFile();

  const envFile = findEnvFile();
  const agent = resolveAgent();
  const healthy = await proxyHealthy();
  const works = healthy ? await proxyAgentWorks() : false;

  const checks = [
    {
      ok: Boolean(agent),
      label: "Cursor CLI (agent)",
      detail: agent ? agent.bin : "Not found — install Cursor CLI",
    },
    {
      ok: hasCursorApiKey(),
      label: "CURSOR_API_KEY",
      detail: hasCursorApiKey()
        ? maskSecret(process.env.CURSOR_API_KEY || process.env.CURSOR_AUTH_TOKEN)
        : "Not set — add to .env or run `agent login`",
    },
    {
      ok: Boolean(envFile),
      label: ".env file",
      detail: envFile || `None (checked: ${envFileCandidates().join(", ")})`,
    },
    {
      ok: healthy,
      label: `Proxy health (:${PROXY_PORT})`,
      detail: healthy ? "OK" : `No response at ${TARGET}/health`,
    },
    {
      ok: works,
      label: "Proxy + agent auth",
      detail: works ? "OK — /v1/models works" : "Proxy up but agent/auth failed",
    },
  ];

  console.log("");
  console.log("cursor-to-api doctor");
  console.log("");

  for (const c of checks) {
    const icon = c.ok ? "✓" : "✗";
    console.log(`  ${icon} ${c.label}`);
    console.log(`      ${c.detail}`);
  }

  console.log("");
  console.log("Launch config (if starting proxy now):");
  for (const [k, v] of proxyLaunchSummary()) console.log(`  ${k.padEnd(34)} ${v}`);
  console.log("");

  const allOk = checks.every((c) => c.ok);
  if (!allOk) {
    console.log("Fix: copy .env.example → .env, set CURSOR_API_KEY, then:");
    console.log("  cursor-to-api start");
    console.log("");
  }

  return allOk ? 0 : 1;
}
