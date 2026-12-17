<p align="center"><img src="assets/logo-192.png" width="96" alt="Promptmeister @ logo"></p>

<h1 align="center">@ Promptmeister</h1>

<p align="center"><b>Write sloppy to your AI. Get a great prompt.</b><br>
A free, local <b>MCP server</b> and desktop app that rewrites your rough message into a proven <b>prompt template</b> before your AI sees it: <b>Claude, GPT, Gemini, Llama</b> or any model.</p>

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

Good for: **prompt engineering**, **token counter and cost calculator**, **ChatGPT**, **Gemini**, **Llama**, **Ollama**, **Claude Desktop**, **Claude Code**, **Cursor**, **ChatGPT-style prompts**, **CO-STAR**, **RISEN**, **RTF**, **Anthropic XML prompts**, **token budgets**, and **phased build plans** for AI coding agents.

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

### Easiest: use the Connect tab

Open Promptmeister, click **Connect**, pick your app (Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI, LM Studio, ...), press **Copy the prompt**, and paste it into that AI. The prompt already contains the right folder and settings for your computer. The Connect tab shows a green **Connected** when your AI has reached Promptmeister. No MCP app? Pick **Chatbot without tools** for a copy-ready instruction that makes any chatbot behave like Promptmeister.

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
- **Token calculator and budget:** per-model token estimate, context-window meter, cost, and a maximum for the prompt and the reply; Promptmeister trims the least important parts first and tells you what it cut.
- **Follow-up lines:** it remembers what the AI did in each chat, so short follow-ups build on it.
- **Monthly budget planner:** enter your budget once; it tracks usage and sizes your prompts so the month lasts.
- **You stay in control:** edit everything live, pick the language, auto-send after a short countdown.
- **Private and free:** no cloud, no account, no telemetry, zero dependencies.
- **Any language:** Swedish and English included, add more with one JSON file.

## Works with any AI model

Promptmeister is a standard **MCP server**, so it is not tied to Claude. Any app that supports MCP tools can use it, whichever model sits behind it: **Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek** and more. The same window, templates and token budget work everywhere.

- `node setup.js` adds it to every supported app it finds: Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Gemini CLI, LM Studio and Codex CLI.
- Apps that take a link can use `http://127.0.0.1:4747/mcp` (Streamable HTTP) while Promptmeister runs.
- Not using MCP? Copy the finished prompt into any chatbot.
- Optional deeper rewrite with any model: Ollama, LM Studio, Anthropic, or **any OpenAI-compatible API** (OpenAI, OpenRouter, Groq, Mistral, DeepSeek, Gemini, vLLM ...).

Step by step for each app: **[docs/CONNECT.md](docs/CONNECT.md)**. Tested with Claude; the other apps use the same standard but are not all tested yet.

## Token calculator

The footer shows, live, how big your prompt is **for the model you pick** (Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek, Grok or a small local model):

- tokens with a low–high range, not a fake-exact number
- how much of the model's **context window** the prompt and your reply budget use
- **cost**, if you enter your own price per 1M tokens (prices change, so none are built in)
- the **biggest parts** of the prompt, so you can see what to cut
- **Prompt ≤** budget trimming uses the same estimate for the chosen model
- **Count exactly** asks Anthropic's counting endpoint for a true number (needs `ANTHROPIC_API_KEY`; free to call, Claude only)

It is an estimate (typically within 10–15 %), because real tokenizers need large vocabulary files and Promptmeister has no dependencies. Treat it as a good guide, and leave a margin when you are close to a limit.

## Follow-up lines: Promptmeister remembers the conversation

A **line** is one thread of work, like "Server shop". Every prompt you send is saved in a line with a **tag** and the **chat** it belongs to (client, chat name, model), so you can keep several lines going in different chats.

- Pick **New line**, an existing line, or "Don't track" in the Line bar above your text.
- When the AI finishes, it calls `at_report` with a 2–5 line summary, so Promptmeister knows what was done and what is still open. (Standalone? Paste the AI's answer into the line and Promptmeister summarizes it.)
- Your next short follow-up ("add stripe payments") is rewritten **with that summary included**: the AI builds on what exists instead of starting over. A follow-up does not get a fresh "Phase 0", and an automatic template never turns it into a new project.
- Same chat? The AI passes the chat name and Promptmeister **suggests the matching line automatically**.
- The earlier-steps summary is trimmed first when you set a token budget.
- Export a line as Markdown (`Export (.md)`) to keep your prompt history in your repo. Data lives in `~/.promptmeister-at/threads.json`.

The AI only has to do two small things, and both are told to it in the tool result: call `at_report` when done, and pass the line id on the next `@`.

## Monthly budget planner

Tell Promptmeister your **monthly budget** (in money, using your own prices, or in tokens), when it **resets**, and how many **prompts per day** you expect. It then tracks usage automatically and shows:

- how much you have used and how much of the period has passed (are you ahead or behind?)
- your **fair share per day** and what is left today
- a projection: "at this pace you will use X"
- a status: on track, close, too fast, or used up
- **per-prompt budgets** (prompt ≤ N tokens, reply ≤ M tokens) that make the budget last the whole month

Tick **Auto-fit** and the prompt and reply budgets follow your plan by themselves, including the automatic trimming. Usage is counted when you press Send or Copy, with the reply estimated (your reply budget, or a multiple of the prompt). It cannot see usage outside Promptmeister (other chats, subscription message limits), so add that manually or under "Already used this period". Plans are about token/money budgets (API-style usage), not message-count subscriptions.

## 13 ways to use it

Thirteen short demos, recorded from the real app. (Each also exists as MP4 in `docs/demos/`.)

### 1. Sloppy Swedish in, phased build plan out
![Demo 1](docs/demos/01-sloppy-to-build-plan.gif)
Write as it comes. Promptmeister recognises a build request and produces a plan with stop points. [MP4](docs/demos/01-sloppy-to-build-plan.mp4)

### 2. Not code? It switches template
![Demo 2](docs/demos/02-email-costar-templates.gif)
An email gets a writing template (CO-STAR). One click switches to RTF, XML tags, or "just clean up". [MP4](docs/demos/02-email-costar-templates.mp4)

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


### 11. Follow-up lines
![Demo 11](docs/demos/11-follow-up-lines.gif)
Name and tag a line, paste (or let the AI report) what it did, then a short follow-up carries that result. [MP4](docs/demos/11-follow-up-lines.mp4)

### 12. Monthly budget planner
![Demo 12](docs/demos/12-monthly-budget-plan.gif)
Set your monthly budget once. It tracks usage, shows your pace and daily share, and auto-fits prompt and reply budgets. [MP4](docs/demos/12-monthly-budget-plan.mp4)

### 13. Connect any AI in 3 steps
![Demo 13](docs/demos/13-connect-any-ai.gif)
Pick your app, copy the ready-made prompt, paste it into that AI. [MP4](docs/demos/13-connect-any-ai.mp4)

## FAQ

**Is it really free?** Yes. MIT license, no account, no paid tier.

**Does it send my text anywhere?** No. It runs on `127.0.0.1` only. The only exception is the optional "AI rewrite" setting, which is off by default.

**Does it cost tokens?** The prompt is rewritten by the app, not by your AI, so the rewrite itself is free. While you edit, your AI waits (about a few tokens per 45 seconds).

**Which AIs work?** Any app that supports MCP tools, with any model behind it (Claude, GPT, Gemini, Llama and more), see [docs/CONNECT.md](docs/CONNECT.md). Without MCP you can copy the result into any chatbot.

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
| XML tags | General tasks, Anthropic-style tags |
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

Environment variables: `PM_OPENAI_BASE_URL`, `PM_OPENAI_API_KEY`, `PM_OPENAI_MODEL`, `PM_PORT` (4747), `PM_CALL_WAIT_S` (45), `PM_TIMEOUT_MIN` (240), `PM_NO_OPEN=1`, `PM_ANTHROPIC_MODEL`.

## Languages

Swedish and English are included. See [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md).

## Security

The window and API listen on `127.0.0.1` only and refuse requests from other origins. Nothing is sent anywhere unless you enable the optional AI rewrite with a cloud provider.

## Limitations

- The template engine structures and cleans your text, and it does not understand it. The AI's context and the optional AI rewrite add the understanding. Your original text can always be attached.
- Token counts are per-model estimates (typically within 10–15 %), not exact; "Count exactly" works for Claude only.
- The reply budget is an instruction to the AI, not a hard limit.
- Usage tracking only sees prompts that go through Promptmeister, and replies are estimated. Treat the plan as a guide.
- Lines depend on the AI calling `at_report`; if it does not, paste the answer into the line.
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
