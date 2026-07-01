import { agentEnv, resolveAgent } from "./resolve-agent.mjs";
import { hasCursorApiKey } from "./paths.mjs";

/**
 * Environment for spawning cursor-api-proxy.
 *
 * With CURSOR_API_KEY: chat-only=true so the proxy adds --trust and passes the key.
 * Without API key: chat-only=false and use local `agent login`.
 */
export function proxyLaunchEnv() {
  const env = { ...process.env, ...agentEnv(resolveAgent()) };

  const apiKey = env.CURSOR_API_KEY || env.CURSOR_AUTH_TOKEN;
  if (apiKey) {
    env.CURSOR_API_KEY = apiKey;
    env.CURSOR_AUTH_TOKEN = apiKey;
  }

  if (!Object.hasOwn(env, "CURSOR_BRIDGE_CHAT_ONLY_WORKSPACE")) {
    env.CURSOR_BRIDGE_CHAT_ONLY_WORKSPACE = hasCursorApiKey() ? "true" : "false";
  }

  if (!Object.hasOwn(env, "CURSOR_BRIDGE_FORCE")) {
    env.CURSOR_BRIDGE_FORCE = "true";
  }

  return env;
}

export function proxyLaunchSummary() {
  const env = proxyLaunchEnv();
  const lines = [];
  if (env.CURSOR_AGENT_BIN) lines.push(["CURSOR_AGENT_BIN", env.CURSOR_AGENT_BIN]);
  if (env.CURSOR_AGENT_NODE) lines.push(["CURSOR_AGENT_NODE", env.CURSOR_AGENT_NODE]);
  if (hasCursorApiKey()) lines.push(["CURSOR_API_KEY", "(set)"]);
  lines.push(["CURSOR_BRIDGE_CHAT_ONLY_WORKSPACE", env.CURSOR_BRIDGE_CHAT_ONLY_WORKSPACE]);
  lines.push(["CURSOR_BRIDGE_FORCE", env.CURSOR_BRIDGE_FORCE]);
  return lines;
}
