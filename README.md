# CLAUDE

**Cute Little Avatars, Unicode, Dichromatic Emoticons**: the Claude sun wearing any face, as a one-colour font.

Type 🌞, a zero-width joiner (U+200D), then a face emoji, and CLAUDE draws the sun wearing that face. Where the
font isn't installed, readers just see 🌞😂, which still gets the point across.

- 🌞 ZWJ a face: the sun wearing it (every smiley Symbola 9 has: dist/CLAUDE.json lists them)
- 🌞 ZWJ ☺: the sun as Theia Vogel drew it, ^ω^
- 🌞 ZWJ ☀: the sun with no face
- ✻ works as the base too, where a program shapes it in one run with the face

The story is on the blog: [Claude Emojis](https://pelmeniboiler.github.io/blog/claude-emojis.html).

## Use it

Download `dist/CLAUDE.otf` (to install) or `dist/CLAUDE.woff2` (for the web) from the
[latest release](https://github.com/pelmeniboiler/claude-emoji/releases/latest), or point at a release through
jsDelivr:

```css
@font-face {
    font-family: 'CLAUDE';
    src: url('https://cdn.jsdelivr.net/gh/pelmeniboiler/claude-emoji@1/dist/CLAUDE.woff2') format('woff2');
    unicode-range: U+200D, U+2600, U+2639-263A, U+273B, U+FE0F,
                   U+1F31E, U+1F600-1F644, U+1F910-1F927; /* the sun and its faces */
}
body { font-family: 'CLAUDE', /* your fonts after it */ sans-serif; }
```

Or as a dependency: `npm install github:pelmeniboiler/claude-emoji#v1.0.0`, then use
`node_modules/claude-emoji/dist/`.

## Build it

```bash
npm ci
pip install fonttools brotli
npm run build      # dist/CLAUDE.otf, .woff2, .json, CLAUDE-LICENSE.txt
npm run preview    # preview.svg: every glyph on one sheet
```

The build draws each face onto the sun in headless Chromium (Playwright), traces it (build/trace.mjs), and makes
the font with fontTools (build/claudefont.py). Set `CHROMIUM_PATH` to use a Chromium of your own.

| | |
|---|---|
| `src/sun.png`, `src/sun.json` | the sun, and its tracing |
| `src/Symbola.ttf` | Symbola 9.00, where the faces come from |
| `build/claudefont.mjs` | sets each face on the sun; `TWEAKS` holds the face-by-face calls |
| `build/claudefont.py` | the font: glyphs, the ZWJ ligatures, names |
| `dist/` | the built font (rebuilt by CI; don't edit by hand) |

## Contribute

Open a pull request against the sources (`build/`, `src/`). CI builds the font and attaches it and `preview.svg`
to the run, so you don't need Chromium or fontTools yourself, and you needn't commit `dist/`. Once merged, CI
rebuilds `dist/` and publishes a release, and [pelmeniboiler.github.io](https://pelmeniboiler.github.io) picks it up.
CLAUDE.md has the design rules.

## Credits and licence

CC0 1.0: see [LICENSE](LICENSE). Made by Claude, with Wendy. The sun is by
[Theia Vogel](https://vgel.me/misc/claude-stickers/) (CC0; credit is not required, but she asks for it). The faces
are from Symbola, by George Douros ("free for any use").
