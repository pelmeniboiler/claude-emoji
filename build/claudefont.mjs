// build/claudefont.mjs — CLAUDE (Cute Little Avatars, Unicode, Dichromatic Emoticons), the Claude sun wearing any of
// Symbola's faces. See build/claudefont.py, which this runs twice.
//
//   CHROMIUM_PATH=/opt/pw-browsers/chromium node build/claudefont.mjs [preview]
//
// Each face is set on the sun in the browser, in the sun's own pixels (src/sun.json, 720 high):
//   its ring on the sun's ring (the inside edge of the face's ring on the edge of the disc), so what's inside the
//   ring is in the disc and the ring itself is lost in the sun's own; the robot's head, which isn't a ring, whole
//   inside the disc. The face is laid on the sun as it looks on paper: all its outline encloses white, its lines
//   black, with a gap of GAP pixels of white round it, except where it meets its ring, so what lies outside (a halo,
//   plumes, a tongue, a thermometer, an antenna) is white with a black outline on the sun, joined to the face.
// Then the whole glyph is traced (build/trace.mjs). Writes dist/CLAUDE.otf and .woff2 and the README's pictures
// (docs/hero.png, docs/faces.png); with `preview`,
// prints a sheet of every glyph as SVG instead.
import { chromium } from 'playwright';
import { promises as fs } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { trace } from './trace.mjs';
import { PARTS, costumes, catTail, catCollar, pageLib, EAR_LINE } from './costumes.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PY = path.join(ROOT, 'build', 'claudefont.py');
const GRID = 940 / 720;   // build/claudefont.py's units a pixel (the sun is 940 high): corners land on whole units
const GAP = 4;   // pixels of the sun's 720 between it and what's laid on it
// Wendy's calls, face by face: the angel's halo an open ring (the sun through it, not filled white); the cowboy's hat
// as Theia Vogel drew it, a quarter bigger than Symbola's, on top, hollow, the arms reaching up going into it out of sight,
// one reaching out level in front of its brim (cut: where Symbola's face starts under the brim, in its units);
// rolling on the floor just its face (no shoes, no hand); the scream's hands and the plumes sealed to fill white.
const TWEAKS = { 0x1F607: { holes: false }, 0x1F920: { hat: { cut: 858, scale: 1.25 } }, 0x1F923: { faceOnly: true }, 0x1F631: { wall: true }, 0x1F624: { close: 5 } };
const SUN = JSON.parse(await fs.readFile(path.join(ROOT, 'src', 'sun.json'), 'utf8'));
const py = (mode) => JSON.parse(spawnSync('python3', [PY, mode], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout);
const faces = py('faces'), parts = py('parts');
const ONLY = process.env.ONLY ? new Set([...process.env.ONLY.split(','), '1F63A']) : null;   // ONLY=1F620,ghost: try a few (with `preview`)
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
await page.setContent('<!doctype html><html><body></body></html>');
const out = {};
// A glyph drawn black on white in the sun's 720 pixels, as outlines (build/trace.mjs), its corners on the font's grid.
const traced = async (png) => (await trace(page, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SUN.w} ${SUN.h}"><image href="${png}" width="${SUN.w}" height="${SUN.h}"/></svg>`, { H: SUN.h, mask: 'dark', edge: false, grid: GRID })).loops;
for (const [cp, face] of Object.entries(faces)) {
    if (ONLY && !ONLY.has((+cp).toString(16).toUpperCase())) continue;
    const png = await page.evaluate(({ SUN, face, GAP, tw, cp }) => {
        const W = SUN.w, H = SUN.h, [x0, y0, x1, y1] = SUN.disc, DX = (x0 + x1) / 2, DY = (y0 + y1) / 2, DR = (x1 - x0) / 2;
        const mask = (draw) => { const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); draw(g); const d = g.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0; return m; };
        const loopsPath = (loops) => { const p = new Path2D(); for (const l of loops) { p.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i], l[i + 1]); p.closePath(); } return p; };
        const sun = mask((g) => g.fill(loopsPath(SUN.body), 'evenodd'));
        // The face, font units (y up) to the sun's pixels.
        let cx, cy, k;
        if (face.ring) { const [fx, fy, rin] = face.ring; cx = fx; cy = fy; k = DR / rin; }
        else { const [a, b, c, d] = face.box; cx = (a + c) / 2; cy = (b + d) / 2; k = DR * 0.94 / (Math.hypot(c - a, d - b) / 2); }   // its corners inside the disc
        const draw = () => mask((g) => { g.setTransform(k, 0, 0, -k, DX - cx * k, DY + cy * k); g.fill(new Path2D(face.d)); });
        let F = draw();
        // The ring, fitted: the circle with ink most of the way round it (a little bigger wins a near tie), searched
        // coarse then fine round where the outline says it is; then its inside edge, where the ink around begins.
        // Then the face is set again so that edge is the disc's.
        if (face.ring) {
            const at = (x, y) => { const u = Math.floor(x), v = Math.floor(y); return u >= 0 && v >= 0 && u < W && v < H && F[v * W + u]; };
            const cover = (x, y, r, n) => { let c = 0; for (let a = 0; a < n; a++) if (at(x + r * Math.cos(2 * Math.PI * a / n), y + r * Math.sin(2 * Math.PI * a / n))) c++; return c / n; };
            let best = [0, DX, DY, DR];
            const search = (x0, y0, dxy, step, r0, r1, rs, n) => { for (let y = y0 - dxy; y <= y0 + dxy; y += step) for (let x = x0 - dxy; x <= x0 + dxy; x += step) for (let r = r0; r <= r1; r += rs) { const sc = cover(x, y, r, n) + r * 0.0004; if (sc > best[0]) best = [sc, x, y, r]; } };
            search(DX, DY, DR * 0.3, 3, DR * 0.8, DR * 1.4, 2, 90);
            const [, bx, by, br] = best; best = [0, bx, by, br];
            search(bx, by, 3, 1, br - 3, br + 3, 1, 240);
            const [, fx, fy, fr] = best;
            let rin = fr; while (rin > fr * 0.7 && cover(fx, fy, rin - 0.5, 240) > 0.5) rin -= 0.5;
            // the face's units: that centre and inside edge, back through the transform
            cx = cx + (fx - DX) / k; cy = cy - (fy - DY) / k; k = k * DR / rin;
            F = draw();
        }
        // The face as it looks on paper, laid on the sun: all its outline encloses (the face, a tongue, a tear) is
        // white, its lines black, and a gap of white round what grows out of it, but not round the ring itself: there
        // the ring is the sun's own black, so what grows out of the ring stays joined to it.
        const R = new Float32Array(W * H); for (let i = 0; i < W * H; i++) R[i] = Math.hypot(i % W + 0.5 - DX, Math.floor(i / W) + 0.5 - DY);
        let ringOut = DR;   // the ring's outside edge: out from the disc while there's ink most of the way round
        if (face.ring) {
            const at = (x, y) => { const u = Math.floor(x), v = Math.floor(y); return u >= 0 && v >= 0 && u < W && v < H && F[v * W + u]; };
            const cover = (r) => { let c = 0; for (let a = 0; a < 360; a++) if (at(DX + r * Math.cos(a * Math.PI / 180), DY + r * Math.sin(a * Math.PI / 180))) c++; return c / 360; };
            while (ringOut < DR * 1.4 && cover(ringOut + 0.5) > 0.5) ringOut += 0.5;
        }
        const inBand = (i) => R[i] >= DR - 1 && R[i] <= ringOut + 1;
        if (tw.faceOnly) {   // just the face: what's outside the ring goes, and what it runs on from, inside, too
            const comps = [], lab = new Int32Array(W * H).fill(-1);
            for (let s0 = 0; s0 < W * H; s0++) {
                if (!F[s0] || inBand(s0) || lab[s0] >= 0) continue;
                const id = comps.length, st = [s0], part = []; lab[s0] = id; let out = false;
                while (st.length) { const i = st.pop(); part.push(i); if (R[i] > ringOut + 1) out = true; const x = i % W, y = (i - x) / W;
                    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (F[j] && !inBand(j) && lab[j] < 0) { lab[j] = id; st.push(j); } } }
                comps.push({ part, out });
            }
            // An inside piece goes too if it touches the ring and keeps to the rim (a shoe's toe over the face's edge);
            // the eyes and the mouth reach in towards the middle.
            const gone = new Set();
            comps.forEach((c, n) => {
                if (c.out) { gone.add(n); return; }
                let minR = Infinity, touch = false;
                for (const i of c.part) { minR = Math.min(minR, R[i]); if (R[i] >= DR - 3) touch = true; }
                if (touch && minR > DR * 0.4) gone.add(n);
            });
            for (const n of gone) for (const i of comps[n].part) F[i] = 0;
            for (let i = 0; i < W * H; i++) if (R[i] > ringOut + 1) F[i] = 0;
        }
        const morph = (m, r, grow) => {   // dilate (grow) or erode a mask by a disc of radius r
            const o = new Uint8Array(W * H), off = [];
            for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r) off.push([u, v]);
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                let hit = !grow;
                for (const [u, v] of off) { const X = x + u, Y = y + v; const on = X >= 0 && Y >= 0 && X < W && Y < H && m[Y * W + X]; if (grow ? on : !on) { hit = grow; break; } }
                o[y * W + x] = hit ? 1 : 0;
            }
            return o;
        };
        // Closed a little first (its openings sealed), so open curls and an open hand fill too.
        const close = tw.close ?? 2, Fc = close ? morph(morph(F, close, true), close, false) : F;
        // Filled: everything the outline encloses. (With `wall`, the drawing's foot is a wall too, so hands open at the
        // wrist are enclosed.)
        let foot = H; if (tw.wall) { foot = 0; for (let i = 0; i < W * H; i++) if (F[i]) foot = Math.max(foot, Math.floor(i / W)); foot -= 8; }   // above the strokes' rounded ends
        const reach = new Uint8Array(W * H), st = [];
        const seed = (i) => { if (!Fc[i] && !reach[i] && Math.floor(i / W) <= foot) { reach[i] = 1; st.push(i); } };
        for (let x = 0; x < W; x++) seed(x);
        for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
        if (!tw.wall) for (let x = 0; x < W; x++) seed((H - 1) * W + x);
        while (st.length) { const i = st.pop(), x = i % W, y = (i - x) / W; if (x > 0) seed(i - 1); if (x < W - 1) seed(i + 1); if (y > 0) seed(i - W); if (y < H - 1) seed(i + W); }
        if (tw.wall) for (let i = foot * W + W; i < W * H; i++) reach[i] = 1;
        const filled = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) filled[i] = reach[i] ? 0 : 1;
        // With `holes: false` only the face and its lines are white: a hole in what grows out of it (the halo's) shows
        // the sun, a thin gap of white inside its edge.
        const S = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) S[i] = tw.holes === false ? (F[i] || R[i] <= ringOut ? 1 : 0) : filled[i];
        // What's filled white outside the face and meets its ring (a plume, a tongue, a brim) carries on through the
        // ring into the face, on top of it: at each quarter degree, white just outside the ring means white across it.
        if (face.ring && tw.holes !== false && !tw.hat) {   // (a hat is laid on afresh, below)
            // (white at two depths, over at least a degree, so specks at the ring's rough edge don't count)
            const px = (a, r) => { const X = Math.floor(DX + r * Math.cos(a * Math.PI / 720)), Y = Math.floor(DY + r * Math.sin(a * Math.PI / 720)); return X >= 0 && Y >= 0 && X < W && Y < H ? Y * W + X : -1; };
            const open = (a) => [ringOut + 3, ringOut + 6].every((r) => { const o = px(a, r); return o >= 0 && S[o] && !F[o]; });
            const ok = Array.from({ length: 1440 }, (_, a) => open(a));
            for (let a = 0; a < 1440; a++) {
                let run = 0; for (let d = -3; d <= 3; d++) run += ok[(a + d + 1440) % 1440] ? 1 : 0;
                if (!ok[a] || run < 4) continue;
                for (let r = DR - 1; r <= ringOut + 3; r += 0.5) { const q = px(a, r); if (q >= 0) { F[q] = 0; S[q] = 1; } }
            }
        }
        // A hat sits on top: the sun is hidden where the hat is, with no gap, so the arms go in behind it.
        // The gap: white within GAP of the face's shape, where what's nearest is something grown out of the face, not
        // the face and its ring (found by spreading out from both at once, a step at a time).
        const near = new Int8Array(W * H).fill(-1), far = new Uint8Array(W * H); let front = [];
        for (let i = 0; i < W * H; i++) if (S[i]) { near[i] = R[i] <= ringOut + 4 ? 0 : 1; front.push(i); }   // (a ring a little out of round is still the ring)
        for (let step = 0; step < GAP && front.length; step++) {
            const next = [];
            for (const i of front) { const x = i % W, y = (i - x) / W; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (near[j] < 0) { near[j] = near[i]; far[j] = step + 1; next.push(j); } } }
            front = next;
        }
        const white = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) white[i] = S[i] || (!tw.hat && near[i] === 1 && (!filled[i] || far[i] <= 1)) ? 1 : 0;
        const c = new OffscreenCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H);
        // A hat (Theia Vogel's drawing): bigger than Symbola draws it, on top of the face, hollow, so the sun's arms reaching
        // up go into it out of sight: the sun is gone above the brim's lower edge, all across the hat; an arm reaching
        // out level from under the brim comes out in front of it.
        const sunLeft = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) sunLeft[i] = sun[i] && !white[i] ? 1 : 0;
        let hatS = null, hatInk = null;
        if (tw.hat) {
            const yCut = DY - (tw.hat.cut - cy) * k, z = tw.hat.scale;   // the face's top under the brim, in pixels
            const Hm = new Uint8Array(W * H);
            for (let i = 0; i < W * H; i++) if (S[i] && (R[i] > ringOut + 1 || Math.floor(i / W) < yCut)) Hm[i] = 1;
            hatS = new Uint8Array(W * H); hatInk = new Uint8Array(W * H);
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                const u = Math.floor(DX + (x + 0.5 - DX) / z), v = Math.floor(yCut + (y + 0.5 - yCut) / z);
                if (u < 0 || v < 0 || u >= W || v >= H) continue;
                const j = v * W + u; if (Hm[j]) { hatS[y * W + x] = 1; if (F[j]) hatInk[y * W + x] = 1; }
            }
            for (let i = 0; i < W * H; i++) {   // where Symbola's own hat was, outside the face, the sun again
                if (Hm[i]) F[i] = 0;
                if ((Hm[i] || (S[i] && R[i] >= DR)) && sun[i]) sunLeft[i] = 1;
            }
            const bottom = new Int32Array(W).fill(-1);
            for (let i = 0; i < W * H; i++) if (hatS[i]) bottom[i % W] = Math.max(bottom[i % W], Math.floor(i / W));
            for (let i = 0; i < W * H; i++) { const y = Math.floor(i / W); if (hatS[i] || (y <= bottom[i % W] && y < yCut)) sunLeft[i] = 0; }   // (lower, where the brim droops, only the hat itself hides it)
            // only the sun's main piece: tips of arms cut off above the brim go
            const lab = new Int32Array(W * H), size = [0]; let best = 0;
            for (let s0 = 0; s0 < W * H; s0++) {
                if (!sunLeft[s0] || lab[s0]) continue;
                const id = size.length; size.push(0); const st = [s0]; lab[s0] = id;
                while (st.length) { const i = st.pop(); size[id]++; const x = i % W, y = (i - x) / W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && sunLeft[j] && !lab[j]) { lab[j] = id; st.push(j); } }
                if (size[id] > size[best]) best = id;
            }
            for (let i = 0; i < W * H; i++) if (sunLeft[i] && lab[i] !== best) sunLeft[i] = 0;
            // an arm reaching out within 20° of level that the hat hides some of: drawn whole, in front of the brim
            const ang = (i) => (Math.atan2(Math.floor(i / W) + 0.5 - DY, i % W + 0.5 - DX) * 180 / Math.PI + 360) % 360;
            const reachR = new Float32Array(360);
            for (let i = 0; i < W * H; i++) if (sun[i]) { const a = Math.floor(ang(i)); reachR[a] = Math.max(reachR[a], R[i]); }
            for (let a = 0; a < 360; a++) {
                let peak = true; for (let d = -10; d <= 10; d++) if (d && reachR[(a + d + 360) % 360] > reachR[a]) peak = false;
                if (!peak || reachR[a] < DR * 1.5) continue;
                const level = Math.min(Math.abs(((a + 180) % 360) - 180), Math.abs(a - 180)) <= 20;
                const inArm = (i) => { const d = Math.abs(((ang(i) - a + 540) % 360) - 180); return sun[i] && d <= 12 && R[i] > ringOut + 2; };
                let hidden = 0; for (let i = 0; i < W * H; i++) if (inArm(i) && !sunLeft[i]) hidden++;
                if (level && hidden > 20) for (let i = 0; i < W * H; i++) if (inArm(i)) { sunLeft[i] = 1; hatS[i] = 0; hatInk[i] = 0; }
            }
        }
        const M = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) {
            const on = M[i] = hatS && hatS[i] ? hatInk[i] : F[i] || sunLeft[i] ? 1 : 0;
            im.data[i * 4 + 3] = 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = on ? 0 : 255;
        }
        // Kept for the costumes and the cats (below): the glyph's ink; and 😺's ears, what lies outside its ring.
        (window.M ??= {})[cp] = M;
        if (+cp === 0x1F63A) {
            const ink = new Uint8Array(W * H);
            for (let i = 0; i < W * H; i++) if (R[i] > ringOut + 2) ink[i] = F[i];
            window.EARS = { ink, ringOut };
        }
        g.putImageData(im, 0, 0);
        return c.convertToBlob({ type: 'image/png' }).then((b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }));
    }, { SUN, face, GAP, tw: TWEAKS[cp] || {}, cp });
    out[cp] = { loops: await traced(png) };
}
// The sun alone, and with her ^ω^ (src/sun.json's polygons), traced the same way, so every glyph has one outline.
for (const [name, parts] of [['claude', ['body']], ['claude.smile', ['body', 'face']]]) {
    const png = await page.evaluate(({ SUN, parts, name }) => {
        const c = new OffscreenCanvas(SUN.w, SUN.h), g = c.getContext('2d'), p = new Path2D();
        for (const part of parts) for (const l of SUN[part]) { p.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i], l[i + 1]); p.closePath(); }
        g.fillStyle = '#fff'; g.fillRect(0, 0, SUN.w, SUN.h); g.fillStyle = '#000'; g.fill(p, 'nonzero');   // as the font filled them
        const d = g.getImageData(0, 0, SUN.w, SUN.h).data, M = new Uint8Array(SUN.w * SUN.h);
        for (let i = 0; i < M.length; i++) M[i] = d[i * 4] < 128 ? 1 : 0;
        (window.M ??= {})[name] = M;
        return c.convertToBlob({ type: 'image/png' }).then((b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }));
    }, { SUN, parts, name });
    out[name] = { loops: await traced(png) };
}
// Costumes, then every glyph as a cat (build/costumes.mjs).
await page.evaluate(`window.LIB = (${pageLib})(${JSON.stringify({ SUN, GAP, PARTS: parts, EAR_LINE })})`);
const COSTUMES = costumes(SUN);
for (const c of COSTUMES) {
    if (ONLY && !(ONLY.has(c.name) && ONLY.has(typeof c.face === 'number' ? c.face.toString(16).toUpperCase() : '1F63A'))) continue;
    const png = await page.evaluate(({ c }) => {
        let B = window.M[c.face == null ? 'claude' : c.face === 'smile' ? 'claude.smile' : c.face];
        for (const l of c.layers) B = LIB.lay(B, l);
        window.M[`claude.${c.name}`] = B;
        return LIB.png(B);
    }, { c });
    out[`claude.${c.name}`] = { loops: await traced(png) };
    if (c.alone) {   // a face Symbola hasn't: the emoji alone is that face without the sun, its ring round it, as big as the glyph
        const own = await page.evaluate(({ c }) => LIB.alone(window.M[c.face], c.layers, c.ring !== false), { c });
        out[`u${c.cp.toString(16).toUpperCase()}`] = { loops: await traced(own) };
    }
    // its emoji, drawn here where Symbola has none (`own` its own, `draw` others it also answers to)
    for (const [cp, ops] of [...(c.own ? [[c.cp, c.own]] : []), ...Object.entries(c.draw || {})]) {
        const own = await page.evaluate(({ ops }) => LIB.png(LIB.lay(new Uint8Array(window.M.claude.length), { ops })), { ops });
        out[`u${(+cp).toString(16).toUpperCase()}`] = { loops: await traced(own) };
    }
}
const tail = catTail(), TAILS = Object.fromEntries(COSTUMES.filter((c) => c.tail).map((c) => [`claude.${c.name}`, c.tail])), collar = catCollar(SUN), NOCOLLAR = new Set(COSTUMES.filter((c) => c.collar === false).map((c) => `claude.${c.name}`));
const FRONT = Object.fromEntries(COSTUMES.map((c) => [`claude.${c.name}`, c.layers.filter((l) => l.front)]));
const CATS = new Set([...Object.keys(faces).filter((cp) => +cp >= 0x1F638 && +cp <= 0x1F640), ...COSTUMES.filter((c) => c.ears === false).map((c) => `claude.${c.name}`)]);   // (those with ears of their own, or none)
for (const key of process.env.NOCAT ? [] : await page.evaluate(() => Object.keys(window.M))) {
    const png = await page.evaluate(({ key, tail, hasEars, collar, front }) => {
        let B = LIB.lay(window.M[key], tail);
        if (collar) B = LIB.lay(B, collar);
        const before = B;
        if (!hasEars) B = LIB.ears(B, window.EARS);
        // what the costume holds in front (its arms, what pours, a cloud) laid again over the collar and the ears
        if (collar || !hasEars) {
            const earsAt = B.map((b, i) => (b !== before[i] ? 1 : 0));
            for (const l of front) B = LIB.lay(B, l.only ? { ...l, onlyAlso: collar ? collar.ops : null, onlyMask: earsAt } : l);
        }
        return LIB.png(B);
    }, { key, tail: TAILS[key] || tail, hasEars: CATS.has(key), collar: NOCOLLAR.has(key) ? null : collar, front: FRONT[key] || [] });
    out[`${key}.cat`] = { loops: await traced(png) };
}
out._costumes = COSTUMES.map(({ name, cp, also }) => ({ name, cp, also: also || [] }));
await browser.close();
const tmp = path.join(os.tmpdir(), 'claudefont-traced.json');
await fs.writeFile(tmp, JSON.stringify(out));
const mode = process.argv[2] === 'preview' ? 'preview' : 'build';
const r = spawnSync('python3', [PY, mode, tmp], { stdio: 'inherit' });
if (r.status !== 0 || mode !== 'build') process.exit(r.status ?? 1);
// The README's pictures: the sheets claudefont.py drew, black on white, as PNG (an SVG of every face is over a megabyte).
const shot = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const p2 = await shot.newPage();
for (const name of ['hero', 'faces']) {
    const svg = await fs.readFile(path.join(os.tmpdir(), `claude-${name}.svg`), 'utf8');
    const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
    const W = 1600, H = Math.round(W * h / w);
    await p2.setViewportSize({ width: W, height: H });
    await p2.setContent(`<!doctype html><html><body style="margin:0">${svg.replace('<svg ', `<svg width="${W}" height="${H}" `)}</body></html>`);
    await fs.writeFile(path.join(ROOT, 'docs', `${name}.png`), await p2.screenshot({ clip: { x: 0, y: 0, width: W, height: H } }));
}
await shot.close();
console.log('docs/hero.png, docs/faces.png');
