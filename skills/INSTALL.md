# Installing the cursor-to-api Skill

Give Cursor users this skill so the Agent can set up the local OpenAI API from just an API key (+ Node + Cursor CLI).

## Option A — Personal skill (recommended)

Copy the skill folder into your Cursor skills directory:

```bash
# macOS / Linux
cp -r skills/cursor-to-api ~/.cursor/skills/cursor-to-api

# Windows (PowerShell)
Copy-Item -Recurse skills\cursor-to-api $env:USERPROFILE\.cursor\skills\cursor-to-api
```

Restart Cursor or start a new Agent chat.

## Option B — Project skill

For a team repo:

```bash
mkdir -p .cursor/skills
cp -r skills/cursor-to-api .cursor/skills/cursor-to-api
```

Commit `.cursor/skills/cursor-to-api/` (never commit API keys).

## Usage in Cursor

Example prompts:

- 「帮我把 Cursor 转成本地 OpenAI API，key 是 crsr_xxx」
- 「start cursor-to-api with my API key」
- 「用 Cursor 订阅跑 LiteLLM，这是我的 CURSOR_API_KEY」

The Agent should:

1. Run `npx cursor-to-api@latest init --key …`
2. Run `doctor`
3. Start `proxy` or `start`
4. Return `base_url` and a client example

## Prerequisites (one-time, user machine)

- Node.js 18+
- Cursor CLI (`agent`)
- Cursor subscription + API Key from Cursor Settings

## npm package

The skill orchestrates the **cursor-to-api** CLI. Publish/install:

```bash
npm install -g cursor-to-api
# or
npx cursor-to-api@latest doctor
```
