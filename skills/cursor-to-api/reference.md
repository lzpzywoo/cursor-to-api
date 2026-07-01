# cursor-to-api — Client Reference

## OpenAI Python SDK

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:8765/v1",
    api_key="unused",
)

r = client.chat.completions.create(
    model="auto",
    messages=[{"role": "user", "content": "Hello"}],
)
print(r.choices[0].message.content)
```

## Streaming

```python
stream = client.chat.completions.create(
    model="auto",
    messages=[{"role": "user", "content": "Count to 5"}],
    stream=True,
)
for chunk in stream:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")
```

## curl

```bash
curl -X POST http://127.0.0.1:8765/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "X-Cursor-Mode: ask" \
  -d '{"model":"auto","stream":false,"messages":[{"role":"user","content":"hi"}]}'
```

## LiteLLM

```python
import litellm

response = litellm.completion(
    model="openai/auto",
    api_base="http://127.0.0.1:8765/v1",
    api_key="unused",
    messages=[{"role": "user", "content": "Hello"}],
)
```

## Modes

| Header | Behavior |
|--------|----------|
| `X-Cursor-Mode: ask` | Read-only (default safe) |
| `X-Cursor-Mode: plan` | Planning, read-only |
| `X-Cursor-Mode: agent` | Can edit files and run commands |

Or env `CURSOR_BRIDGE_MODE=plan` before starting proxy.

## Env file location

Priority: `./.env` → `~/.cursor-to-api/.env` → package `.env`

## Optional env vars

| Variable | Default | Notes |
|----------|---------|-------|
| `CURSOR_BRIDGE_PORT` | `8765` | Proxy port |
| `TEST_SERVER_PORT` | `3456` | Test UI (`start` only) |
| `CURSOR_BRIDGE_CHAT_ONLY_WORKSPACE` | `true` if API key | Sandbox + `--trust` |
| `CURSOR_BRIDGE_FORCE` | `true` | Skip workspace trust |
| `CURSOR_BRIDGE_USE_ACP` | `false` | Windows long prompts |

Full bridge options: [cursor-api-proxy](https://github.com/anyrobert/cursor-api-proxy).

## Limits

- Uses **Cursor subscription quota**, not OpenAI API billing
- Community tool, not endorsed by Cursor
- Bind to `127.0.0.1` only for local use; add `CURSOR_BRIDGE_API_KEY` if exposing beyond localhost
