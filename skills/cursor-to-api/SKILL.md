---
name: cursor-to-api
description: >-
  Sets up cursor-to-api to run Cursor CLI as a local OpenAI-compatible HTTP API
  on the user's machine. Installs or runs npx cursor-to-api, writes CURSOR_API_KEY
  to ~/.cursor-to-api/.env, runs doctor, starts proxy. Use when the user wants
  Cursor as OpenAI API, cursor to api, local OpenAI proxy with Cursor subscription,
  LiteLLM/LangChain with Cursor, provides CURSOR_API_KEY, or asks to start
  cursor-api-proxy on Windows/macOS/Linux.
---

# cursor-to-api Setup

Turn the user's **Cursor subscription** into a local OpenAI-compatible service at `http://127.0.0.1:8765/v1`.

**Runtime:** [cursor-to-api](https://github.com/YOUR_USERNAME/cursor-to-api) npm package (launcher around `cursor-api-proxy`).

**Not Cursor IDE context:** The HTTP API only sees `messages` in the request — no `@codebase` or IDE index.

## When the user provides only an API Key

Execute this workflow end-to-end. Do not ask them to run bare `npx cursor-api-proxy`.

### Step 1 — Prerequisites

| Check | Command | If missing |
|-------|---------|------------|
| Node 18+ | `node -v` | Link [nodejs.org](https://nodejs.org/) |
| Cursor CLI | `agent --version` or check `%LOCALAPPDATA%\cursor-agent\agent.cmd` (Windows) / `~/.local/bin/agent` (Linux) | [Cursor CLI docs](https://cursor.com/docs/cli/using) |

Stop and guide install if `agent` is missing. API Key alone is not enough.

### Step 2 — Write config

```bash
npx cursor-to-api@latest init --key USER_PROVIDED_KEY
```

Writes `~/.cursor-to-api/.env` (Windows: `%USERPROFILE%\.cursor-to-api\.env`).

**Security:** Never commit the key. Never paste it into SKILL.md, chat logs in repos, or git.

Alternative if user already has `.env` in cwd: set `CURSOR_API_KEY=` there and skip `init`.

### Step 3 — Doctor (gate)

```bash
npx cursor-to-api@latest doctor
```

All checks must pass before starting:

- ✓ Cursor CLI (agent)
- ✓ CURSOR_API_KEY
- ✓ Proxy health (after start)

If agent fails on Windows, `cursor-to-api` auto-sets `CURSOR_AGENT_BIN` — **do not** use raw `npx cursor-api-proxy`.

### Step 4 — Start service

**API only (for SDK / LiteLLM):**

```bash
npx cursor-to-api@latest proxy
```

Runs in background if user needs the terminal — use their OS background pattern or a dedicated terminal.

**API + browser test UI:**

```bash
npx cursor-to-api@latest start
```

- OpenAI API: `http://127.0.0.1:8765/v1`
- Test UI: `http://127.0.0.1:3456`

### Step 5 — Verify

```bash
curl http://127.0.0.1:8765/health
curl http://127.0.0.1:8765/v1/models
```

Tell the user the wiring:

| Field | Value |
|-------|-------|
| `base_url` | `http://127.0.0.1:8765/v1` |
| `api_key` | `unused` |
| `model` | `auto` |

## Forbidden

- `npx cursor-api-proxy` without `cursor-to-api` — skips `.env` and Windows agent path
- Storing user's API key in project files that may be committed
- Claiming this is official Cursor or uses OpenAI billing

## Modes (optional)

Header `X-Cursor-Mode: ask|plan|agent` on chat requests. Default upstream is `ask` (read-only). See [reference.md](reference.md).

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Authentication required | Re-run `init --key` or `agent login` |
| Command not found: agent | Use `cursor-to-api proxy`, not raw npx |
| Workspace Trust Required | `cursor-to-api` sets chat-only + force when API key present — restart via `cursor-to-api` |
| Port 8765 busy with broken proxy | Kill old process, restart `cursor-to-api proxy` |
| Long prompt fails on Windows | Set `CURSOR_BRIDGE_USE_ACP=true` in `.env` |

## After setup

Give the user a minimal client snippet from [reference.md](reference.md) for their stack (Python SDK, LiteLLM, curl).

## Related

- Broader proxy options (ACP, other bridges): personal skill `cursor-cli-openai-proxy`
- Package README in repo `tools/cursor-to-api/README.md`
