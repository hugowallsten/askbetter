<p align="center"><img src="assets/logo-192.png" width="96" alt="Promptmeister logo"></p>

# @ Promptmeister

**English** · [Svenska](README.sv.md)

**Write sloppy to your AI. Get a great prompt.**

Type `@` before a rough message in Claude. Promptmeister opens a small window, rewrites your text into a proven prompt structure live, lets you fix the last details, and only then sends it. While you edit, your AI is paused and spends no tokens on your half-written message.

- **Proven templates**: phased build plans, Anthropic-style XML, CO-STAR, RISEN, RTF, debugging, research with sources, step-by-step thinking.
- **Your AI helps**: it fills in what it already knows about your project and asks the questions it would need answered.
- **You stay in control**: edit everything, set a token budget, pick the language, auto-send when you are done.
- **Local and private**: no cloud service, no account, no dependencies. Runs on your computer.

> Status: private preview. Everything below is runnable today; see [Limitations](#limitations).

## See it in action

Ten short demos, recorded from the real app. (Each also exists as MP4 in `docs/demos/`.)

### 1. Sloppy Swedish in, phased build plan out
![Demo 1](docs/demos/01-sloppy-to-build-plan.gif)
Write as it comes. Promptmeister recognises a build request and produces a plan with stop points. [MP4](docs/demos/01-sloppy-to-build-plan.mp4)

### 2. Not code? It switches template
![Demo 2](docs/demos/02-email-costar-templates.gif)
An email gets a writing template (CO-STAR). One click switches to RTF, Claude XML, or "just clean up". [MP4](docs/demos/02-email-costar-templates.mp4)

### 3. Messy bug report, debugging workflow
![Demo 3](docs/demos/03-bug-report-debug-template.gif)
Reproduce, find the root cause, make the smallest fix, verify. Your constraints ("don't touch the db code") are kept. [MP4](docs/demos/03-bug-report-debug-template.mp4)

### 4. Research with sources
![Demo 4](docs/demos/04-research-with-sources.gif)
Several searches, primary sources, links and dates. Switch the output to Markdown headings if you prefer. [MP4](docs/demos/04-research-with-sources.mp4)

### 5. Token budget
![Demo 5](docs/demos/05-token-budget.gif)
Set a maximum prompt length. Promptmeister drops the least important parts first and tells you what it cut. [MP4](docs/demos/05-token-budget.mp4)

### 6. Phases, pauses and detail level
![Demo 6](docs/demos/06-phases-and-pause.gif)
From 1 to 7 build phases, "pause between phases" so the AI waits for your OK, and a short detail level for small jobs. [MP4](docs/demos/06-phases-and-pause.mp4)

### 7. Your AI brings context and questions
![Demo 7](docs/demos/07-ai-brings-context.gif)
The connected AI fills in project, stack, files and rules, and asks what it needs. Your answers go into the prompt, which is then returned to the AI. [MP4](docs/demos/07-ai-brings-context.mp4)

### 8. Auto-send countdown
![Demo 8](docs/demos/08-auto-send-countdown.gif)
Nothing to fix? Do nothing. Any key or click stops the countdown. [MP4](docs/demos/08-auto-send-countdown.mp4)

### 9. Any language
![Demo 9](docs/demos/09-any-language.gif)
Interface language and prompt language are separate. Add a language by adding one JSON file. [MP4](docs/demos/09-any-language.mp4)

### 10. For coding agents, edit by hand, copy anywhere
![Demo 10](docs/demos/10-coding-agent-copy.gif)
Target Claude Code or Cursor, edit the result, and copy it. Works standalone without any AI connected. [MP4](docs/demos/10-coding-agent-copy.mp4)

## Install

Requires [Node.js](https://nodejs.org) 18 or newer. There are no packages to install.

**Easiest (Windows):** run `setup.bat`. It adds `@` to Claude Desktop and Claude Code (whichever you have), creates a Promptmeister shortcut with the logo on your desktop and in the Start menu, and starts the app. Then restart Claude.

**Claude Desktop, one click:** build the extension with `npm run pack` and open the resulting `.mcpb` file (or add it under Settings, Extensions).

**Claude Code:**
```sh
claude mcp add --scope user at -- node /path/to/promptmeister/server.js --mcp
```

**Claude Desktop, by hand** (`claude_desktop_config.json`):
```json
{ "mcpServers": { "at": { "command": "node", "args": ["/path/to/promptmeister/server.js", "--mcp"] } } }
```

**Standalone (no AI connected):** `npm run app` opens the window; paste text, copy the result.

Then start a message with `@`:

```
@ fix the login bug, it crashes on submit
```

If your client does not react to a leading `@`, say "run @ on: ..." or use the `/mcp__at__at` command.

## How it works

1. You write `@ <rough text>`. The AI calls the MCP tool `at`.
2. Before opening the window, the AI adds what it knows (context, questions, a suggested template).
3. Promptmeister opens its window and holds the call open. The AI does nothing and spends no tokens.
4. You edit; the prompt is rewritten live. You press Send (or auto-send fires).
5. The finished prompt is returned as the tool result and the AI starts on it immediately.

Some clients and bridges cut off long tool calls. So the server answers "still waiting" after 45 seconds, and the AI calls `at` again with the session id (`PM_CALL_WAIT_S` changes the interval). Waiting is therefore nearly free, not entirely free: a few tokens per 45 seconds.

## Templates

| Template | Use for |
|---|---|
| Build in phases | Apps, features, tools: plan, then numbered phases with deliverables, "done when" checks and stops |
| Claude XML | General tasks, Anthropic-style tags |
| CO-STAR | Writing: context, objective, style, tone, audience, response |
| RISEN | Analysis and planning: role, instructions, steps, end goal, narrowing |
| RTF | Short and fast: role, task, format |
| Debug | Bugs: reproduce, root cause, minimal fix, verify |
| Research + sources | Questions needing links and dates |
| Think step by step | Reasoning in `<thinking>`, answer in `<answer>` |
| Just clean up | Fix spelling and tidy, keep structure |

"Auto" picks one from your wording.

## Settings

Template, detail level, phase count, pause between phases, ask first, self-verify, require sources, prompt budget, reply budget, auto-send seconds, interface language, prompt language, XML or Markdown, chat or coding agent, tone, custom role, keep original text, auto-copy. Settings are saved in `~/.promptmeister-at/settings.json`.

Optional **AI rewrite** (off by default) can use Ollama or LM Studio locally, or the Anthropic API (`ANTHROPIC_API_KEY`, costs tokens) for a deeper rewrite than the template engine.

Environment variables: `PM_PORT` (4747), `PM_CALL_WAIT_S` (45), `PM_TIMEOUT_MIN` (240), `PM_NO_OPEN=1`, `PM_ANTHROPIC_MODEL`.

## Languages

Swedish and English are included. See [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md).

## Security

The window and API listen on `127.0.0.1` only and refuse requests from other origins. Nothing is sent anywhere unless you enable the optional AI rewrite with a cloud provider.

## Limitations

- The template engine structures and cleans your text, and it does not understand it. The AI's context and the optional AI rewrite add the understanding. Your original text can always be attached.
- Token counts are estimates (about 3.6 characters per token).
- The reply budget is an instruction to the AI, not a hard limit.
- Tested with simulated MCP clients, headless browsers and one live Claude session. Not tested on macOS or Linux desktops.
- A leading `@` may be treated as a file mention by some clients.

## Development

```sh
npm test                      # engine, translations and MCP protocol
python3 scripts/record-demos.py   # re-record the demos (needs playwright, ffmpeg)
```

## License

A **JARVD** product. Free to download and use locally, no cost, no account, no telemetry. Released under the MIT license, see [LICENSE](LICENSE).
