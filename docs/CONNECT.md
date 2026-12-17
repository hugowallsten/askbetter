# Connect Promptmeister to any AI

Promptmeister is a standard **MCP server** (Model Context Protocol), so it works with any app that supports MCP tools, whichever model is behind it: Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek and others. The server never talks to a model itself. Your AI app calls the tool `at`, the window opens, and the finished prompt goes back as the tool result.

> **Honest status:** the setup below was tested with Claude (Desktop and Code) and with simulated MCP clients over both transports. The other apps use the same standard, and `setup.js` writes their documented config files, but we have not tested each app ourselves. If one fails, please open an issue.

## The fastest way

Open Promptmeister, click **Connect**, pick your app and copy the prompt. Paste it into that AI. Done. (Nothing to type, the prompt contains your real paths.)

## The command-line way

```sh
node setup.js                 # adds "at" to every supported app it finds
node setup.js --client=cursor,gemini   # only some (ids: claude-desktop, claude-code, cursor, windsurf, vscode, gemini, lmstudio, codex)
```

It looks for: Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Gemini CLI, LM Studio and Codex CLI. Restart the app afterwards.

## What your AI is asked to do

The tool `at` opens the window. A second tool, `at_report`, lets the AI tell Promptmeister what it did, so follow-up prompts in the same line know the state (see "Follow-up lines" in the README). Both are described to the model in the tool definitions and in the tool result, so nothing needs configuring. Models that do not call `at_report` still work: paste the answer into the line instead.

## Two ways to connect (pick what your app supports)

**A. Command (stdio), the most common.** The app starts Promptmeister itself:

```json
{ "mcpServers": { "at": { "command": "node", "args": ["/full/path/to/promptmeister/server.js", "--mcp"] } } }
```

**B. Link (Streamable HTTP).** For apps that only take a URL. Start Promptmeister first (`npm run app`, or the desktop shortcut), then give the app this address:

```
http://127.0.0.1:4747/mcp
```

(The port is 4747 unless it was busy; the Connect tab shows the exact link.) The link only accepts requests from your own computer.

## Per app

| App | How |
|---|---|
| Claude Desktop | `node setup.js`, or install the `.mcpb` file (one click) |
| Claude Code | `claude mcp add --scope user at -- node /path/server.js --mcp` |
| Cursor | `~/.cursor/mcp.json` (or Settings, MCP): snippet A |
| Windsurf | `~/.codeium/windsurf/mcp_config.json`: snippet A |
| VS Code (Copilot) | `mcp.json` in your user folder, key `servers`: `{ "servers": { "at": { "type": "stdio", "command": "node", "args": ["/path/server.js", "--mcp"] } } }` |
| Gemini CLI | `~/.gemini/settings.json`: snippet A |
| Codex CLI | `codex mcp add at -- node /path/server.js --mcp` |
| LM Studio | `~/.lmstudio/mcp.json` (Program tab, Edit mcp.json): snippet A. Works with any local model that supports tool calling |
| Cline / Continue / Zed / others | Add a stdio MCP server with the command `node` and the arguments from snippet A (each app names the fields a little differently) |
| Apps that need a public https link (some web chat apps) | Not supported directly, because Promptmeister is local on purpose. A tunnel would expose your machine, so we do not recommend it |
| Ollama / llama.cpp alone | They are model runners, not MCP clients: use them through one of the apps above, or use Promptmeister standalone and copy the result |

## How to trigger it

Claude apps: start a message with `@`. In other apps the leading `@` may mean something else (file mention), so say it in words:

```
Use the "at" tool on: fix the login bug, it crashes on submit
```

Weaker or small local models sometimes skip tools. If yours does, put the sentence above in the app's system prompt or custom instructions once.

## No MCP at all?

Run `npm run app`, paste your rough text, pick a template, press **Copy**, and paste the result into any chatbot.

## Rewrite engine (optional, off by default)

The built-in templates need no AI. For a deeper rewrite you can plug in a model of your choice in the Settings tab, "Smarter rewrite":

| Provider | Setup |
|---|---|
| Ollama / LM Studio | local, free, auto-detected |
| Anthropic API | `ANTHROPIC_API_KEY` |
| **OpenAI-compatible** | `PM_OPENAI_API_KEY` (or `OPENAI_API_KEY`), optional `PM_OPENAI_BASE_URL`, model in the Model field or `PM_OPENAI_MODEL`. Works with OpenAI, OpenRouter, Groq, Together, Mistral, DeepSeek, Gemini's compatible endpoint, vLLM, llama.cpp server and more |

Example for OpenRouter (set before starting the app):
```sh
export PM_OPENAI_BASE_URL=https://openrouter.ai/api/v1
export PM_OPENAI_API_KEY=sk-or-...
```
