# GitHub page setup (for maintainers)

Do this once after the repository exists. Settings that are not in files must be set by hand.

**About box (top right, gear icon)**
- Description: `Free local MCP server for any AI model (Claude, GPT, Gemini, Llama): write sloppy, get a great prompt. Templates, token counter, budget.`
- Website: leave empty or link to the README.
- Topics (paste all): `mcp` `mcp-server` `model-context-protocol` `prompt-engineering` `prompt-template` `prompt-generator` `prompt-optimizer` `claude` `claude-desktop` `claude-code` `anthropic` `ai-agents` `llm` `cursor` `developer-tools` `desktop-app` `token-budget` `co-star` `zero-dependencies` `token-counter` `openai` `gemini` `llama` `ollama` `chatgpt` `mcp-client`

**Social preview:** Settings, General, Social preview, upload `assets/social-preview.png` (1280x640).

**Features:** enable Issues and Discussions; add the "Report a vulnerability" option under Security.

**Or with the GitHub CLI**
```sh
gh repo edit JARVD/promptmeister \
  --description "Free local MCP server for any AI model (Claude, GPT, Gemini, Llama): write sloppy, get a great prompt. Templates, token counter, budget." \
  --add-topic mcp --add-topic mcp-server --add-topic model-context-protocol \
  --add-topic prompt-engineering --add-topic prompt-template --add-topic prompt-generator \
  --add-topic prompt-optimizer --add-topic claude --add-topic claude-desktop \
  --add-topic claude-code --add-topic anthropic --add-topic ai-agents --add-topic llm \
  --add-topic cursor --add-topic developer-tools --add-topic desktop-app \
  --add-topic token-budget --add-topic co-star --add-topic zero-dependencies --add-topic token-counter --add-topic openai --add-topic gemini \
  --add-topic llama --add-topic ollama --add-topic chatgpt --add-topic mcp-client
```

**Going public:** Settings, General, Danger Zone, Change visibility. Then create a release (tag `v1.0.0`) and attach `Promptmeister-at.mcpb`.
