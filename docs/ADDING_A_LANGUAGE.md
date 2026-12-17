# Adding a language

Everything a person can read lives in `locales/<code>.json`. No code changes are needed.

1. Copy `locales/en.json` to `locales/<code>.json` (for example `de.json`).
2. Translate the values. Keep the keys, the `{placeholders}` and the HTML in `ui.banner` as they are.
3. Fill in `meta` (`code`, `name`, `englishName`).
4. Fill in `detect`. It is how Promptmeister recognises your language and the kind of request:
   - `stopwords`: 20-40 very common words, lower case.
   - `chars`: a regex of characters typical for the language (for example `[äöüß]`), or an empty string.
   - `intents`: one regex per request type (`fix`, `build`, `research`, `write`, `analyze`, `plan`). Words that start a request ("build", "fix", "write").
   - `filler` / `constraint`: filler words to drop, and words that mark a limit ("never", "only", "must").
5. Run `npm test`. A test checks that your file has exactly the same keys as English.

The interface language follows the browser language, and can be changed under "More settings".
The prompt language is detected from what you write, or fixed in the same panel.
