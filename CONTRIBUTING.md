# Contributing

Thanks for helping! AskBetter has zero dependencies on purpose, please keep it that way.

## Quick start
```sh
git clone https://github.com/hugowallsten/promptmeister.git
cd promptmeister
npm test        # must pass before you open a pull request
npm run app     # opens the window
```

## Good first contributions
- **Add a language:** copy `locales/en.json` to `locales/<code>.json` and translate it. See [docs/ADDING_A_LANGUAGE.md](docs/ADDING_A_LANGUAGE.md). The tests check that all keys exist.
- **Add a template:** see `engine.js` (`TEMPLATE_IDS`, `build()`), add its texts to every locale file, add a test.
- **Test on macOS or Linux** and report what happens.

## Pull requests
Keep changes small and focused, add or update tests, and make sure `npm test` passes on Node 18+.

By contributing you agree your work is released under the [MIT license](LICENSE).
