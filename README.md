<p align="center"><img src="assets/logo-192.png" width="96" alt="Messy, the ASKmessy mascot: a chat bubble with messy hair"></p>

<h1 align="center">ASKmessy</h1>

<p align="center"><b>Type it messy. Your AI gets it right.</b><br>
A free app that turns your rough message into a clear one, before it reaches ChatGPT, Claude, Gemini or any other AI.</p>

<p align="center">
<img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
<img alt="Node 18+" src="https://img.shields.io/badge/node-%E2%89%A518-green">
<img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
<img alt="MCP server" src="https://img.shields.io/badge/MCP-server-8A2BE2">
<img alt="Works offline" src="https://img.shields.io/badge/runs-100%25%20local-lightgrey">
</p>

<p align="center"><img src="docs/demos/09-send-straight-back.gif" width="760" alt="Type @ in your AI chat, finish the prompt in the ASKmessy window, and it goes straight back to your AI"></p>

## Meet Messy

<p align="center"><a href="docs/demos/ASKmessy-tour.mp4"><img src="docs/demos/tour-poster.png" width="760" alt="Watch the 4-minute tour: Messy explains every feature"></a><br><sub><b>Watch the 4-minute tour</b>: Messy talks you through every feature, from connecting your AI to the monthly budget. (Click to play.)</sub></p>

This is Messy. You write messy, and Messy does not mind. **Messy reads what you wrote, tidies it up, and hands your AI a clear task.** Every time you type `@messy`, Messy cleans up your sentence and sends it on.

## What does it do?

Connect ASKmessy to your AI once. After that, **you never leave your AI chat**:

1. **Write there.** Type `@messy` in front of a rough message, like *"@messy fix login bug it crashes"*, and send it. Add a style word anywhere in the message to steer it, like `@messy-bug` or `@messy-research`.
2. **Finish it here.** A small window opens with a clear, well-organized version. Change anything you like. Your AI **waits and uses no tokens** while you do.
3. **It goes straight back.** Press Send (or let the countdown run). Your finished prompt flies off as a letter, Messy eats it, and your AI gets it and starts working. No copy and paste.

That is the whole thing. It takes about ten seconds, it is free, it needs no account, and everything stays on your computer.

<sub>Keywords: prompt engineering, prompt improver, prompt optimizer, prompt generator, prompt rewriter, MCP server, Model Context Protocol, token counter, token budget, LLM cost calculator, ChatGPT, Claude, Claude Desktop, Claude Code, Gemini, Llama, Mistral, Qwen, DeepSeek, Cursor, Windsurf, VS Code, Ollama, LM Studio, CO-STAR, free, open source, runs locally.</sub>

## Set it up in 3 steps

**Step 1. Get the files.** Click the green **Code** button on this page, then **Download ZIP**, and unzip it anywhere. (Or run `git clone https://github.com/hugowallsten/askmessy.git`.)

**Step 2. Install Node.js** (a free helper program) from [nodejs.org](https://nodejs.org): click the big **LTS** button and run the installer. Version 18 or newer. Nothing else to install.

**Step 3. Run the setup.**
- **Windows:** double-click **`ASKmessy.bat`**.
- **Mac / Linux:** open a terminal in the folder and run `node setup.js`.

Then **restart Claude**. Done. Type this in a chat to try it:

```
@messy write a landing page for my coffee shop
```

> `ASKmessy.bat` adds `@` to Claude Desktop and Claude Code (whichever you have), opens the app, and on Windows also puts a **ASKmessy** shortcut with the logo on your desktop and in the Start menu.

### Easiest: use the Connect tab

Open ASKmessy, click **Connect**, pick your app (Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI, LM Studio, ...), press **Copy the prompt**, and paste it into that AI. The prompt already contains the right folder and settings for your computer. The Connect tab shows a green **Connected** when your AI has reached ASKmessy. No MCP app? Pick **Chatbot without tools** for a copy-ready instruction that makes any chatbot behave like ASKmessy.

### Or let your AI install it for you

Copy this and paste it into **Claude Code**, Cursor, or any AI agent that can run commands on your computer:

```text
Please install "@ ASKmessy" for me from https://github.com/hugowallsten/askmessy

1. Check that Node.js 18 or newer is installed (run `node --version`). If not, tell me how to install it.
2. Clone the repo: git clone https://github.com/hugowallsten/askmessy.git
3. Inside the folder, run: node setup.js
   (It registers the MCP server "at" with Claude Desktop and Claude Code.)
4. Run `npm test` and tell me if everything passes.
5. Tell me to restart Claude, then to try:  @messy write a landing page for my coffee shop
Do not change any other settings on my computer. Tell me what you did.
```

### Other ways to connect

<details><summary><b>Claude Desktop, one click (.mcpb extension)</b></summary>

Run `npm run pack` in the folder to build `ASKmessy.mcpb`, then open that file (or drag it into Claude Desktop, Settings, Extensions).
</details>

<details><summary><b>Claude Code (one command)</b></summary>

```sh
claude mcp add --scope user at -- node /full/path/to/askmessy/server.js --mcp
```
</details>

<details><summary><b>Claude Desktop, by hand</b></summary>

Add this to `claude_desktop_config.json`, then restart Claude:

```json
{ "mcpServers": { "at": { "command": "node", "args": ["/full/path/to/askmessy/server.js", "--mcp"] } } }
```
</details>

<details><summary><b>Use it without any AI connected</b></summary>

`npm run app` opens the window. Paste your text, pick a template, press Copy, paste it into any AI.
</details>

If your app does not react to a leading `@messy`, write "run @ on: ..." instead.

## Ask Messy: help without an AI

Stuck? Click **Messy** in the bottom right corner of the app (click again to close) and type your question, like *"how do I stop the window popping up?"*. Messy answers from built-in help (23 ready-made answers in English and Swedish), so nothing needs to be connected and nothing leaves your computer.

## Pick a style with @

Write your whole message, and put `@messy-` plus a style word **anywhere** in it, with no spaces:

```
best CRM for a small coffee shop @messy-research
login crashes on mobile @messy-bug
@messy-write email to Anna, the delivery is two days late
@messy-clean   (only tidies the wording)
```

**See every option:** In the ASKmessy window, type `@messy-` and every style pops up as a list. In your AI app, ASKmessy also registers each style as an MCP *prompt* and *resource* named `messy-research`, `messy-bug` and so on, so apps that list MCP items (for example Claude Code's `/` and `@` menus, or Claude Desktop's **+** menu) show them. What the chat box itself suggests is up to each app. If it shows nothing, you can always just type `@messy-research` yourself.

No style? Just write `@messy` and Messy chooses. Once ASKmessy is installed, your AI sees the full list of styles (yours included) and can tell you what exists.

| Style | What it does |
|---|---|
| `auto` | Messy picks the best fit (default) |
| `build` | Build something in phases with a clear plan |
| `claude` | Structured XML-tag prompt |
| `write` | Writing, emails, posts: audience, tone, format |
| `risen` | Role, steps and end goal for analysis and plans |
| `quick` | Short and light: role, task, format |
| `bug` | Fix a bug: symptoms, cause, minimal fix, test |
| `research` | Research with sources and cross-checking |
| `think` | Reason step by step |
| `clean` | Only tidy the wording |

**Make your own style with your AI.** Tell your AI: *"Make an ASKmessy style called weekly report"*. It writes the template and saves it with the `at_style` tool. Then add `@messy-weekly-report` to a message, like `shipped login, fixed bug 12 @messy-weekly-report`. You can also add and delete styles in the **Styles** tab, or write them there by hand: put `{{text}}` where your message should go.

## Review before it pops up

By default the window opens by itself when you type `@messy`. Prefer to look first? Turn off **Open this window by itself** in **Settings**. Your AI keeps waiting at no cost, and you open ASKmessy from the desktop shortcut when you are ready.

## What you get

- **Proven templates:** phased build plans, Anthropic-style XML, CO-STAR, RISEN, RTF, debugging, research with sources, step-by-step thinking.
- **Your AI helps:** it fills in what it already knows about your project and asks the questions it needs answered.
- **Token calculator and budget:** per-model token estimate, context-window meter, cost, and a maximum for the prompt and the reply; ASKmessy trims the least important parts first and tells you what it cut.
- **Follow-up lines:** it remembers what the AI did in each chat, so short follow-ups build on it.
- **Monthly budget planner:** enter your budget once; it tracks usage and sizes your prompts so the month lasts.
- **You stay in control:** edit everything live, pick the language, auto-send after a short countdown.
- **Private and free:** no cloud, no account, no telemetry, zero dependencies.
- **Any language:** Swedish and English included, add more with one JSON file.

## Works with any AI

ASKmessy is a standard **MCP server**, so it is not tied to Claude. Any app that supports MCP tools can use it, whichever model sits behind it: **Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek** and more. The same window, templates and token budget work everywhere.

- `node setup.js` adds it to every supported app it finds: Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Gemini CLI, LM Studio and Codex CLI.
- Apps that take a link can use `http://127.0.0.1:4747/mcp` (Streamable HTTP) while ASKmessy runs.
- Not using MCP? Copy the finished prompt into any chatbot.
- Optional deeper rewrite with any model: Ollama, LM Studio, Anthropic, or **any OpenAI-compatible API** (OpenAI, OpenRouter, Groq, Mistral, DeepSeek, Gemini, vLLM ...).

Step by step for each app: **[docs/CONNECT.md](docs/CONNECT.md)**. Tested with Claude; the other apps use the same standard but are not all tested yet.

## See what your message costs

The footer shows, live, how big your prompt is **for the model you pick** (Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek, Grok or a small local model):

- tokens with a low–high range, not a fake-exact number
- how much of the model's **context window** the prompt and your reply budget use
- **cost**, if you enter your own price per 1M tokens (prices change, so none are built in)
- the **biggest parts** of the prompt, so you can see what to cut
- **Prompt ≤** budget trimming uses the same estimate for the chosen model
- **Count exactly** asks Anthropic's counting endpoint for a true number (needs `ANTHROPIC_API_KEY`; free to call, Claude only)

It is an estimate (typically within 10–15 %), because real tokenizers need large vocabulary files and ASKmessy has no dependencies. Treat it as a good guide, and leave a margin when you are close to a limit.

## It remembers your project

A **project** is one thread of work, like "Server shop". Every message you send is saved in a project with a **tag** and the **chat** it belongs to, so you can keep several projects going in different chats.

- Pick **New project**, an existing project, or "Don't remember" above your text.
- When the AI finishes, it calls `at_report` with a 2–5 line summary, so ASKmessy knows what was done and what is still open. (Standalone? Paste the AI's answer into the line and ASKmessy summarizes it.)
- Your next short follow-up ("add stripe payments") is rewritten **with that summary included**: the AI builds on what exists instead of starting over. A follow-up does not get a fresh "Phase 0", and an automatic template never turns it into a new project.
- Same chat? The AI passes the chat name and ASKmessy **suggests the matching line automatically**.
- The earlier-steps summary is trimmed first when you set a token budget.
- Export a line as Markdown (`Export (.md)`) to keep your prompt history in your repo. Data lives in `~/.askmessy/threads.json`.

The AI only has to do two small things, and both are told to it in the tool result: call `at_report` when done, and pass the line id on the next `@`.

## Make your budget last all month

Tell ASKmessy your **monthly budget** (in money, using your own prices, or in tokens), when it **resets**, and how many **prompts per day** you expect. It then tracks usage automatically and shows:

- how much you have used and how much of the period has passed (are you ahead or behind?)
- your **fair share per day** and what is left today
- a projection: "at this pace you will use X"
- a status: on track, close, too fast, or used up
- **per-prompt budgets** (prompt ≤ N tokens, reply ≤ M tokens) that make the budget last the whole month

Tick **Auto-fit** and the prompt and reply budgets follow your plan by themselves, including the automatic trimming. Usage is counted when you press Send or Copy, with the reply estimated (your reply budget, or a multiple of the prompt). It cannot see usage outside ASKmessy (other chats, subscription message limits), so add that manually or under "Already used this period". Plans are about token/money budgets (API-style usage), not message-count subscriptions.

## See it in action

Fifteen short demos, recorded from the real app. (Each also exists as MP4 in `docs/demos/`.)

### 1. Sloppy in, phased build plan out
![Demo 1](docs/demos/01-sloppy-to-build-plan.gif)
Write as it comes. ASKmessy recognises a build request and produces a plan with stop points. [MP4](docs/demos/01-sloppy-to-build-plan.mp4)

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
Set a maximum prompt length. ASKmessy drops the least important parts first and tells you what it cut. [MP4](docs/demos/05-token-budget.mp4)

### 6. Phases, pauses and detail level
![Demo 6](docs/demos/06-phases-and-pause.gif)
From 1 to 7 build phases, "pause between phases" so the AI waits for your OK, and a short detail level for small jobs. [MP4](docs/demos/06-phases-and-pause.mp4)

### 7. Your AI brings context and questions
![Demo 7](docs/demos/07-ai-brings-context.gif)
The connected AI fills in project, stack, files and rules, and asks what it needs. Your answers go into the prompt, which is then returned to the AI. [MP4](docs/demos/07-ai-brings-context.mp4)

### 8. Auto-send countdown
![Demo 8](docs/demos/08-auto-send-countdown.gif)
Nothing to fix? Do nothing. Any key or click stops the countdown. [MP4](docs/demos/08-auto-send-countdown.mp4)

### 9. Type @messy, finish, and it goes straight back
![Demo 9](docs/demos/09-send-straight-back.gif)
The whole flow: write `@messy` and a rough message in your AI chat, polish it in the window while your AI waits, press Send. Your finished prompt flies off as a letter and Messy eats it on the way to your AI. [MP4](docs/demos/09-send-straight-back.mp4)

### 14. Pick a style with `@messy`
![Demo 14](docs/demos/14-pick-a-style-with-at.gif)
Write `@messy-` and a style word anywhere in your message to choose how Messy rewrites it. Type `@messy-` to see every option: `@messy-research`, `@messy-bug`, `@messy-write`. [MP4](docs/demos/14-pick-a-style-with-at.mp4)

### 15. Ask Messy, the built-in help chat
![Demo 15](docs/demos/15-ask-messy-help-chat.gif)
Questions? Click **Messy** in the bottom right corner of the app. He answers common questions from built-in help. [MP4](docs/demos/15-ask-messy-help-chat.mp4)

### 10. For coding agents, edit by hand, copy anywhere
![Demo 10](docs/demos/10-coding-agent-copy.gif)
Target Claude Code or Cursor, edit the result, and copy it. Works standalone without any AI connected. [MP4](docs/demos/10-coding-agent-copy.mp4)


### 11. It remembers your project
![Demo 11](docs/demos/11-follow-up-lines.gif)
Name and tag a project, paste (or let the AI report) what it did, then a short follow-up carries that result. [MP4](docs/demos/11-follow-up-lines.mp4)

### 12. Budget that lasts the month
![Demo 12](docs/demos/12-monthly-budget-plan.gif)
Set your monthly budget once. It tracks usage, shows your pace and daily share, and auto-fits prompt and reply budgets. [MP4](docs/demos/12-monthly-budget-plan.mp4)

### 13. Connect any AI in 3 steps
![Demo 13](docs/demos/13-connect-any-ai.gif)
Pick your app, copy the ready-made prompt, paste it into that AI. [MP4](docs/demos/13-connect-any-ai.mp4)

- 📘 **Step-by-step guide:** [docs/HOW_TO.md](docs/HOW_TO.md) (and the **Ask Messy** help chat in the corner of the app)
- 🌍 **Language:** English by default. Switch language in the top bar of the app.

## Questions

**Is it really free?** Yes. MIT license, no account, no paid tier.

**Does it send my text anywhere?** No. It runs on `127.0.0.1` only. The only exception is the optional "AI rewrite" setting, which is off by default.

**Does it cost tokens?** The prompt is rewritten by the app, not by your AI, so the rewrite itself is free. While you edit, your AI waits (about a few tokens per 45 seconds).

**Which AIs work?** Any app that supports MCP tools, with any model behind it (Claude, GPT, Gemini, Llama and more), see [docs/CONNECT.md](docs/CONNECT.md). Without MCP you can copy the result into any chatbot.

**It says "node is not recognized".** Install Node.js from nodejs.org, then close and reopen the terminal.

**Nothing happens when I type `@messy`.** Restart Claude after setup, and check that the `at` tool is enabled in your tools list.

**How do I remove it?** Delete the folder, remove the `at` entry from `claude_desktop_config.json`, or run `claude mcp remove at`.

## How it works (short)

1. You write `@messy <rough text>`. The AI calls the MCP tool `at`.
2. Before opening the window, the AI adds what it knows (context, questions, a suggested template).
3. ASKmessy opens its window and holds the call open. The AI does nothing and spends no tokens.
4. You edit; the prompt is rewritten live. You press Send (or auto-send fires).
5. The finished prompt is returned as the tool result and the AI starts on it immediately.

Some clients and bridges cut off long tool calls. So the server answers "still waiting" after 45 seconds, and the AI calls `at` again with the session id (`PM_CALL_WAIT_S` changes the interval). Waiting is therefore nearly free, not entirely free: a few tokens per 45 seconds.

## Ready-made styles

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

Template, detail level, phase count, pause between phases, ask first, self-verify, require sources, prompt budget, reply budget, auto-send seconds, interface language, prompt language, XML or Markdown, chat or coding agent, tone, custom role, keep original text, auto-copy. Settings are saved in `~/.askmessy/settings.json`.

Optional **AI rewrite** (off by default) can use Ollama or LM Studio locally, or the Anthropic API (`ANTHROPIC_API_KEY`, costs tokens) for a deeper rewrite than the template engine.

Environment variables: `PM_OPENAI_BASE_URL`, `PM_OPENAI_API_KEY`, `PM_OPENAI_MODEL`, `PM_PORT` (4747), `PM_CALL_WAIT_S` (45), `PM_TIMEOUT_MIN` (240), `PM_NO_OPEN=1`, `PM_ANTHROPIC_MODEL`.

## Languages

English is the default. Switch language in the top bar; Swedish is included. See [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md).

## Privacy

The window and API listen on `127.0.0.1` only and refuse requests from other origins. Nothing is sent anywhere unless you enable the optional AI rewrite with a cloud provider.

## Good to know

- The template engine structures and cleans your text, and it does not understand it. The AI's context and the optional AI rewrite add the understanding. Your original text can always be attached.
- Token counts are per-model estimates (typically within 10–15 %), not exact; "Count exactly" works for Claude only.
- The reply budget is an instruction to the AI, not a hard limit.
- Usage tracking only sees prompts that go through ASKmessy, and replies are estimated. Treat the plan as a guide.
- Lines depend on the AI calling `at_report`; if it does not, paste the answer into the line.
- Tested with simulated MCP clients, headless browsers and one live Claude session. Not tested on macOS or Linux desktops.
- A leading `@` may be treated as a file mention by some clients.

## For developers

```sh
npm test                      # engine, translations and MCP protocol
python3 scripts/record-demos.py   # re-record the demos (needs playwright, ffmpeg)
```

## Contributing

Ideas and fixes are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

A **JARVD** product, owned by Ivrell Wallsten AB and Ravalation AB. Free to download and use locally, no cost, no account, no telemetry. Released under the MIT license, see [LICENSE](LICENSE).
