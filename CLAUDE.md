# House rules for CLAUDE

These are Wendy's standing rules for this font. They came with it from pelmeniboiler.github.io, where it was
built until December 2026, and they apply to every change.

## What it is

CLAUDE (Cute Little Avatars, Unicode, Dichromatic Emoticons): Theia Vogel's Claude sun (src/sun.png, CC0,
credited) wearing Symbola's faces (src/Symbola.ttf, Symbola 9.00 by George Douros, "free for any use"),
a font (build/claudefont.mjs → dist/CLAUDE.*; its licence, LICENSE, kept by hand and copied to
dist/CLAUDE-LICENSE.txt by the build). 🌞 ZWJ a face is the sun with that face, 🌞 ZWJ ☺ her own ^ω^, 🌞 ZWJ ☀ no face
(✻ as the base works too where a program joins it; browsers split ✻ from an emoji face).

## How a face sits on the sun

A face's ring lies on the sun's (no ring inside the disc); the face is laid on the sun as on paper, all it encloses
white, its lines black, so what grows out of it (a halo, plumes, tears, a tongue, an antenna) is white with a black
outline, joined to the face, with a white gap round it except at the ring; the robot's head, not a ring, sits whole
in the disc. What's white and meets the ring (plumes, a tongue, a brim) carries on through it into the face, on top.

Her calls (TWEAKS in build/claudefont.mjs): the angel's halo an open ring, the sun through it; the cowboy's hat as
Theia Vogel drew it: a quarter bigger than Symbola's, on top of the face, hollow, the arms reaching up going into it
out of sight, one reaching out level crossing in front of its brim; rolling-on-the-floor just its face (no shoes, no
hand); the scream's hands and the huffing plumes filled, the plumes white from the nose down.

One colour: the ink is the sun and the face, the paper the disc and the gaps, so it follows the text colour like any
letter. Emoji are monochrome.

## Words

- G-d is never written out, in any language (English G-d, Hebrew אלקים or יי, Spanish D-os, Latin D-o…), in content,
  data or code.
- Credit Theia Vogel for the sun and George Douros for Symbola wherever the font is described.
- Her spelling and design decisions are hers; record them here, don't invent them.

## Workflow

- `npm ci`, `pip install fonttools brotli`, then `CHROMIUM_PATH=/opt/pw-browsers/chromium npm run build` (or leave
  CHROMIUM_PATH out where Playwright's own Chromium is installed). `npm run preview` writes preview.svg, every glyph.
- The build is reproducible: the same sources and the same Chromium make the same bytes.
- dist/ is what the site and everyone else use; docs/ holds the README's pictures, made by the same build. CI
  rebuilds both on `main` and commits them; when the font changed, it also tags and releases a new version (a patch
  bump, or the version in package.json if that is higher). A pull request gets the built font, the pictures and
  preview.svg as a workflow artifact instead. A PR need not commit dist/ or docs/.
- pelmeniboiler.github.io depends on a pinned release of this repo. A release here tells the site, which opens a
  pull request bumping it; nothing reaches the site until that is merged.
