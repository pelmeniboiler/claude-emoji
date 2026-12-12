# build/claudefont.py — CLAUDE (Cute Little Avatars, Unicode, Dichromatic Emoticons): the Claude sun Theia Vogel drew
# (src/sun.png, CC0; traced into src/sun.json), wearing any of Symbola's faces.
#
#   CHROMIUM_PATH=/opt/pw-browsers/chromium node build/claudefont.mjs   (runs this twice: `faces`, then `build`)
#   → dist/CLAUDE.otf and .woff2, and CLAUDE.json (its faces, for the emoji viewer); its licence, LICENSE, is kept
#     by hand and copied beside them as dist/CLAUDE-LICENSE.txt
#
# Typed as a ZWJ sequence that reads right without the font too: 🌞 (sun with face), a zero-width joiner, a face.
#   🌞 ZWJ 😭  → the sun wearing Symbola's 😭 (each face Symbola 9 has)
#   🌞 ZWJ ☺   → the sun as she drew it, ^ω^        🌞 ZWJ ☀ → the sun with no face
#   🌞 ZWJ 🔬  → dressed up (build/costumes.mjs: 🔬 👻 💢 🔫 🕎 🕷 🧹)
#   🌞 ZWJ 😭 ZWJ 🐈 → any of them as a cat: ears and a tail (🌞 ZWJ 🐈 alone: her ^ω^ as a cat)
# ✻ works as the base too (✻ ZWJ 😭), but a browser draws ✻ and an emoji face in separate runs, so only the build
# (which shapes with fontkit) and the text-style tails (✻ ZWJ ☺, ☀, ☹) join that way; 🌞 joins everywhere. A
# variation selector after the face (☺️) makes Chrome split it off, so the face goes bare.
# A face is Symbola's glyph set on the sun so that its ring lies on the sun's ring (the edge of the disc): what's
# inside the ring is in the disc, the ring itself is the sun's, and what's outside it (a halo, plumes, a tongue, a
# thermometer, an antenna) lies on the sun, white with a black outline (cut out of the sun with a little gap round
# it). The robot's head isn't a ring: it goes whole in the disc, its antenna out on the sun. build/claudefont.mjs
# draws each so in the browser and traces it. One colour: the ink is the sun and the face, the paper the disc and
# the gaps, so it follows the text colour like any letter.
import json, os, sys
# The same sources make the same bytes: the font's dates are fixed (fontTools reads SOURCE_DATE_EPOCH), so CI can
# check that dist/ is what the sources make.
os.environ.setdefault('SOURCE_DATE_EPOCH', '1767225600')   # 2026-01-01
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString

ROOT = Path(__file__).resolve().parent.parent
SUN = json.loads((ROOT / 'src' / 'sun.json').read_text())
SYM = TTFont(ROOT / 'src' / 'Symbola.ttf')
SYM_GS, SYM_CMAP, SYM_UPM = SYM.getGlyphSet(), SYM.getBestCmap(), SYM['head'].unitsPerEm

UPM, FH, BOTTOM, SIDE = 1000, 940, -170, 30      # the sun's height, its foot below the baseline, room either side
STAR, ZWJ, SUNCP, SMILE, VS16, SUNFACE = 0x273B, 0x200D, 0x2600, 0x263A, 0xFE0F, 0x1F31E
# Faces: the smileys and the cats' (😸 … 🙀), not the hands or people (their heads aren't a ring round a face).
CAT = 0x1F408   # ZWJ 🐈 after any of them: a cat (build/costumes.mjs)
CATFACES = range(0x1F638, 0x1F641)
FACES = [cp for cp in [*range(0x1F600, 0x1F645), 0x2639, *range(0x1F910, 0x1F918),
                       *range(0x1F920, 0x1F926), *range(0x1F927, 0x1F930)] if cp in SYM_CMAP]

def contours(cp):
    rp = DecomposingRecordingPen(SYM_GS); SYM_GS[SYM_CMAP[cp]].draw(rp)
    out, cur = [], []
    for op, args in rp.value:
        cur.append((op, args))
        if op in ('closePath', 'endPath'): out.append(cur); cur = []
    return out

def play(c, pen):
    for op, args in c: getattr(pen, op)(*args)

def measure(c):
    bp, ap = BoundsPen(None), AreaPen(); play(c, bp); play(c, ap); return bp.bounds, ap.value

def geometry(cp):
    """Where a face is, for build/claudefont.mjs to set it on the sun. Most of Symbola's faces are a ring: its inside
    edge is the largest round hole (a halo, horns, plumes or hands joined to the outside of the ring don't change it),
    its outside edge the round outline around that (the narrower way across, so what's joined on doesn't count).
    Where features touch the ring from inside and no round hole is left, Symbola's usual face circle (all its smileys
    share it). A face that isn't round (the robot's head) is its largest outline's box."""
    cs = contours(cp); inf = [measure(c) for c in cs]
    gx0, gy0 = min(f[0][0] for f in inf), min(f[0][1] for f in inf)
    gx1, gy1 = max(f[0][2] for f in inf), max(f[0][3] for f in inf)
    size = max(gx1 - gx0, gy1 - gy0) / 2
    big = max(range(len(cs)), key=lambda i: abs(inf[i][1])); ink = inf[big][1] > 0
    best = None
    for i, ((a, b, c, d), ar) in enumerate(inf):
        if (ar > 0) == ink: continue
        w, h = (c - a) / 2, (d - b) / 2
        if abs(w - h) > 0.1 * max(w, h) or max(w, h) < 0.5 * size: continue
        if not best or w > best[2]: best = ((a + c) / 2, (b + d) / 2, max(w, h), (a, b, c, d))
    if best:
        cx, cy, rin, (a, b, c, d) = best
        around = [min(f[0][2] - f[0][0], f[0][3] - f[0][1]) / 2 for f in inf if (f[1] > 0) == ink and f[0][0] < a and f[0][1] < b and f[0][2] > c and f[0][3] > d]
        rout = min(around) if around else rin * RING
        return {'ring': [cx, cy, rin, max(rin * 1.02, min(rout, rin * 1.3))]}
    cx, cy, r = USUAL
    if gx0 <= cx - r and gx1 >= cx + r and gy0 <= cy - r and gy1 >= cy + r: return {'ring': [cx, cy, r, r * RING]}
    return {'box': list(inf[big][0])}
USUAL, RING = (938.0, 582.0, 756.0), 1.1   # Symbola's usual face circle (inside edge), and its outside edge to inside

def glyph_d(cp):
    sp = SVGPathPen(None); SYM_GS[SYM_CMAP[cp]].draw(sp); return sp.getCommands()

# The sun, from its tracing (pixels, y down) to font units (y up).
s = FH / SUN['h']; WIDTH = round(SUN['w'] * s) + 2 * SIDE
pt = lambda x, y: (SIDE + round(x * s), BOTTOM + FH - round(y * s))
d0, d1 = SUN['disc'][:2], SUN['disc'][2:]
DISC = ((pt(*d0)[0] + pt(*d1)[0]) / 2, (pt(*d0)[1] + pt(*d1)[1]) / 2, (d1[0] - d0[0]) * s / 2)

def draw_loops(pen, loops):
    for loop in loops:   # [[x, y], …]: build/trace.mjs's, its corners already on the font's grid
        pts = [pt(x, y) for x, y in loop]
        pts = [p for i, p in enumerate(pts) if p != pts[i - 1]]
        if len(pts) < 3: continue
        pen.moveTo(pts[0])
        for p in pts[1:]: pen.lineTo(p)
        pen.closePath()

def parts():
    """Symbola's glyphs build/costumes.mjs draws with: each one's outlines (font units, y up) and its box."""
    out = {}
    for cp in PARTS:
        cs = contours(cp); box = [min(measure(c)[0][i] for c in cs) if i < 2 else max(measure(c)[0][i] for c in cs) for i in range(4)]
        ds = []
        for c in cs: sp = SVGPathPen(None); play(c, sp); ds.append(sp.getCommands())
        out[cp] = {'c': ds, 'box': box, 'boxes': [measure(c)[0] for c in cs]}
    return out
PARTS = [0x1F47B, 0x1F4A2]   # build/costumes.mjs's PARTS

TRACED = {}   # cp → loops of the whole glyph, the sun with that face on it, in the sun's own pixels (build/claudefont.mjs)
def draw_face(pen, cp):
    draw_loops(pen, TRACED[str(cp)]['loops'])

def draw_symbola(pen, cp):   # Symbola's own glyph, at this font's size
    k = UPM / SYM_UPM
    SYM_GS[SYM_CMAP[cp]].draw(ReverseContourPen(TransformPen(pen, (k, 0, 0, k, 0, 0))))
sym_width = lambda cp: round(SYM['hmtx'][SYM_CMAP[cp]][0] * UPM / SYM_UPM)

GLYPHS = {}   # name → (width, draw)
GLYPHS['.notdef'] = (500, lambda p: None); GLYPHS['space'] = (300, lambda p: None)
GLYPHS['zwj'] = (0, lambda p: None); GLYPHS['vs16'] = (0, lambda p: None)
for cp in [STAR, SUNFACE, SUNCP, SMILE, *FACES]: GLYPHS[f'u{cp:04X}'] = (sym_width(cp), lambda p, cp=cp: draw_symbola(p, cp))
# The sun alone and with her ^ω^: traced as the faces are (build/claudefont.mjs), so all share one outline.
GLYPHS['claude'] = (WIDTH, lambda p: draw_loops(p, TRACED['claude']['loops']))
GLYPHS['claude.smile'] = (WIDTH, lambda p: draw_loops(p, TRACED['claude.smile']['loops']))
for cp in FACES: GLYPHS[f'claude.u{cp:04X}'] = (WIDTH, lambda p, cp=cp: draw_face(p, cp))
# Costumes, and every glyph as a cat (build/costumes.mjs): traced whole as the faces are.
COSTUMES = []
def add_traced():
    COSTUMES.extend(TRACED.pop('_costumes', []))
    for c in COSTUMES: TRACE_NAMES[f"claude.{c['name']}"] = f"claude.{c['name']}"; GLYPHS[f"claude.{c['name']}"] = (WIDTH, lambda p, k=f"claude.{c['name']}": draw_loops(p, TRACED[k]['loops']))
    for cp in CATFACES:   # Symbola's cats come with the tail (and their own ears): that's the glyph
        if f'{cp}.cat' in TRACED: TRACED[str(cp)] = TRACED.pop(f'{cp}.cat')
    for k in [k for k in TRACED if k.endswith('.cat')]:
        n = k if not k[0].isdigit() else f'claude.u{int(k[:-4]):04X}.cat'; TRACE_NAMES[n] = k
        GLYPHS[n] = (WIDTH, lambda p, k=k: draw_loops(p, TRACED[k]['loops']))

def sheet(names, cols):
    """The glyphs, black on white, cols to a row, as one SVG: the README's pictures and `npm run preview`."""
    cw = 1100; rows = (len(names) + cols - 1) // cols
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cols * cw} {rows * cw}">',
           f'<rect width="{cols * cw}" height="{rows * cw}" fill="#fff"/>']
    names = [n for n in names if n not in TRACE_NAMES or TRACE_NAMES[n] in TRACED]   # (a trial with ONLY: just those)
    rows = (len(names) + cols - 1) // cols
    out[0] = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cols * cw} {rows * cw}">'
    out[1] = f'<rect width="{cols * cw}" height="{rows * cw}" fill="#fff"/>'
    for i, n in enumerate(names):
        sp = SVGPathPen(None); GLYPHS[n][1](TransformPen(sp, (1, 0, 0, -1, (i % cols) * cw + 30, (i // cols) * cw + 900)))
        out.append(f'<path d="{sp.getCommands()}"/>')
    return ''.join(out) + '</svg>\n'
TRACE_NAMES = {f'claude.u{cp:04X}': str(cp) for cp in FACES}
ALL = lambda: ['claude', 'claude.smile', *[f'claude.u{cp:04X}' for cp in FACES], *[f"claude.{c['name']}" for c in COSTUMES]]
CATS = lambda: [f'{n}.cat' for n in ALL() if f'{n}.cat' in GLYPHS]
# The README's first picture: no face, her ^ω^, then 😂 😍 🤓 🤠 😭 🤔.
HERO = ['claude', 'claude.smile', *[f'claude.u{cp:04X}' for cp in (0x1F602, 0x1F60D, 0x1F913, 0x1F920, 0x1F62D, 0x1F914) if cp in FACES]]

def preview():
    show = os.environ.get('SHOW'); names = [n for n in ALL() + CATS() if not show or n in show.split(',')]
    print(sheet(names, int(os.environ.get('COLS', 12))), end='')

MODE = sys.argv[1] if len(sys.argv) > 1 else ''
if MODE == 'faces':   # for build/claudefont.mjs: each face's outline (font units, y up) and its circle
    print(json.dumps({cp: {'d': glyph_d(cp), **geometry(cp)} for cp in FACES})); sys.exit()
if MODE == 'parts':
    print(json.dumps(parts())); sys.exit()
if MODE not in ('build', 'preview'): sys.exit(__name__ == '__main__' and 'usage: node build/claudefont.mjs')
TRACED.update(json.loads(Path(sys.argv[2]).read_text()))
add_traced()
if MODE == 'preview':
    preview(); sys.exit()

OWN = [cp for c in COSTUMES for cp in [c['cp'], *c['also']] if f"u{cp:04X}" in TRACED]   # emoji Symbola hasn't, drawn by build/costumes.mjs
TAILCPS = [CAT, *[cp for c in COSTUMES for cp in [c['cp'], *c['also']] if cp in SYM_CMAP or cp in OWN]]
for cp in OWN: GLYPHS[f'u{cp:04X}'] = (WIDTH, lambda p, cp=cp: draw_loops(p, TRACED[f'u{cp:04X}']['loops']))
for cp in [cp for cp in TAILCPS if f'u{cp:04X}' not in GLYPHS]: GLYPHS[f'u{cp:04X}'] = (sym_width(cp), lambda p, cp=cp: draw_symbola(p, cp))
order = list(GLYPHS); charstrings = {}; metrics = {}
for name in order[len(charstrings):]:
    w, draw = GLYPHS[name]
    if name in charstrings: continue
    pen = T2CharStringPen(w, None); draw(pen); charstrings[name] = pen.getCharString(); metrics[name] = (w, 0)
cmap = {0x20: 'space', ZWJ: 'zwj', VS16: 'vs16', **{cp: f'u{cp:04X}' for cp in [STAR, SUNFACE, SUNCP, SMILE, *FACES, *TAILCPS]}}
# Every base (✻, ✻ with VS16, 🌞), then a joiner, then ☀ (no face), ☺ (hers) or a face, each with or without VS16.
BASES = [[f'u{STAR:04X}'], [f'u{STAR:04X}', 'vs16'], [f'u{SUNFACE:04X}'], [f'u{SUNFACE:04X}', 'vs16']]
# A costume's emoji takes a face's place (🔬, 👻 …); then ZWJ 🐈 makes any of them a cat, and 🐈 alone is her ^ω^'s.
TAILS = [(SUNCP, 'claude'), (SMILE, 'claude.smile'), *[(cp, f'claude.u{cp:04X}') for cp in FACES],
         *[(cp, f"claude.{c['name']}") for c in COSTUMES for cp in [c['cp'], *c['also']] if cp in SYM_CMAP or cp in OWN]]
rules = []
V = ['vs16 ', '']
for base in BASES:
    b = ' '.join(base)
    for cp, g in TAILS:
        cat = f'{g}.cat' if f'{g}.cat' in GLYPHS else g if cp in CATFACES else None
        if cat: rules += [f"    sub {b} zwj u{cp:04X} {v}zwj u{CAT:04X} {w}by {cat};" for v in V for w in V]
        rules += [f"    sub {b} zwj u{cp:04X} {v}by {g};" for v in V]
    rules += [f"    sub {b} zwj u{CAT:04X} {w}by claude.smile.cat;" for w in V]
fea = 'languagesystem DFLT dflt;\nlanguagesystem latn dflt;\nfeature ccmp {\n' + '\n'.join(rules) + '\n} ccmp;\n'

fb = FontBuilder(UPM, isTTF=False)
fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
fb.setupCFF('CLAUDE-Regular', {'FullName': 'CLAUDE'}, charstrings, {})
fb.setupHorizontalMetrics(metrics); fb.setupHorizontalHeader(ascent=900, descent=-250)
fb.setupNameTable({
    'familyName': 'CLAUDE', 'styleName': 'Regular', 'uniqueFontIdentifier': 'CLAUDE-Regular-1.0', 'fullName': 'CLAUDE',
    'psName': 'CLAUDE-Regular', 'version': 'Version 1.000',
    'copyright': 'Copyright 2026 Wendy (pelmeniboiler.github.io). Made by Claude, with Wendy. The sun drawn by Theia Vogel; the faces from Symbola, by George Douros.',
    'description': 'Cute Little Avatars, Unicode, Dichromatic Emoticons: the Claude sun wearing any face. Type 🌞, a zero-width joiner, then a face emoji.',
    'licenseDescription': 'CC0 1.0. Credits in CLAUDE-LICENSE.txt.', 'licenseInfoURL': 'https://creativecommons.org/publicdomain/zero/1.0/',
})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=900, usWinDescent=250, achVendID='PLMN', fsType=0)
fb.setupPost()
addOpenTypeFeaturesFromString(fb.font, fea)
out = ROOT / 'dist' / 'CLAUDE.otf'
fb.font.save(out)
w = TTFont(out); w.flavor = 'woff2'; w.save(out.with_suffix('.woff2'))
# The faces it has, its costumes (each one's emoji) and the cat's emoji, for the emoji viewer.
out.with_suffix('.json').write_text(json.dumps({'faces': FACES, 'costumes': {c['name']: [c['cp'], *[cp for cp in c['also'] if cp in SYM_CMAP or cp in OWN]] for c in COSTUMES}, 'cat': CAT}) + '\n')
# The README's pictures, as SVG for build/claudefont.mjs to turn into PNG (docs/hero.png, docs/faces.png).
(ROOT / 'docs').mkdir(exist_ok=True)
Path(sys.argv[2]).with_name('claude-hero.svg').write_text(sheet(HERO, len(HERO)))
Path(sys.argv[2]).with_name('claude-faces.svg').write_text(sheet(ALL(), 12))
# Its licence goes with it.
(ROOT / 'dist' / 'CLAUDE-LICENSE.txt').write_text((ROOT / 'LICENSE').read_text())
print(f"{len(FACES)} faces, {len(COSTUMES)} costumes, each as a cat too → {out.name} ({out.stat().st_size // 1024} KB), CLAUDE.woff2 ({out.with_suffix('.woff2').stat().st_size // 1024} KB)")
