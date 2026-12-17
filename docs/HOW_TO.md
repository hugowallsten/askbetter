# How to use ASKmessy

ASKmessy turns a rough message into a clear prompt **before** it reaches your AI. English is the default language. Change it any time with the language menu in the top bar.

## 1. Install (once, about 2 minutes)

```bash
git clone https://github.com/hugowallsten/askmessy
cd askmessy
node setup.js
```

Then restart your AI app (Claude Desktop, Claude Code, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio or Codex CLI). You need [Node.js](https://nodejs.org) 18 or newer. There is nothing else to install.

No terminal? Open the app, go to the **Connect** tab, pick your AI app and copy the ready-made prompt into it. See [CONNECT.md](CONNECT.md) for any other model.

## 2. Use it every day

1. In your AI chat, type `@` before a rough message and send it.
2. A window opens with your message rewritten into a proven template. The AI waits, so **no tokens are spent** while you edit.
3. Change the text, pick a style (Build step by step, Structured, Fix a problem, Research, and more) and set a token budget if you like.
4. Press **Send**, or let the countdown finish. The improved prompt goes back to your AI.

## 3. Handy extras

| Tab | What it does |
|---|---|
| **Project** | Keeps follow-up messages in one line, so the AI remembers what came before |
| **Budget** | Enter your plan and cost once. See % used and how much you can spend per day to last the month |
| **Connect** | Copy-ready setup prompts for every supported AI app |
| **Settings** | Rewrite style, optional local AI helper, and language |

## 4. Pick a style, or make your own

Write `@messy-` and a style word anywhere in your message, with no spaces: `best CRM @messy-research`, `login crashes @messy-bug`. In the ASKmessy window, typing `@messy-` shows a list of every option. Styles: auto, build, claude, write, risen, quick, bug, research, think, clean. To make your own, ask your AI: "Make an ASKmessy style called weekly report". It saves it, and you use it with `your notes @messy-weekly-report`. See and edit them in the **Styles** tab.

## 5. Review before the window pops up

Settings has **Open this window by itself**. Turn it off to open ASKmessy yourself from the desktop shortcut, read your prompt first, and then press Send.

## 6. Change the language

Use the language menu in the top bar. Ready now: English and Swedish. To add yours, see [ADDING_A_LANGUAGE.md](ADDING_A_LANGUAGE.md).

## 7. Troubleshooting

- **The window does not open:** restart your AI app, then type `@` again.
- **Nothing is connected:** run `node setup.js` again, or use the Connect tab.
- **Port busy:** ASKmessy tries the next free port automatically. Set `PM_PORT` to choose one.
- **Everything stays on your computer.** Nothing is sent anywhere unless you turn on an optional AI helper yourself.

**Questions?** Click Messy in the bottom right corner of the app. He answers from built-in help and folds down again when you click him.
