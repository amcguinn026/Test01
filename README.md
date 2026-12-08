# Mudando

Spanish forms for your move, filled in for you.

A website that fills in the official Spanish administrative forms for people moving to Spain. You answer one set of questions in English, and the site downloads the official PDFs already filled in, one by one or all together in a single PDF, ready to print and sign.

**Live site:** https://amcguinn026.github.io/Test01/

## Forms

| Form | What it's for | Status |
| --- | --- | --- |
| EX-15 | NIE number (Número de Identidad de Extranjero) | Ready |
| Hoja padronal (Madrid) | Town hall registration (empadronamiento) | Ready |
| TA.1 | Social Security number (número de la Seguridad Social) | Ready |

## Privacy

Everything runs in the browser. Answers are never sent to a server. The optional “Save answers” button stores them in the browser's local storage only.

## How it works

- `forms/`: the official PDF forms. `ta1.pdf` is unmodified and has fillable fields. `ex15.pdf` and `hoja-padronal-madrid.pdf` have no fillable fields, so answers are written onto the page at fixed positions. Page 1 of the hoja padronal is a cleaned 300 dpi scan.
- `js/forms/`: one file per form, mapping answers to that PDF's fields or positions
- `js/main.js`: the step-by-step questionnaire; collects answers, fills the PDF with [pdf-lib](https://pdf-lib.js.org/) and downloads it
- `js/checks.js`: catches typos, such as a wrong NIE check letter or a postcode from another province
- `tests/`: automated tests, run on GitHub on every push (`.github/workflows/tests.yml`)
- `vendor/pdf-lib.min.js`: pdf-lib 1.17.1 (MIT licence)
- `vendor/fonts/`: Fraunces, DM Sans and DM Mono, self-hosted so no visitor data goes to a font service (SIL Open Font License)
- `css/themes.css`: the site's colours and fonts, in one place
- `assets/`: the Mudando logo (`logo-mark.svg`) and browser and phone icons

## Run it locally

PDFs are loaded with `fetch`, so serve the folder rather than opening the file directly:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Tests

```bash
npm install
npx playwright install chromium
npm test
```

The tests check the typo rules, go through the questionnaire in a real browser and download every form.

## Disclaimer

This is an unofficial helper, not affiliated with the Spanish government. Always check the filled forms before submitting them.

## License

MIT, see [LICENSE](LICENSE).
