import fs from "node:fs";
import path from "node:path";
import os from "node:os";

/** @returns {{ bin: string, node?: string, script?: string } | null} */
export function resolveAgent() {
  const candidates = [];

  if (process.env.CURSOR_AGENT_BIN && fs.existsSync(process.env.CURSOR_AGENT_BIN)) {
    return enrich(path.resolve(process.env.CURSOR_AGENT_BIN));
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    candidates.push(path.join(localAppData, "cursor-agent", "agent.cmd"));
    candidates.push(path.join(localAppData, "cursor-agent", "agent.exe"));
    candidates.push(path.join(localAppData, "cursor-agent", "agent"));
  }

  const home = os.homedir();
  candidates.push(path.join(home, ".local", "bin", "agent"));

  if (process.platform === "win32") {
    const programFiles = process.env.ProgramFiles;
    if (programFiles) {
      candidates.push(path.join(programFiles, "cursor", "resources", "app", "bin", "agent.cmd"));
    }
  }

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return enrich(bin);
  }

  return null;
}

function enrich(bin) {
  const result = { bin: path.resolve(bin) };
  const root = path.dirname(bin);
  const versionsDir = path.join(root, "versions");

  if (!fs.existsSync(versionsDir)) return result;

  const versions = fs
    .readdirSync(versionsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .reverse();

  for (const ver of versions) {
    const dir = path.join(versionsDir, ver);
    const node = path.join(dir, process.platform === "win32" ? "node.exe" : "node");
    const script = path.join(dir, "index.js");
    if (fs.existsSync(node) && fs.existsSync(script)) {
      result.node = node;
      result.script = script;
      break;
    }
  }

  return result;
}

export function agentEnv(agent = resolveAgent()) {
  if (!agent) return {};
  const env = { CURSOR_AGENT_BIN: agent.bin };
  if (agent.node && agent.script) {
    env.CURSOR_AGENT_NODE = agent.node;
    env.CURSOR_AGENT_SCRIPT = agent.script;
  }
  return env;
}
