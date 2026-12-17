# Security

AskBetter runs only on your computer: the window and API listen on `127.0.0.1` and reject other origins. It has no runtime dependencies.

## Reporting a vulnerability
Please do **not** open a public issue. Use GitHub's "Report a vulnerability" button under the Security tab of this repository, or contact the maintainers privately (Ivrell Wallsten AB / Ravalation AB, JARVD). We aim to answer within a week.

## Notes
- The optional "AI rewrite" setting sends your text to the provider you choose (Ollama/LM Studio locally, or the Anthropic API). It is off by default.
- Settings are stored in `~/.askbetter/settings.json`. An API key is only read from the `ANTHROPIC_API_KEY` environment variable and is never written to disk by AskBetter.
