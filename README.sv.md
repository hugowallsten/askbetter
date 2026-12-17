<p align="center"><img src="assets/logo-192.png" width="96" alt="AskBetter @ logotyp"></p>

<h1 align="center">AskBetter</h1>

<p align="center"><b>Skriv slarvigt. Din AI förstår rätt.</b><br>
En gratis app som gör ditt röriga meddelande tydligt, innan det når ChatGPT, Claude, Gemini eller annan AI.</p>

<p align="center">
<img alt="Licens: MIT" src="https://img.shields.io/badge/license-MIT-blue">
<img alt="Node 18+" src="https://img.shields.io/badge/node-%E2%89%A518-green">
<img alt="Inga beroenden" src="https://img.shields.io/badge/dependencies-0-brightgreen">
<img alt="MCP-server" src="https://img.shields.io/badge/MCP-server-8A2BE2">
<img alt="Körs lokalt" src="https://img.shields.io/badge/runs-100%25%20local-lightgrey">
</p>

<p align="center"><a href="README.md">English</a> · <b>Svenska</b></p>

<p align="center"><img src="docs/demos/01-sloppy-to-build-plan.gif" width="760" alt="AskBetter gör en slarvig mening till en fasad byggprompt"></p>

## Vad gör den?

Du skriver ett slarvigt meddelande till din AI, till exempel *"fixa login bugg kraschar"*. AI-svar blir mycket bättre när meddelandet är tydligt. Ingen orkar skriva så varje gång.

**AskBetter fixar det åt dig.** Sätt ett `@` framför din slarviga text:

1. Ett litet fönster öppnas med en tydlig, ordnad version.
2. Ändra den om du vill, eller låt den vara.
3. Den skickas till din AI, som sätter igång.

Medan du redigerar **väntar din AI och förbrukar ingenting**. Det är gratis, kräver inget konto och allt stannar på din dator.

<sub>Sökord: promptengineering, promptförbättring, MCP-server, tokenräknare, ChatGPT, Claude, Gemini, Llama, Cursor, Ollama, CO-STAR.</sub>

## Kom igång i 3 steg

**Steg 1. Hämta filerna.** Klicka på den gröna knappen **Code** på den här sidan, sedan **Download ZIP**, och packa upp var du vill. (Eller kör `git clone https://github.com/hugowallsten/promptmeister.git`.)

**Steg 2. Installera Node.js** (ett gratis hjälpprogram) från [nodejs.org](https://nodejs.org): klicka på den stora **LTS**-knappen och kör installationen. Version 18 eller nyare. Inget annat behöver installeras.

**Steg 3. Kör installationen.**
- **Windows:** dubbelklicka på **`AskBetter.bat`**.
- **Mac / Linux:** öppna en terminal i mappen och kör `node setup.js`.

**Starta sedan om Claude.** Klart. Skriv detta i en chatt för att prova:

```
@ skriv en landningssida för mitt kafé
```

> `AskBetter.bat` lägger till `@` i Claude Desktop och Claude Code (vilken du än har), öppnar appen och lägger på Windows även en **AskBetter**-genväg med logotypen på skrivbordet och i Startmenyn.

### Enklast: använd Koppla-fliken

Öppna AskBetter, klicka på **Koppla**, välj din app (Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI, LM Studio, ...), tryck **Kopiera prompten** och klistra in den i den AI:n. Prompten innehåller redan rätt mapp och inställningar för din dator. Koppla-fliken visar en grön **Kopplad** när din AI har nått AskBetter. Ingen MCP-app? Välj **Chatbot utan verktyg** för en färdig instruktion som får vilken chattbot som helst att bete sig som AskBetter.

### Eller låt din AI installera åt dig

Kopiera detta och klistra in i **Claude Code**, Cursor eller en annan AI-agent som kan köra kommandon på din dator:

```text
Installera "@ AskBetter" åt mig från https://github.com/hugowallsten/promptmeister

1. Kolla att Node.js 18 eller nyare finns (kör `node --version`). Om inte, berätta hur jag installerar det.
2. Klona repot: git clone https://github.com/hugowallsten/promptmeister.git
3. Kör i mappen: node setup.js
   (Det registrerar MCP-servern "at" i Claude Desktop och Claude Code.)
4. Kör `npm test` och säg om allt går igenom.
5. Säg åt mig att starta om Claude och prova:  @ skriv en landningssida för mitt kafé
Ändra inga andra inställningar på min dator. Berätta vad du gjorde.
```

### Andra sätt att koppla

<details><summary><b>Claude Desktop, ett klick (.mcpb-tillägg)</b></summary>

Kör `npm run pack` i mappen för att bygga `AskBetter.mcpb`, öppna sedan filen (eller dra in den i Claude Desktop, Inställningar, Tillägg).
</details>

<details><summary><b>Claude Code (ett kommando)</b></summary>

```sh
claude mcp add --scope user at -- node /hela/sökvägen/till/promptmeister/server.js --mcp
```
</details>

<details><summary><b>Claude Desktop, för hand</b></summary>

Lägg detta i `claude_desktop_config.json` och starta om Claude:

```json
{ "mcpServers": { "at": { "command": "node", "args": ["/hela/sökvägen/till/promptmeister/server.js", "--mcp"] } } }
```
</details>

<details><summary><b>Använd den utan någon ansluten AI</b></summary>

`npm run app` öppnar fönstret. Klistra in texten, välj mall, tryck Kopiera och klistra in i valfri AI.
</details>

Om din app inte reagerar på ett inledande `@`, skriv "kör @ på: ..." i stället.

## Det här får du

- **Beprövade mallar:** fasade byggplaner, XML i Anthropics stil, CO-STAR, RISEN, RTF, felsökning, research med källor, steg-för-steg-tänkande.
- **Din AI hjälper till:** den fyller i vad den redan vet om ditt projekt och ställer frågorna den behöver få svar på.
- **Tokenkalkylator och budget:** uppskattning per modell, mätare för kontextfönstret, kostnad och tak för prompt och svar; AskBetter kapar det minst viktiga först och berättar vad som togs bort.
- **Uppföljningslinjer:** den minns vad AI:n gjorde i varje chatt, så korta uppföljningar bygger vidare på det.
- **Månadsbudget-planerare:** ange din budget en gång; den följer förbrukningen och anpassar dina prompter så månaden räcker.
- **Du styr:** redigera allt live, välj språk, auto-skicka efter en kort nedräkning.
- **Privat och gratis:** ingen molntjänst, inget konto, ingen telemetri, inga beroenden.
- **Vilket språk som helst:** svenska och engelska ingår, lägg till fler med en JSON-fil.

## Funkar med vilken AI som helst

AskBetter är en vanlig **MCP-server**, så den är inte bunden till Claude. Alla appar som stöder MCP-verktyg kan använda den, oavsett modell: **Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek** med flera. Samma fönster, mallar och tokenbudget fungerar överallt.

- `node setup.js` lägger till den i alla stödda appar den hittar: Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Gemini CLI, LM Studio och Codex CLI.
- Appar som tar en länk kan använda `http://127.0.0.1:4747/mcp` (Streamable HTTP) medan AskBetter körs.
- Använder du inte MCP? Kopiera den färdiga prompten till valfri chattbot.
- Valfri djupare omskrivning med vilken modell som helst: Ollama, LM Studio, Anthropic eller **valfritt OpenAI-kompatibelt API** (OpenAI, OpenRouter, Groq, Mistral, DeepSeek, Gemini, vLLM ...).

Steg för steg per app: **[docs/CONNECT.md](docs/CONNECT.md)** (på engelska). Testat med Claude; de andra apparna använder samma standard men är inte alla testade än.

## Se vad ditt meddelande kostar

Längst ner visas live hur stor din prompt är **för den modell du väljer** (Claude, GPT, Gemini, Llama, Mistral, Qwen, DeepSeek, Grok eller en liten lokal modell):

- tokens med ett spann från–till, inte ett låtsas-exakt tal
- hur stor del av modellens **kontextfönster** prompten och din svarsbudget tar
- **kostnad**, om du anger ditt eget pris per 1M tokens (priser ändras, så inga är inbyggda)
- de **största delarna** av prompten, så du ser vad som kan kapas
- **Prompt ≤**-budgeten använder samma uppskattning för vald modell
- **Räkna exakt** frågar Anthropics räkne-endpoint om ett riktigt tal (kräver `ANTHROPIC_API_KEY`; gratis att anropa, bara Claude)

Det är en uppskattning (oftast inom 10–15 %), eftersom riktiga tokenizers kräver stora ordlistfiler och AskBetter inte har några beroenden. Se det som en bra vägledning och lämna marginal när du ligger nära en gräns.

## Den minns ditt projekt

Ett **projekt** är en tråd av arbete, till exempel "Server-shop". Varje meddelande du skickar sparas i ett projekt med en **tagg** och den **chatt** det hör till, så du kan ha flera projekt igång i olika chattar.

- Välj **Nytt projekt**, ett befintligt projekt eller "Minns inte" ovanför din text.
- När AI:n är klar anropar den `at_report` med en sammanfattning på 2–5 rader, så AskBetter vet vad som är gjort och vad som återstår. (Kör du fristående? Klistra in AI:ns svar i linjen så sammanfattar AskBetter det.)
- Din nästa korta uppföljning ("lägg till stripe-betalning") skrivs om **med den sammanfattningen med**: AI:n bygger vidare på det som finns i stället för att börja om. En uppföljning får ingen ny "Fas 0", och en automatisk mall gör den aldrig till ett nytt projekt.
- Samma chatt? AI:n skickar chattnamnet och AskBetter **föreslår rätt linje automatiskt**.
- Sammanfattningen av tidigare steg kortas först när du sätter en tokenbudget.
- Exportera en linje som Markdown (`Exportera (.md)`) för att spara din promphistorik i ditt repo. Datan ligger i `~/.askbetter/threads.json`.

AI:n behöver bara göra två små saker, och båda står i verktygssvaret: anropa `at_report` när den är klar, och skicka med linjens id vid nästa `@`.

## Få budgeten att räcka hela månaden

Ange din **månadsbudget** (i pengar, med dina egna priser, eller i tokens), när den **nollställs** och hur många **prompter per dag** du räknar med. Då följer AskBetter förbrukningen automatiskt och visar:

- hur mycket du förbrukat och hur stor del av perioden som gått (ligger du före eller efter?)
- din **rättvisa andel per dag** och vad som är kvar idag
- en prognos: "i den här takten förbrukar du X"
- en status: på rätt spår, nära gränsen, för snabbt eller slut
- **budgetar per prompt** (prompt ≤ N tokens, svar ≤ M tokens) som gör att budgeten räcker hela månaden

Kryssa i **Anpassa automatiskt** så följer prompt- och svarsbudgeten din plan av sig själv, inklusive den automatiska trimningen. Förbrukning räknas när du trycker Skicka eller Kopiera, med svaret uppskattat (din svarsbudget, eller en multipel av prompten). Den ser inte förbrukning utanför AskBetter (andra chattar, abonnemangens meddelandegränser), så lägg till den manuellt eller under "Redan förbrukat". Planerna gäller token-/pengabudgetar (API-liknande användning), inte abonnemang med meddelandegränser.

## Se den i action

Tretton korta demos, inspelade från den riktiga appen. (Varje demo finns även som MP4 i `docs/demos/`.)

### 1. Slarvig svenska in, fasad byggplan ut
![Demo 1](docs/demos/01-sloppy-to-build-plan.gif)
Skriv som det kommer. AskBetter känner igen en byggförfrågan och gör en plan med stoppunkter. [MP4](docs/demos/01-sloppy-to-build-plan.mp4)

### 2. Inte kod? Den byter mall
![Demo 2](docs/demos/02-email-costar-templates.gif)
Ett mejl får en skrivmall (CO-STAR). Ett klick byter till RTF, XML-taggar eller "bara städa". [MP4](docs/demos/02-email-costar-templates.mp4)

### 3. Rörig buggrapport, felsökningsflöde
![Demo 3](docs/demos/03-bug-report-debug-template.gif)
Reproducera, hitta rotorsaken, gör minsta fix, verifiera. Dina begränsningar ("rör inte db-koden") bevaras. [MP4](docs/demos/03-bug-report-debug-template.mp4)

### 4. Research med källor
![Demo 4](docs/demos/04-research-with-sources.gif)
Flera sökningar, primärkällor, länkar och datum. Byt till Markdown-rubriker om du föredrar det. [MP4](docs/demos/04-research-with-sources.mp4)

### 5. Token-budget
![Demo 5](docs/demos/05-token-budget.gif)
Sätt en maxlängd för prompten. AskBetter kapar det minst viktiga först och berättar vad den tog bort. [MP4](docs/demos/05-token-budget.mp4)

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


### 11. Den minns ditt projekt
![Demo 11](docs/demos/11-follow-up-lines.gif)
Namnge och tagga en linje, klistra in (eller låt AI:n rapportera) vad den gjorde, så bär en kort uppföljning med sig resultatet. [MP4](docs/demos/11-follow-up-lines.mp4)

### 12. Budget som räcker hela månaden
![Demo 12](docs/demos/12-monthly-budget-plan.gif)
Ange din månadsbudget en gång. Den följer förbrukningen, visar takt och dagsandel och anpassar prompt- och svarsbudget automatiskt. [MP4](docs/demos/12-monthly-budget-plan.mp4)

### 13. Koppla vilken AI som helst
![Demo 13](docs/demos/13-connect-any-ai.gif)
Välj din app, kopiera den färdiga prompten och klistra in den i den AI:n. [MP4](docs/demos/13-connect-any-ai.mp4)

- 📘 **Steg-för-steg-guide:** [docs/HOW_TO.md](docs/HOW_TO.md) (finns också i appen, under fliken **Guide**)
- 🌍 **Språk:** Engelska som standard. Byt språk uppe i appens topprad.

## Vanliga frågor

**Är det verkligen gratis?** Ja. MIT-licens, inget konto, ingen betalversion.

**Skickas min text någonstans?** Nej. Allt körs på `127.0.0.1`. Enda undantaget är den valfria inställningen "AI-omskrivning", som är avstängd från början.

**Kostar det tokens?** Omskrivningen görs av appen, inte din AI, så den är gratis. Medan du redigerar väntar din AI (några få tokens per 45 sekunder).

**Vilka AI:er funkar?** Alla appar som stöder MCP-verktyg, med vilken modell som helst bakom (Claude, GPT, Gemini, Llama med flera), se [docs/CONNECT.md](docs/CONNECT.md). Utan MCP kan du kopiera resultatet till vilken chattbot som helst.

**Det står "node is not recognized".** Installera Node.js från nodejs.org och stäng och öppna terminalen igen.

**Inget händer när jag skriver `@`.** Starta om Claude efter installationen och kontrollera att verktyget `at` är påslaget.

**Hur tar jag bort den?** Radera mappen och ta bort `at` ur `claude_desktop_config.json`, eller kör `claude mcp remove at`.

## Så fungerar det (kort)

1. Du skriver `@ <slarvig text>`. AI:n anropar MCP-verktyget `at`.
2. Innan fönstret öppnas lägger AI:n till vad den vet (kontext, frågor, förslag på mall).
3. AskBetter öppnar sitt fönster och håller anropet öppet. AI:n gör ingenting och förbrukar inga tokens.
4. Du redigerar; prompten skrivs om live. Du trycker Skicka (eller auto-skicka löser ut).
5. Den färdiga prompten returneras som verktygsresultat och AI:n sätter igång direkt.

Vissa klienter och bryggor kapar långa verktygsanrop. Därför svarar servern "väntar fortfarande" efter 45 sekunder, och AI:n anropar `at` igen med sessions-id (`PM_CALL_WAIT_S` ändrar intervallet). Väntan är alltså nästan gratis, inte helt: några tokens per 45 sekunder.

## Färdiga stilar

| Mall | Används för |
|---|---|
| Bygg i faser | Appar, funktioner, verktyg: plan, sedan numrerade faser med leveranser, "klart när" och stopp |
| XML-taggar | Allmänna uppgifter, taggar i Anthropics stil |
| CO-STAR | Skrivande: kontext, mål, stil, ton, målgrupp, svar |
| RISEN | Analys och planering: roll, instruktioner, steg, slutmål, avgränsning |
| RTF | Kort och snabbt: roll, uppgift, format |
| Felsök | Buggar: reproducera, rotorsak, minimal fix, verifiera |
| Research + källor | Frågor som kräver länkar och datum |
| Tänk steg för steg | Resonemang i `<thinking>`, svar i `<answer>` |
| Bara städa | Rätta stavning och städa, behåll strukturen |

"Auto" väljer en utifrån dina ord.

## Inställningar

Mall, detaljnivå, antal faser, stanna mellan faser, fråga först, verifiera själv, kräv källor, prompt-budget, svars-budget, auto-skicka-sekunder, gränssnittsspråk, promptspråk, XML eller Markdown, chatt eller kodagent, ton, egen roll, behåll ursprunglig text, auto-kopiera. Inställningarna sparas i `~/.askbetter/settings.json`.

Valfri **AI-omskrivning** (av som standard) kan använda Ollama eller LM Studio lokalt, eller Anthropic API (`ANTHROPIC_API_KEY`, kostar tokens) för en djupare omskrivning än mallmotorn.

Miljövariabler: `PM_PORT` (4747), `PM_CALL_WAIT_S` (45), `PM_TIMEOUT_MIN` (240), `PM_NO_OPEN=1`, `PM_ANTHROPIC_MODEL`.

## Språk

Svenska och engelska ingår. Se [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md) för att lägga till fler.

## Integritet

Fönstret och API:t lyssnar bara på `127.0.0.1` och nekar förfrågningar från andra ursprung. Inget skickas någonstans om du inte slår på den valfria AI-omskrivningen med en molntjänst.

## Bra att veta

- Mallmotorn strukturerar och städar din text men förstår den inte. AI:ns kontext och den valfria AI-omskrivningen bidrar med förståelsen. Din ursprungliga text kan alltid bifogas.
- Token-siffror är uppskattningar per modell (oftast inom 10–15 %), inte exakta; "Räkna exakt" funkar bara för Claude.
- Svars-budgeten är en instruktion till AI:n, inte en hård gräns.
- Testad med simulerade MCP-klienter, headless-webbläsare och en live Claude-session. Inte testad på macOS- eller Linux-skrivbord.
- Ett inledande `@` kan tolkas som filomnämnande av vissa klienter.

## För utvecklare

```sh
npm test                      # motor, översättningar och MCP-protokoll
python3 scripts/record-demos.py   # spela in demon på nytt (kräver playwright, ffmpeg)
```

## Bidra

Idéer och rättningar är välkomna, se [CONTRIBUTING.md](CONTRIBUTING.md). Säkerhetsrapporter: [SECURITY.md](SECURITY.md).

## Licens

En **JARVD**-produkt, ägd av Ivrell Wallsten AB och Ravalation AB. Gratis att ladda ner och använda lokalt, ingen kostnad, inget konto, ingen telemetri. MIT-licens, se [LICENSE](LICENSE).
