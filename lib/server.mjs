/**
 * Dev server: managed proxy + browser test UI.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { loadEnvFile, hasCursorApiKey, maskSecret, staticDir } from "./paths.mjs";
import { resolveAgent } from "./resolve-agent.mjs";
import { startProxyProcess } from "./proxy-process.mjs";

loadEnvFile();

const detectedAgent = resolveAgent();
const TARGET = (process.env.CURSOR_PROXY_TARGET || "http://127.0.0.1:8765").replace(/\/$/, "");
const PROXY_PORT = Number(new URL(TARGET).port || 8765);
const PORT = Number(process.env.TEST_SERVER_PORT || 3456);
const AUTO_START = process.env.AUTO_START_PROXY !== "0";
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };

let proxyChild = null;

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function proxy(req, res, upstreamPath) {
  const url = `${TARGET}${upstreamPath}`;
  const headers = { ...req.headers };
  headers.host = new URL(TARGET).host;

  const body = req.method !== "GET" && req.method !== "HEAD" ? await readBody(req) : undefined;

  try {
    const upstream = await fetch(url, { method: req.method, headers, body });
    res.writeHead(upstream.status, {
      "Content-Type": upstream.headers.get("content-type") || "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (err) {
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      error: "Cannot reach upstream proxy",
      target: TARGET,
      detail: String(err.message || err),
      hint: "Run: cursor-to-api start",
    }));
  }
}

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

async function waitForProxy(maxMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    if (await proxyHealthy()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function ensureProxy() {
  const healthy = await proxyHealthy();
  if (healthy) {
    const works = await proxyAgentWorks();
    if (works) {
      console.log("Proxy already running:", TARGET);
      return;
    }
    console.warn("");
    console.warn("⚠ Proxy on port", PROXY_PORT, "is unhealthy (agent or auth).");
    console.warn("  Stop the old process and run: cursor-to-api start");
    console.warn("");
    return;
  }

  if (!AUTO_START) {
    console.log("Proxy not running. Use: cursor-to-api proxy");
    return;
  }

  proxyChild = startProxyProcess();
  if (!proxyChild) return;

  const ok = await waitForProxy();
  if (!ok) console.error("Proxy start timed out");
  else console.log("Proxy ready:", TARGET);
}

const root = staticDir();

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Cursor-Mode",
    });
    return res.end();
  }

  if (pathname === "/api/health") return proxy(req, res, "/health");

  if (pathname === "/api/agent-info") {
    const works = await proxyAgentWorks();
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      found: Boolean(detectedAgent),
      agent: detectedAgent,
      hasApiKey: hasCursorApiKey(),
      apiKeyPreview: hasCursorApiKey() ? maskSecret(process.env.CURSOR_API_KEY) : null,
      proxyHealthy: await proxyHealthy(),
      proxyAgentWorks: works,
      managedProxy: Boolean(proxyChild),
      hint: works
        ? "Proxy OK"
        : hasCursorApiKey()
          ? "Restart with: cursor-to-api start"
          : "Set CURSOR_API_KEY in .env",
    }));
  }

  if (pathname.startsWith("/api/proxy")) {
    const rest = pathname.replace(/^\/api\/proxy/, "") || "/";
    const qs = new URL(req.url, `http://127.0.0.1:${PORT}`).search;
    return proxy(req, res, rest + qs);
  }

  const filePath = pathname === "/" ? path.join(root, "index.html") : path.join(root, pathname);
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
});

function shutdown() {
  if (proxyChild) {
    console.log("\nStopping managed proxy…");
    proxyChild.kill();
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

export async function runServer() {
  await ensureProxy();

  server.listen(PORT, "127.0.0.1", () => {
    console.log("");
    console.log(`Test UI:  http://127.0.0.1:${PORT}`);
    console.log(`OpenAI:   ${TARGET}/v1`);
    if (detectedAgent) console.log(`Agent:    ${detectedAgent.bin}`);
    if (hasCursorApiKey()) console.log(`API Key:  ${maskSecret(process.env.CURSOR_API_KEY)}`);
  });
}
