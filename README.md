# CLAUDE

**Cute Little Avatars, Unicode, Dichromatic Emoticons**: the Claude sun wearing any face, in one color.
[Read more here.](https://pelmeniboiler.github.io/blog/claude-emojis.html)

![The Claude sun with no face, with its own ^ω^, and wearing 😂 😍 🤓 🤠 😭 🤔](docs/hero.png)

Type 🌞, a zero-width joiner, and an emoji.
Without the font, readers see 🌞😂, which still gets the point across.

It dresses up too: 🌞 ZWJ 🔬 or 🧪 (science), 👻 (a ghost), 💢 (grumpy), 📦 or 🎁 (out of a present), 🔫 (a water pistol),
🕎 (a chacham), 🕷 or 🕸 (a spider) and 🧹 (a maid). Add a joiner and 🐈 to any of them for a cat: 🌞 ZWJ 😭 ZWJ 🐈. 🌞 ZWJ 🐈 alone
is the ^ω^ cat.

![Every face](docs/faces.png)

## Use it

Download CLAUDE.otf or CLAUDE.woff2 from the [latest release](https://github.com/pelmeniboiler/claude-emoji/releases/latest),
or on the web:

```css
@font-face {
    font-family: 'CLAUDE';
    src: url('https://cdn.jsdelivr.net/gh/pelmeniboiler/claude-emoji@1/dist/CLAUDE.woff2') format('woff2');
    unicode-range: U+200D, U+2600, U+2639-263A, U+273B, U+FE0F, U+1F31E, U+1F381, U+1F408, U+1F47B,
                   U+1F4A2, U+1F4E6, U+1F52B-1F52C, U+1F54E, U+1F577-1F578, U+1F600-1F644, U+1F910-1F927, U+1F9EA, U+1F9F9;
}
body { font-family: 'CLAUDE', sans-serif; }
```

## Change it

Open a pull request against `build/` or `src/`. CI builds the font and attaches it to the run, so you need nothing
installed; once merged, it publishes a release. To build it yourself:

```bash
npm ci && pip install fonttools brotli && npm run build
```

`build/claudefont.mjs` sets each face on the sun in Chromium and traces it; its `TWEAKS` are the face-by-face fixes.
`build/costumes.mjs` draws the costumes and the cat.
`build/claudefont.py` makes the font with [fontTools](https://github.com/fonttools/fonttools), a Python library for
building fonts. CLAUDE.md has the design rules.

## Credits

CC0 ([LICENSE](LICENSE)). Made by Claude, with Wendy. The sun is by [Theia Vogel](https://vgel.me/misc/claude-stickers/)
(CC0); the faces, the cats' ears, 👻's face and 💢 are from Symbola, by George Douros.
