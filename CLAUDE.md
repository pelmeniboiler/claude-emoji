## Workflow

- `npm ci`, `pip install fonttools brotli`, then `CHROMIUM_PATH=/opt/pw-browsers/chromium npm run build` (or leave
  CHROMIUM_PATH out where Playwright's own Chromium is installed). `npm run preview` writes preview.svg, every glyph.
- The build is reproducible: the same sources and the same Chromium make the same bytes.
- dist/ is what the site and everyone else use; docs/ holds the README's pictures, made by the same build. CI
  rebuilds both on `main` and commits them; when the font changed, it also tags and releases a new version (a patch
  bump, or the version in package.json if that is higher). A pull request gets the built font, the pictures and
  preview.svg as a workflow artifact instead. A PR need not commit dist/ or docs/.
- pelmeniboiler.github.io takes this repo's latest release whenever it builds (dist/ at the tag, through jsDelivr),
  and rebuilds daily: a release here is on the site within a day. main is prod: don't merge what isn't ready.
