# Moving to Spain: form filler

A website that fills in the official Spanish administrative forms for people moving to Spain. You answer the questions once, and the site downloads the official PDF already filled in, ready to print and sign.

**Live site:** https://amcguinn026.github.io/Test01/

## Forms

| Form | What it's for | Status |
| --- | --- | --- |
| TA.1 | Social Security number (número de la Seguridad Social) | Ready |
| EX-15 | NIE number (Número de Identidad de Extranjero) | Coming soon |
| Hoja padronal (Madrid) | Town hall registration (empadronamiento) | Coming soon |

## Privacy

Everything runs in the browser. Answers are never sent to a server. The optional “Save answers” button stores them in the browser's local storage only.

## How it works

- `forms/`: the official, unmodified PDF forms
- `js/forms/`: one file per form, mapping answers to that PDF's fields
- `js/main.js`: collects answers, fills the PDF with [pdf-lib](https://pdf-lib.js.org/) and downloads it
- `vendor/pdf-lib.min.js`: pdf-lib 1.17.1 (MIT licence)

## Run it locally

PDFs are loaded with `fetch`, so serve the folder rather than opening the file directly:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Disclaimer

This is an unofficial helper, not affiliated with the Spanish government. Always check the filled forms before submitting them.

## License

MIT, see [LICENSE](LICENSE).
