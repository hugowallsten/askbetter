<p align="center"><img src="assets/logo-192.png" width="96" alt="Promptmeister logo"></p>

# @ Promptmeister

[English](README.md) · **Svenska**

**Skriv slarvigt till din AI. Få en toppprompt.**

Skriv `@` före ett slarvigt meddelande i Claude. Promptmeister öppnar ett litet fönster, skriver om texten till en beprövad promptstruktur live, låter dig putsa klart och skickar först då. Medan du redigerar står din AI still och förbrukar inga tokens på ditt halvfärdiga meddelande.

- **Beprövade mallar**: fasade byggplaner, XML i Anthropics stil, CO-STAR, RISEN, RTF, felsökning, research med källor, steg-för-steg-tänkande.
- **Din AI hjälper till**: den fyller i vad den redan vet om ditt projekt och ställer frågorna den behöver få svar på.
- **Du styr**: redigera allt, sätt token-budget, välj språk, auto-skicka när du är klar.
- **Lokalt och privat**: ingen molntjänst, inget konto, inga beroenden. Körs på din dator.

> Status: privat förhandsversion. Allt nedan går att köra idag; se [Begränsningar](#begränsningar).

## Se det i action

Tio korta demos, inspelade från den riktiga appen. (Varje demo finns även som MP4 i `docs/demos/`.)

### 1. Slarvig svenska in, fasad byggplan ut
![Demo 1](docs/demos/01-sloppy-to-build-plan.gif)
Skriv som det kommer. Promptmeister känner igen en byggförfrågan och gör en plan med stoppunkter. [MP4](docs/demos/01-sloppy-to-build-plan.mp4)

### 2. Inte kod? Den byter mall
![Demo 2](docs/demos/02-email-costar-templates.gif)
Ett mejl får en skrivmall (CO-STAR). Ett klick byter till RTF, Claude XML eller "bara städa". [MP4](docs/demos/02-email-costar-templates.mp4)

### 3. Rörig buggrapport, felsökningsflöde
![Demo 3](docs/demos/03-bug-report-debug-template.gif)
Reproducera, hitta rotorsaken, gör minsta fix, verifiera. Dina begränsningar ("rör inte db-koden") bevaras. [MP4](docs/demos/03-bug-report-debug-template.mp4)

### 4. Research med källor
![Demo 4](docs/demos/04-research-with-sources.gif)
Flera sökningar, primärkällor, länkar och datum. Byt till Markdown-rubriker om du föredrar det. [MP4](docs/demos/04-research-with-sources.mp4)

### 5. Token-budget
![Demo 5](docs/demos/05-token-budget.gif)
Sätt en maxlängd för prompten. Promptmeister kapar det minst viktiga först och berättar vad den tog bort. [MP4](docs/demos/05-token-budget.mp4)

### 6. Faser, pauser och detaljnivå
![Demo 6](docs/demos/06-phases-and-pause.gif)
1 till 7 byggfaser, "stanna mellan faser" så AI:n väntar på ditt OK, och kort detaljnivå för småjobb. [MP4](docs/demos/06-phases-and-pause.mp4)

### 7. Din AI tar med kontext och frågor
![Demo 7](docs/demos/07-ai-brings-context.gif)
Den anslutna AI:n fyller i projekt, stack, filer och regler och frågar vad den behöver. Dina svar går in i prompten, som sedan returneras till AI:n. [MP4](docs/demos/07-ai-brings-context.mp4)

### 8. Nedräkning för auto-skicka
![Demo 8](docs/demos/08-auto-send-countdown.gif)
Inget att ändra? Gör ingenting. Alla tangenttryck eller klick stoppar nedräkningen. [MP4](docs/demos/08-auto-send-countdown.mp4)

### 9. Vilket språk som helst
![Demo 9](docs/demos/09-any-language.gif)
Gränssnittsspråk och promptspråk är separata. Lägg till ett språk genom att lägga till en JSON-fil. [MP4](docs/demos/09-any-language.mp4)

### 10. För kodagenter, redigera för hand, kopiera vart som helst
![Demo 10](docs/demos/10-coding-agent-copy.gif)
Rikta mot Claude Code eller Cursor, redigera resultatet och kopiera det. Fungerar fristående utan ansluten AI. [MP4](docs/demos/10-coding-agent-copy.mp4)

## Installera

Kräver [Node.js](https://nodejs.org) 18 eller nyare. Inga paket att installera.

**Enklast (Windows):** kör `setup.bat`. Den lägger in `@` i Claude Desktop och Claude Code (de du har), skapar en Promptmeister-genväg med loggan på skrivbordet och i Startmenyn och startar appen. Starta sedan om Claude.

**Claude Desktop, ett klick:** bygg tillägget med `npm run pack` och öppna den skapade `.mcpb`-filen (eller lägg till under Inställningar, Extensions).

**Claude Code:**
```sh
claude mcp add --scope user at -- node /path/to/promptmeister/server.js --mcp
```

**Claude Desktop, för hand** (`claude_desktop_config.json`):
```json
{ "mcpServers": { "at": { "command": "node", "args": ["/path/to/promptmeister/server.js", "--mcp"] } } }
```

**Fristående (utan AI):** `npm run app` öppnar fönstret; klistra in text, kopiera resultatet.

Börja sedan ett meddelande med `@`:

```
@ fix the login bug, it crashes on submit
```

Om din klient inte reagerar på ett inledande `@`, skriv "kör @ på: ..." eller använd kommandot `/mcp__at__at`.

## Så fungerar det

1. Du skriver `@ <slarvig text>`. AI:n anropar MCP-verktyget `at`.
2. Innan fönstret öppnas lägger AI:n till vad den vet (kontext, frågor, förslag på mall).
3. Promptmeister öppnar sitt fönster och håller anropet öppet. AI:n gör ingenting och förbrukar inga tokens.
4. Du redigerar; prompten skrivs om live. Du trycker Skicka (eller auto-skicka löser ut).
5. Den färdiga prompten returneras som verktygsresultat och AI:n sätter igång direkt.

Vissa klienter och bryggor kapar långa verktygsanrop. Därför svarar servern "väntar fortfarande" efter 45 sekunder, och AI:n anropar `at` igen med sessions-id (`PM_CALL_WAIT_S` ändrar intervallet). Väntan är alltså nästan gratis, inte helt: några tokens per 45 sekunder.

## Mallar

| Mall | Används för |
|---|---|
| Bygg i faser | Appar, funktioner, verktyg: plan, sedan numrerade faser med leveranser, "klart när" och stopp |
| Claude XML | Allmänna uppgifter, taggar i Anthropics stil |
| CO-STAR | Skrivande: kontext, mål, stil, ton, målgrupp, svar |
| RISEN | Analys och planering: roll, instruktioner, steg, slutmål, avgränsning |
| RTF | Kort och snabbt: roll, uppgift, format |
| Felsök | Buggar: reproducera, rotorsak, minimal fix, verifiera |
| Research + källor | Frågor som kräver länkar och datum |
| Tänk steg för steg | Resonemang i `<thinking>`, svar i `<answer>` |
| Bara städa | Rätta stavning och städa, behåll strukturen |

"Auto" väljer en utifrån dina ord.

## Inställningar

Mall, detaljnivå, antal faser, stanna mellan faser, fråga först, verifiera själv, kräv källor, prompt-budget, svars-budget, auto-skicka-sekunder, gränssnittsspråk, promptspråk, XML eller Markdown, chatt eller kodagent, ton, egen roll, behåll ursprunglig text, auto-kopiera. Inställningarna sparas i `~/.promptmeister-at/settings.json`.

Valfri **AI-omskrivning** (av som standard) kan använda Ollama eller LM Studio lokalt, eller Anthropic API (`ANTHROPIC_API_KEY`, kostar tokens) för en djupare omskrivning än mallmotorn.

Miljövariabler: `PM_PORT` (4747), `PM_CALL_WAIT_S` (45), `PM_TIMEOUT_MIN` (240), `PM_NO_OPEN=1`, `PM_ANTHROPIC_MODEL`.

## Språk

Svenska och engelska ingår. Se [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md) för att lägga till fler.

## Säkerhet

Fönstret och API:t lyssnar bara på `127.0.0.1` och nekar förfrågningar från andra ursprung. Inget skickas någonstans om du inte slår på den valfria AI-omskrivningen med en molntjänst.

## Begränsningar

- Mallmotorn strukturerar och städar din text men förstår den inte. AI:ns kontext och den valfria AI-omskrivningen bidrar med förståelsen. Din ursprungliga text kan alltid bifogas.
- Token-siffror är uppskattningar (ca 3,6 tecken per token).
- Svars-budgeten är en instruktion till AI:n, inte en hård gräns.
- Testad med simulerade MCP-klienter, headless-webbläsare och en live Claude-session. Inte testad på macOS- eller Linux-skrivbord.
- Ett inledande `@` kan tolkas som filomnämnande av vissa klienter.

## Utveckling

```sh
npm test                      # motor, översättningar och MCP-protokoll
python3 scripts/record-demos.py   # spela in demon på nytt (kräver playwright, ffmpeg)
```

## Licens

En **JARVD**-produkt. Gratis att ladda ner och använda lokalt, ingen kostnad, inget konto, ingen telemetri. MIT-licens, se [LICENSE](LICENSE).
