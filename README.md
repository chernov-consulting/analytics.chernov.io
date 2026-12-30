# analytics.chernov.io

The landing page of Chernov Analytics, a [Chernov Consulting](https://chernov.io) project. A static page on GitHub Pages: no build step, no cookies, nothing loaded from other sites.

**Status: preview.** The page asks search engines not to list it. This repository and the page are both public, so nothing confidential belongs here.

## Work on it

```bash
uv sync
uv run invoke serve          # http://localhost:8080
uv run invoke check          # lint and tests, also run by CI
uv run invoke data.refresh   # download the Eurostat table again
```

Work on a branch and open a pull request. A merge to `main` runs the checks and publishes the page.

- `site/` -- the page: `index.html`, `style.css`, `app.js`, fonts and data
- `tools/`, `tasks.py` -- the commands
- `tests/` -- checks that the figures in the text match the data, that nothing loads from elsewhere, and that the page stays out of search engines

## Launch

1. Remove the `robots` line from `site/index.html` and the test that requires it.
2. Remove "Preview, not launched yet" from the page.
3. Add a sitemap and a social preview image.

## Sources and licences

Data: Eurostat, [isoc_eb_ai](https://ec.europa.eu/eurostat/databrowser/view/isoc_eb_ai/default/table), reused under the [Eurostat copyright notice](https://ec.europa.eu/eurostat/help/copyright-notice). Fonts: Fraunces and Inter under the SIL Open Font License, see `site/fonts/`. Everything else © Chernov Consulting OÜ.
