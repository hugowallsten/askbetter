<p align="center"><img src="assets/logo-192.png" width="96" alt="Promptmeister @ logo"></p>

<h1 align="center">@ Promptmeister</h1>

<p align="center"><b>Write sloppy to your AI. Get a great prompt.</b><br>
A free, local <b>MCP server</b> and desktop app that rewrites your rough message into a proven <b>prompt template</b> before <b>Claude</b> (or any AI) sees it.</p>

<p align="center">
<img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
<img alt="Node 18+" src="https://img.shields.io/badge/node-%E2%89%A518-green">
<img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
<img alt="MCP server" src="https://img.shields.io/badge/MCP-server-8A2BE2">
<img alt="Works offline" src="https://img.shields.io/badge/runs-100%25%20local-lightgrey">
</p>

<p align="center"><b>English</b> · <a href="README.sv.md">Svenska</a></p>

<p align="center"><img src="docs/demos/01-sloppy-to-build-plan.gif" width="760" alt="Promptmeister turning a sloppy sentence into a phased build prompt"></p>

## What is this? (the simple version)

You type a messy sentence to your AI, like *"fix login bug it crashes"*. AI answers get much better when your request is clear and well structured, but nobody wants to write that every time.

**Promptmeister does it for you.** Put an `@` in front of your messy text:

1. A small window pops up with your text turned into a clean, structured prompt.
2. You tweak it if you want (or do nothing).
3. It goes to your AI, which starts right away.

While the window is open your AI **waits and spends no tokens**. Everything runs on your own computer. It is free, needs no account, and sends nothing anywhere.

Good for: **prompt engineering**, **Claude Desktop**, **Claude Code**, **Cursor**, **ChatGPT-style prompts**, **CO-STAR**, **RISEN**, **RTF**, **Anthropic XML prompts**, **token budgets**, and **phased build plans** for AI coding agents.

## Install in 3 steps (no experience needed)

**Step 1. Get the files.** Click the green **Code** button on this page, then **Download ZIP**, and unzip it anywhere. (Or run `git clone https://github.com/JARVD/promptmeister.git`.)

**Step 2. Install Node.js** (a free helper program) from [nodejs.org](https://nodejs.org): click the big **LTS** button and run the installer. Version 18 or newer. Nothing else to install.

**Step 3. Run the setup.**
- **Windows:** double-click **`setup.bat`**.
- **Mac / Linux:** open a terminal in the folder and run `node setup.js`.

Then **restart Claude**. Done. Type this in a chat to try it:

```
@ write a landing page for my coffee shop
```

> `setup.bat` adds `@` to Claude Desktop and Claude Code (whichever you have), opens the app, and on Windows also puts a **Promptmeister** shortcut with the logo on your desktop and in the Start menu.

### Or let your AI install it for you

Copy this and paste it into **Claude Code**, Cursor, or any AI agent that can run commands on your computer:

```text
Please install "@ Promptmeister" for me from https://github.com/JARVD/promptmeister

1. Check that Node.js 18 or newer is installed (run `node --version`). If not, tell me how to install it.
2. Clone the repo: git clone https://github.com/JARVD/promptmeister.git
3. Inside the folder, run: node setup.js
   (It registers the MCP server "at" with Claude Desktop and Claude Code.)
4. Run `npm test` and tell me if everything passes.
5. Tell me to restart Claude, then to try:  @ write a landing page for my coffee shop
Do not change any other settings on my computer. Tell me what you did.
```

### Other ways to connect

<details><summary><b>Claude Desktop, one click (.mcpb extension)</b></summary>

Run `npm run pack` in the folder to build `Promptmeister-at.mcpb`, then open that file (or drag it into Claude Desktop, Settings, Extensions).
</details>

<details><summary><b>Claude Code (one command)</b></summary>

```sh
claude mcp add --scope user at -- node /full/path/to/promptmeister/server.js --mcp
```
</details>

<details><summary><b>Claude Desktop, by hand</b></summary>

Add this to `claude_desktop_config.json`, then restart Claude:

```json
{ "mcpServers": { "at": { "command": "node", "args": ["/full/path/to/promptmeister/server.js", "--mcp"] } } }
```
</details>

<details><summary><b>Use it without any AI connected</b></summary>

`npm run app` opens the window. Paste your text, pick a template, press Copy, paste it into any AI.
</details>

If your app does not react to a leading `@`, write "run @ on: ..." instead.

## Why use it?

- **Proven templates:** phased build plans, Anthropic-style XML, CO-STAR, RISEN, RTF, debugging, research with sources, step-by-step thinking.
- **Your AI helps:** it fills in what it already knows about your project and asks the questions it needs answered.
- **Token budget:** set a maximum for the prompt and the reply; Promptmeister trims the least important parts first and tells you what it cut.
- **You stay in control:** edit everything live, pick the language, auto-send after a short countdown.
- **Private and free:** no cloud, no account, no telemetry, zero dependencies.
- **Any language:** Swedish and English included, add more with one JSON file.

## 10 ways to use it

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


## FAQ

**Is it really free?** Yes. MIT license, no account, no paid tier.

**Does it send my text anywhere?** No. It runs on `127.0.0.1` only. The only exception is the optional "AI rewrite" setting, which is off by default.

**Does it cost tokens?** The prompt is rewritten by the app, not by your AI, so the rewrite itself is free. While you edit, your AI waits (about a few tokens per 45 seconds).

**Which AIs work?** Anything that supports MCP tools, such as Claude Desktop and Claude Code. Without MCP you can copy the result into any chatbot.

**It says "node is not recognized".** Install Node.js from nodejs.org, then close and reopen the terminal.

**Nothing happens when I type `@`.** Restart Claude after setup, and check that the `at` tool is enabled in your tools list.

**How do I remove it?** Delete the folder, remove the `at` entry from `claude_desktop_config.json`, or run `claude mcp remove at`.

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

## Contributing

Ideas and fixes are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

A **JARVD** product. Free to download and use locally, no cost, no account, no telemetry. Released under the MIT license, see [LICENSE](LICENSE).
