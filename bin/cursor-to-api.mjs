#!/usr/bin/env node

import { loadEnvFile, writeEnvFile, defaultEnvPath, maskSecret } from "../lib/paths.mjs";
import { startProxyProcess } from "../lib/proxy-process.mjs";
import { runDoctor } from "../lib/doctor.mjs";
import { runServer } from "../lib/server.mjs";

loadEnvFile();

const [command = "start"] = process.argv.slice(2);

function printHelp() {
  console.log(`
cursor-to-api — launch cursor-api-proxy with .env and Windows agent detection

Usage:
  cursor-to-api start     Start proxy + test UI (default)
  cursor-to-api proxy     Start proxy only (OpenAI API at :8765/v1)
  cursor-to-api init      Write API key to ~/.cursor-to-api/.env
  cursor-to-api doctor    Check agent, API key, and proxy health
  cursor-to-api help

Init:
  cursor-to-api init --key crsr_xxx

Config:
  .env in current directory, or ~/.cursor-to-api/.env
  See .env.example for CURSOR_API_KEY and optional overrides.

Do NOT run bare \`npx cursor-api-proxy\` — it skips .env and Windows agent paths.
`);
}

async function main() {
  switch (command) {
    case "start":
    case "serve":
    case "ui":
      await runServer();
      break;

    case "proxy":
      const child = startProxyProcess();
      if (!child) process.exit(1);
      console.log(`OpenAI-compatible API → http://127.0.0.1:8765/v1`);
      break;

    case "init": {
      const keyFlag = process.argv.indexOf("--key");
      const apiKey = keyFlag >= 0 ? process.argv[keyFlag + 1]?.trim() : "";
      if (!apiKey) {
        console.error("Usage: cursor-to-api init --key crsr_...");
        process.exit(1);
      }
      const envPath = defaultEnvPath();
      writeEnvFile(apiKey, envPath);
      loadEnvFile(envPath);
      console.log(`Wrote ${envPath}`);
      console.log(`API Key: ${maskSecret(apiKey)}`);
      process.exit(await runDoctor());
      break;
    }

    case "doctor":
    case "check":
      process.exit(await runDoctor());
      break;

    case "help":
    case "-h":
    case "--help":
      printHelp();
      break;

    default:
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
