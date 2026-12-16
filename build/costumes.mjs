// build/costumes.mjs — Claudes dressed up, and cat Claudes (build/claudefont.mjs lays them on the sun).
//
// A costume is a face Symbola already gives the sun (or her ^ω^, or none) with things laid on it, drawn here in the
// sun's own pixels (src/sun.json, 720 high, y down) or taken from Symbola. Each layer is laid as the faces are: all
// its outline encloses is white, its lines black, with GAP pixels of white round it where it lies on the sun; a layer
// `under` goes behind the sun instead, cut back GAP pixels from it.
//   🌞 ZWJ 🔬 science (a lab coat round its arms, a test tube in one hand, goggles up on its forehead)
//   🌞 ZWJ 👻 a ghost (a sheet over it, Symbola's 👻's face on the sheet)    🌞 ZWJ 💢 grumpy
//   🌞 ZWJ 📦 out of a present, its lid held up (🎁 too)    🌞 ZWJ 🔫 a water pistol aimed at you, 😠
//   🌞 ZWJ 🕎 a chacham: a white kippah and payos    🌞 ZWJ 🕷 a spider, eight eyes (🕸 too)
//   🌞 ZWJ 🧹 a maid, with her broom (Symbola has no 🧹: that's the broom alone, drawn here)
//   and the faces Symbola hasn't, drawn on hers: 🧐 🤨 🤩 🤪 🤫 🤬 🤭 🫢 🥱 🤮 🤯 🥰 🥲 🥳 🥴 🥵 🥶 🥸 🥺 🫠 🫡 🫣 🫤 🫥 🫨 🫩 (each
//   alone too, without the sun)
// And cats: any Claude, then ZWJ 🐈, gets Symbola's cat ears (😺's) and a tail out from behind its arms, white with
// a black band by its tip (the ghost just the tail: its ears would be under the sheet). 🌞 ZWJ 🐈 alone is her ^ω^ as a cat; Symbola's cat faces (😸 … 🙀) come with the tail.

// Symbola's glyphs drawn here, whole or some of their outlines (build/claudefont.py's `parts`).
export const PARTS = [0x1F47B, 0x1F4A2];
export const CAT = 0x1F408;

const r = (v) => Math.round(v * 10) / 10;
const P = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('') + 'Z';
const circle = (x, y, rad) => `M${r(x - rad)} ${r(y)}a${r(rad)} ${r(rad)} 0 1 0 ${r(2 * rad)} 0a${r(rad)} ${r(rad)} 0 1 0 ${r(-2 * rad)} 0Z`;
const ellipse = (x, y, rx, ry) => `M${r(x - rx)} ${r(y)}a${r(rx)} ${r(ry)} 0 1 0 ${r(2 * rx)} 0a${r(rx)} ${r(ry)} 0 1 0 ${r(-2 * rx)} 0Z`;
export const LINE = 9;   // the drawn lines' weight, about Symbola's ring's on the sun
const white = (d, extra = {}) => ({ d, fill: '#fff', stroke: '#000', width: LINE, ...extra });
const black = (d, extra = {}) => ({ d, fill: '#000', ...extra });
const line = (d, width = LINE, extra = {}) => ({ d, stroke: '#000', width, ...extra });

// The sun's geometry: its disc, and each arm's tip (farthest out) and its angle.
export function geometry(SUN) {
    const [x0, y0, x1, y1] = SUN.disc, DX = (x0 + x1) / 2, DY = (y0 + y1) / 2, DR = (x1 - x0) / 2;
    const far = new Array(360).fill(0), at = new Array(360).fill(null);
    for (const l of SUN.body) for (let i = 0; i < l.length; i += 2) {
        const x = l[i], y = l[i + 1], a = Math.floor((Math.atan2(y - DY, x - DX) * 180 / Math.PI + 360) % 360), d = Math.hypot(x - DX, y - DY);
        if (d > far[a]) { far[a] = d; at[a] = [x, y]; }
    }
    const tips = [];
    for (let a = 0; a < 360; a++) {
        let peak = far[a] > DR * 1.8; for (let d = -12; d <= 12 && peak; d++) if (d && far[(a + d + 360) % 360] > far[a]) peak = false;
        if (peak) tips.push({ a, r: far[a], x: at[a][0], y: at[a][1] });
    }
    return { DX, DY, DR, tips, far };
}

// A tube along a path: an outline LINE thick round a white inside `w` across.
const tube = (d, w, cap = 'round') => [line(d, w + 2 * LINE, { cap }), line(d, w, { cap, color: '#fff' })];

// Points along cubic Béziers (a start, then [c1, c2, end] each), 40 to each.
const bez = (start, ...segs) => {
    const pts = [start]; let p = start;
    for (const [c1, c2, e] of segs) {
        for (let i = 1; i <= 40; i++) {
            const t = i / 40, u = 1 - t;
            pts.push([u * u * u * p[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0], u * u * u * p[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1]]);
        }
        p = e;
    }
    return pts;
};
const polyline = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('');
const length = (pts) => pts.reduce((L, p, i) => L + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
const cut = (pts, a, b) => {   // the stretch from a to b pixels along it
    const out = []; let L = 0;
    for (let i = 0; i < pts.length; i++) { if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (L >= a && L <= b) out.push(pts[i]); }
    return out;
};
// Points turned by deg about (0, 0), then moved to (x, y); points round an ellipse from a0 to a1 degrees.
const place = (pts, x, y, deg = 0) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return pts.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); };
const arcPts = (cx, cy, rx, ry, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const mirror = (pts, X) => pts.map(([x, y]) => [2 * X - x, y]);

// A tentacle: along pts, w0 across where it starts to w1 by its round tip.
function tentacle(pts, w0, w1) {
    const n = pts.length, Lft = [], Rgt = [];
    for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
        Lft.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rgt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    return [black(P([...Lft, ...Rgt.reverse()])), black(circle(...pts[n - 1], w1 / 2)), black(circle(...pts[0], w0 / 2))];
}

// A broom: a handle down to a fan of bristles, bound where they meet; its handle's foot at (x, y), turned by deg.
function broom(x, y, deg) {
    const g = (pts) => place(pts, x, y, deg), L = 400, bl = 92;
    return [...tube(polyline(g([[0, -L + 120], [0, 0]])), 12),
        white(P(g([[-26, 0], [26, 0], [56, bl], [-56, bl]]))),
        ...[-28, -10, 10, 28].map((u) => line(polyline(g([[u * 0.5, 22], [u * 1.45, bl - 8]])), 5)),
        white(P(g([[-22, -12], [22, -12], [24, 10], [-24, 10]])))];
}

// A test tube on its own (🧪, which Symbola hasn't): open at the top with a lip, round at its foot, half full, two
// bubbles; its middle at (x, y), turned by deg.
function testTube(x, y, deg) {
    const tw = 150, tl = 560, g = (pts) => place(pts.map(([u, v]) => [u, v - tl / 2]), x, y, deg), inner = tw / 2 - 24;
    const glass = [[-tw / 2, 0], [-tw / 2, tl - tw / 2], ...arcPts(0, tl - tw / 2, tw / 2, tw / 2, 180, 0).slice(1), [tw / 2, 0]];
    const liquid = [[-inner, 280], [-inner, tl - tw / 2], ...arcPts(0, tl - tw / 2, inner, inner, 180, 0).slice(1), [inner, 280]];
    const at = (u, v) => g([[u, v]])[0];
    return [white(P(g(glass)), { width: 28 }), white(P(g([[-tw / 2 - 26, -24], [tw / 2 + 26, -24], [tw / 2 + 26, 20], [-tw / 2 - 26, 20]])), { width: 28 }),
        black(P(g(liquid))), { d: circle(...at(16, 370), 18), fill: '#fff' }, { d: circle(...at(-20, 440), 14), fill: '#fff' }];
}

export function costumes(SUN) {
    const { DX, DY, DR, tips } = geometry(SUN);
    const tip = (deg) => tips.reduce((b, t) => (Math.abs(((t.a - deg + 540) % 360) - 180) < Math.abs(((b.a - deg + 540) % 360) - 180) ? t : b));
    // A sleeve along an arm: from r0 to r1 out from the disc's centre, w0 then w1 across; its cuff's seam.
    const sleeve = (t, r0, r1, w0, w1) => {
        const a = Math.atan2(t.y - DY, t.x - DX), ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
        const at = (rr, w) => [[DX + ux * rr + nx * w / 2, DY + uy * rr + ny * w / 2], [DX + ux * rr - nx * w / 2, DY + uy * rr - ny * w / 2]];
        const [a0, b0] = at(r0, w0), [a1, b1] = at(r1, w1);
        return { d: P([a0, a1, b1, b0]), cuff: polyline(at(r1 - 22, w1 + 2)) };
    };
    const out = [];

    // 🔬 science: a lab coat round its arms (open at the front, its face showing), a pocket of pens, goggles up on its
    // forehead, a test tube held up in one hand. (🧪 too, drawn here: Symbola hasn't it; and 🥼, where Symbola has it.)
    {
        const R = DR + 8, hem = DY + 195;
        const at = (deg) => [DX + R * Math.cos(deg * Math.PI / 180), DY + R * Math.sin(deg * Math.PI / 180)];
        // a panel: from the shoulder down to the hem, in to the middle, up to the face and round it to the collar
        const panel = [[DX - DR - 22, DY - 70], [DX - DR - 74, hem], [DX - 16, hem], ...arcPts(DX, DY, R, R, 98, 212)];
        const lapel = [at(212), [DX - DR + 4, DY + 36], at(150)];
        const L = sleeve(tip(180), DR + 20, DR + 175, 104, 96), Rt = sleeve(tip(-14), DR + 20, DR + 178, 104, 96);
        const pocket = [[DX + 50, DY + 112], [DX + 104, DY + 112], [DX + 104, DY + 162], [DX + 50, DY + 162]];
        // the test tube: open at the top with a lip, round at the foot, half full, two bubbles
        const tw = 34, tl = 150, T = tip(-14), tx = T.x - 24, ty = T.y - 118, rot = 8;
        const tubeD = polyline(place([[-tw / 2, 0], [-tw / 2, tl - tw / 2], ...arcPts(0, tl - tw / 2, tw / 2, tw / 2, 180, 0).slice(1), [tw / 2, 0]], tx, ty, rot));
        const inner = tw / 2 - 6, liquid = [[-inner, 76], [-inner, tl - tw / 2], ...arcPts(0, tl - tw / 2, inner, inner, 180, 0).slice(1), [inner, 76]];
        const pt = (u, v) => place([[u, v]], tx, ty, rot)[0];
        out.push({ name: 'science', cp: 0x1F52C, also: [0x1F9EA, 0x1F97C], face: 0x1F642, draw: { [0x1F9EA]: testTube(SUN.w / 2, SUN.h / 2 + 30, 24) }, layers: [
            { ops: [white(L.d), white(Rt.d), line(L.cuff, 6), line(Rt.cuff, 6), white(P(panel)), white(P(mirror(panel, DX))),
                line(polyline(lapel), 6), line(polyline(mirror(lapel, DX)), 6), white(P(pocket)),
                line(`M${r(DX + 64)} ${r(DY + 116)}L${r(DX + 64)} ${r(DY + 90)}`, 9), line(`M${r(DX + 86)} ${r(DY + 116)}L${r(DX + 88)} ${r(DY + 94)}`, 9)] },
            // goggles: a strap round its head, two lenses on its forehead
            { ops: [line(polyline(arcPts(DX, DY, DR + 2, DR + 2, 194, 346)), 30, { cap: 'butt' }), line(polyline(arcPts(DX, DY, DR + 2, DR + 2, 194, 346)), 12, { cap: 'butt', color: '#fff' })] },
            { ops: [white(circle(DX - 34, DY - DR + 16, 30)), white(circle(DX + 34, DY - DR + 16, 30)), line(`M${r(DX - 6)} ${r(DY - DR + 16)}L${r(DX + 6)} ${r(DY - DR + 16)}`, 12),
                line(polyline(arcPts(DX - 34, DY - DR + 16, 17, 17, 200, 270)), 5), line(polyline(arcPts(DX + 34, DY - DR + 16, 17, 17, 200, 270)), 5)] },
            { ops: [white(tubeD + 'Z'), white(P(place([[-tw / 2 - 8, -7], [tw / 2 + 8, -7], [tw / 2 + 8, 5], [-tw / 2 - 8, 5]], tx, ty, rot))),
                black(P(place(liquid, tx, ty, rot))), { d: circle(...pt(4, 100), 5), fill: '#fff' }, { d: circle(...pt(-5, 120), 4), fill: '#fff' }] },
            // its hand round the tube
            { ops: [black(P(place([[-tw / 2 - 10, 50], [tw / 2 + 10, 50], [tw / 2 + 10, 74], [-tw / 2 - 10, 74]], tx, ty, rot)))] },
        ] });
    }

    // 👻 a ghost: a sheet over all of it, lying on its upper arms and hanging in folds between them, down to a wavy
    // hem that its lower arms reach out below; 👻's eyes and mouth on it.
    {
        const up = tips.filter((t) => t.y < DY + DR * 0.4).sort((a, b) => a.x - b.x);
        const hem = DY + DR * 1.7, pad = 12, pts = [], folds = [];
        pts.push([up[0].x - pad, hem]);
        for (let i = 0; i < up.length; i++) {
            const t = up[i], ang = Math.atan2(t.y - DY, t.x - DX), o = [t.x + pad * Math.cos(ang), t.y + pad * Math.sin(ang)];
            pts.push(o);
            const n = up[i + 1]; if (!n) break;
            const ang2 = Math.atan2(n.y - DY, n.x - DX), o2 = [n.x + pad * Math.cos(ang2), n.y + pad * Math.sin(ang2)];
            const mx = (o[0] + o2[0]) / 2, my = (o[1] + o2[1]) / 2, sag = Math.hypot(o2[0] - o[0], o2[1] - o[1]) * 0.5;
            const dx = DX - mx, dy = DY - my, dl = Math.hypot(dx, dy), m = [mx + dx / dl * sag, my + dy / dl * sag];
            pts.push(m);
            folds.push(polyline([[m[0] + dx / dl * 8, m[1] + dy / dl * 8], [m[0] + dx / dl * 44, m[1] + dy / dl * 44]]));
        }
        pts.push([up[up.length - 1].x + pad, hem]);
        for (const p of pts) p[0] = Math.min(Math.max(p[0], 10), SUN.w - 10), p[1] = Math.max(p[1], 10);
        // smooth through them (each point a curve's control, the midpoints its ends), then the hem in scallops
        let d = `M${r(pts[0][0])} ${r(pts[0][1])}L${r(pts[0][0])} ${r((pts[0][1] + pts[1][1]) / 2)}`;
        for (let i = 1; i < pts.length - 1; i++) d += `Q${r(pts[i][0])} ${r(pts[i][1])} ${r((pts[i][0] + pts[i + 1][0]) / 2)} ${r((pts[i][1] + pts[i + 1][1]) / 2)}`;
        d += `L${r(pts[pts.length - 1][0])} ${r(pts[pts.length - 1][1])}`;
        const x0 = pts[pts.length - 1][0], x1 = pts[0][0], n = 5, w = (x0 - x1) / n;
        for (let i = 0; i < n; i++) d += `Q${r(x0 - w * (i + 0.5))} ${r(hem + (i % 2 ? -30 : 30))} ${r(x0 - w * (i + 1))} ${r(hem)}`;
        out.push({ name: 'ghost', cp: 0x1F47B, face: null, ears: false, collar: false, layers: [
            { hide: hem, ops: [white(d + 'Z'), ...folds.map((f) => line(f, 6))] },   // (nothing of it shows above the hem but the sheet)
            { ops: [{ sym: 0x1F47B, only: [2, 3, 4], x: DX, y: DY + 4, size: 150, fill: '#000' }] },
        ] });
    }

    // 💢 grumpy: 😠's face, Symbola's 💢 by its head.
    out.push({ name: 'grumpy', cp: 0x1F4A2, face: 0x1F620, layers: [
        { ops: [{ sym: 0x1F4A2, x: 512, y: 236, size: 96, fill: '#000' }] },
    ] });

    // 📦 out of a present (🎁 too): a white box seen from its corner, 😄 peeking over its near rims, its arms out of
    // the top; two hang over its front and one folds over its right wall (the rest are inside). Its lid, ribbon and
    // bow on it, is held up at its side by an upper arm, the arm's tip curled over its edge. (Wendy's drawing.)
    {
        const N = [330, 512], Lc = [56, 446], Rc = [602, 440], F = [Lc[0] + Rc[0] - N[0], Lc[1] + Rc[1] - N[1]], h = 196;
        const dn = ([x, y]) => [x, y + h];
        const front = P([Lc, N, Rc, dn(Rc), dn(N), dn(Lc)]);
        // an arm: along pts, w0 across where it starts to w1 by its round tip
        const arm = (pts, w0, w1) => {
            const n = pts.length, Lft = [], Rgt = [];
            for (let i = 0; i < n; i++) {
                const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
                const w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
                Lft.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rgt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
            }
            return [black(P([...Lft, ...Rgt.reverse()])), black(circle(...pts[n - 1], w1 / 2)), black(circle(...pts[0], w0 / 2))];
        };
        const hang1 = bez([418, 470], [[426, 540], [404, 600], [426, 668]]);
        const hang2 = bez([500, 452], [[512, 520], [524, 560], [506, 616]]);
        const fold = bez([548, 432], [[600, 420], [634, 436], [626, 470]], [[620, 510], [632, 540], [650, 556]]);
        // the lid: its top towards us, tipped up, its two near sides showing; a ribbon across it both ways, a bow
        const T = [[452, 30], [700, 70], [682, 290], [430, 246]], k = [-14, 30];
        const sk = (p) => [p[0] + k[0], p[1] + k[1]];
        const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const c = mid(mid(T[0], T[2]), mid(T[1], T[3]));
        const band = (a, b, c2, d) => [mid(a, b, 0.42), mid(a, b, 0.58), mid(d, c2, 0.58), mid(d, c2, 0.42)];
        const hold = bez([520, 290], [[502, 256], [506, 232], [530, 226]]);
        // a cat's tail hangs out over its left wall instead (it's in the box)
        const tp = bez([232, 470], [[226, 540], [150, 560], [168, 636]]), tL = length(tp), tw = 30;
        out.push({ name: 'present', cp: 0x1F4E6, also: [0x1F381], face: 0x1F604, collar: false,
            tail: { only: front, ops: [line(polyline(tp), tw + 2 * LINE, { cap: 'round' }), line(polyline(cut(tp, 24, tL - 50)), tw, { cap: 'butt', color: '#fff' }),
                line(polyline(cut(tp, tL - 30 + tw / 2, tL)), tw, { cap: 'round', color: '#fff' })] },
            layers: [
            { erase: P([[592, 380], [720, 380], [720, 580], [592, 580]]), ops: [] },   // its 4 o'clock arm, folded below
            { under: true, ops: [line(polyline([Lc, F, Rc]), LINE), line(polyline([F, mid(F, dn(F), 0.5)]), LINE)] },
            { ops: [white(front), line(polyline([N, dn(N)]), LINE)] },
            { only: front, ops: [...arm(hang1, 62, 44), ...arm(hang2, 58, 42), ...arm(fold, 60, 42)] },
            { ops: [white(P([T[3], T[2], sk(T[2]), sk(T[3])])), white(P([T[0], T[3], sk(T[3]), sk(T[0])])), white(P(T)),
                black(P(band(T[0], T[1], T[2], T[3]))), black(P(band(T[1], T[2], T[3], T[0]))),
                white(ellipse(c[0] - 34, c[1] - 10, 36, 20)), white(ellipse(c[0] + 34, c[1] - 16, 36, 20)), white(circle(c[0], c[1] - 12, 15))] },
            { only: P(T), ops: arm(hold, 56, 40) },
        ] });
    }

    // 🔫 a water pistol aimed at you: 😠, and in its hand a toy pistol seen from the front, down its nozzle, | o |:
    // its tank on top, its body, the nozzle's ring and hole in the middle, the grip below.
    {
        const T = tip(10), x = T.x - 70, y = T.y - 14;   // the nozzle, the hand behind
        const rr = (a, b, c, d, k) => `M${a + k} ${b}L${c - k} ${b}Q${c} ${b} ${c} ${b + k}L${c} ${d - k}Q${c} ${d} ${c - k} ${d}L${a + k} ${d}Q${a} ${d} ${a} ${d - k}L${a} ${b + k}Q${a} ${b} ${a + k} ${b}Z`;
        out.push({ name: 'watergun', cp: 0x1F52B, face: 0x1F620, layers: [
            { ops: [
                white(rr(x - 15, y + 20, x + 15, y + 84, 8)),   // the grip
                white(rr(x - 8, y - 76, x + 8, y - 62, 3)),   // the tank's cap
                white(`M${x - 36} ${y - 30}L${x - 36} ${y - 44}Q${x - 36} ${y - 66} ${x} ${y - 66}Q${x + 36} ${y - 66} ${x + 36} ${y - 44}L${x + 36} ${y - 30}Z`),   // the tank
                white(rr(x - 48, y - 32, x + 48, y + 30, 14)),   // the body, end on
                white(circle(x, y, 20)), black(circle(x, y, 8)),   // the nozzle, at you
            ] },
        ] });
    }

    // 🕎 a chacham: a white kippah, and payos from his temples, curling down.
    {
        const t0 = 204 * Math.PI / 180, sx = DX + DR * Math.cos(t0) + 6, sy = DY + DR * Math.sin(t0) + 4, payah = [];
        for (let t = 0; t <= 1.0001; t += 0.004) { const k = Math.min(1, t * 5); payah.push([sx + k * 9 * Math.sin(t * Math.PI * 12), sy + t * 150 + k * 6 * (Math.cos(t * Math.PI * 12) - 1)]); }
        const kippah = arcPts(DX, DY - DR + 12, 54, 28, 180, 360);
        out.push({ name: 'chacham', cp: 0x1F54E, face: 0x1F642, layers: [
            { ops: [line(polyline(payah), 6), line(polyline(mirror(payah, DX)), 6)] },
            { ops: [white(P(kippah))] },
        ] });
    }

    // 🧹 a maid: 😊, a French maid's dress (black, frilled at its hem, puffed at the shoulders) with a white apron,
    // square at its foot and frilled round, a frilled cap; the lower arms hang out below the dress; a broom in a hand.
    {
        const R = DR + 6, top = DY + 26, hem = DY + 212, sx = DR + 26, hx = DR + 96, n = 9;
        const dress = [[DX - sx, top], [DX - hx, hem], [DX + hx, hem], [DX + sx, top], ...arcPts(DX, DY, R, R, 14, 166)];
        const scallops = (x0, x1, y, k, down = 1) => { let d = `M${r(x0)} ${r(y)}`; const w = (x1 - x0) / k; for (let i = 0; i < k; i++) d += `Q${r(x0 + w * (i + 0.5))} ${r(y + down * w * 0.9)} ${r(x0 + w * (i + 1))} ${r(y)}`; return d; };
        const frill = scallops(DX - hx - 6, DX + hx + 6, hem - 2, n) + `L${r(DX + hx + 6)} ${r(hem - 14)}L${r(DX - hx - 6)} ${r(hem - 14)}Z`;
        const ax = 54, ay0 = DY + DR + 4, ay1 = DY + 186;
        const apron = `M${r(DX - ax)} ${r(ay0)}L${r(DX + ax)} ${r(ay0)}L${r(DX + ax)} ${r(ay1)}L${r(DX - ax)} ${r(ay1)}Z`;
        const apronFrill = (() => { let d = '', k = 7, w = 2 * (ax + 8) / k; const y = ay1, x0 = DX - ax - 8;
            for (let i = 0; i < k; i++) d += circle(x0 + w * (i + 0.5), y, w / 2);
            for (let j = 0; j < 5; j++) { const yy = ay0 + 14 + j * (ay1 - ay0 - 14) / 5; d += circle(DX - ax, yy, 9) + circle(DX + ax, yy, 9); }
            return d; })();
        const puff = (m) => ellipse(m ? DX + sx + 18 : DX - sx - 18, top + 8, 30, 24);
        const cap = (() => { let d = ''; for (let a = 212; a <= 328; a += 14.5) { const [x, y] = [DX + (R + 4) * Math.cos(a * Math.PI / 180), DY + (R + 4) * Math.sin(a * Math.PI / 180)]; d += circle(x, y, 15); } return d; })();
        // the broom in its left hand (broom(), below)
        out.push({ name: 'maid', cp: 0x1F9F9, face: 0x1F60A, own: broom(SUN.w / 2, SUN.h / 2 + 40, 20), layers: [
            { ops: [black(P(dress)), black(puff(false)), black(puff(true))] },
            { ops: [white(frill)] },
            { ops: [white(apron), white(apronFrill), white(apron, { stroke: null }),
                line(`M${r(DX - ax)} ${r(ay0 + 2)}L${r(DX + ax)} ${r(ay0 + 2)}`, 6)] },
            { ops: [white(cap), ...tube(polyline(arcPts(DX, DY, R + 4, R + 4, 212, 328)), 12, 'butt')] },
            { ops: broom(96, 400, -6) },
        ] });
    }

    // 🕷 a spider: eight eyes, and fangs. (🕸 too.)
    {
        const eyes = [[-25, -12, 21], [25, -12, 21], [-64, -30, 13], [64, -30, 13], [-46, -62, 9], [-16, -72, 9], [16, -72, 9], [46, -62, 9]];
        const fang = [[DX - 24, DY + 30], [DX - 6, DY + 30], [DX - 12, DY + 62]];
        out.push({ name: 'spider', cp: 0x1F577, also: [0x1F578], face: null, layers: [
            { ops: [...eyes.map(([x, y, rr]) => black(circle(DX + x, DY + y, rr))), black(P(fang)), black(P(mirror(fang, DX))),
                line(`M${r(DX - 30)} ${r(DY + 30)}Q${r(DX)} ${r(DY + 42)} ${r(DX + 30)} ${r(DY + 30)}`, 7)] },
        ] });
    }

    // Faces Symbola hasn't (they came after it): each one a face of hers with its differences drawn on, like a
    // costume, after Noto Emoji's designs (drawn here, not taken: CLAUDE stays CC0, Wendy's call). Her eyes
    // sit at EL and ER, her mouth's line at MY; `wipe` whites out what goes.
    {
        const EL = [DX - 37, DY - 37], ER = [DX + 37, DY - 37], MY = DY + 42;
        const wipe = (d) => ({ d, fill: '#fff' });
        const rect = (x0, y0, x1, y1) => P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
        const disc = circle(DX, DY, DR);
        // A hand: one of its own arms (the one at about deg), taken out of the sun and bent from its root to `to`
        // through c1, c2 (its root stays: the tentacle grows from it).
        const at = (deg, rr) => { const a = tip(deg).a * Math.PI / 180; return [DX + rr * Math.cos(a), DY + rr * Math.sin(a)]; };
        const unarm = (degs) => ({ erase: degs.map((deg) => { const a = tip(deg).a; const p = (rr, d) => [DX + rr * Math.cos((a + d) * Math.PI / 180), DY + rr * Math.sin((a + d) * Math.PI / 180)];
            return P([...arcPts(DX, DY, DR + 50, DR + 50, a - 18, a + 18, 6), p(DR + 140, 15), p(420, 13), p(420, -13), p(DR + 140, -15)]); }).join(''), ops: [] });
        const bend = (deg, c1, c2, to, w0 = 92, w1 = 56) => [black(circle(...at(deg, DR + 36), w0 * 0.62)), ...tentacle(bez(at(deg, DR + 30), [c1, c2, to]), w0, w1)];
        const eyes = wipe(circle(...EL, 30) + circle(...ER, 30)), mouth = wipe(rect(DX - 70, MY - 28, DX + 70, MY + 34));
        const star = (x, y, R0, R1) => P(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R1 : R0; return [x + rr * Math.cos(a), y + rr * Math.sin(a)]; }));
        const heart = (x, y, k) => `M${r(x)} ${r(y + k)}C${r(x - k * 1.7)} ${r(y - k * 0.1)} ${r(x - k * 0.7)} ${r(y - k * 1.3)} ${r(x)} ${r(y - k * 0.4)}C${r(x + k * 0.7)} ${r(y - k * 1.3)} ${r(x + k * 1.7)} ${r(y - k * 0.1)} ${r(x)} ${r(y + k)}Z`;
        const drop = (x, y, k) => `M${r(x)} ${r(y - k * 1.6)}C${r(x + k * 0.5)} ${r(y - k * 0.6)} ${r(x + k)} ${r(y - k * 0.2)} ${r(x + k)} ${r(y + k * 0.3)}A${r(k)} ${r(k)} 0 0 1 ${r(x - k)} ${r(y + k * 0.3)}C${r(x - k)} ${r(y - k * 0.2)} ${r(x - k * 0.5)} ${r(y - k * 0.6)} ${r(x)} ${r(y - k * 1.6)}Z`;
        const brow = (x, y, w, lift, deg = 0) => line(polyline(place(arcPts(0, lift, w / 2, lift, 200, 340, 16).map(([u, v]) => [u, v - lift]), x, y, deg)), 7);
        const face = (name, cp, base, ops, extra = {}) => out.push({ name, cp, face: base, alone: true, ...extra, layers: (Array.isArray(ops[0]) || ops[0].ops ? ops : [ops]).map((o) => (Array.isArray(o) ? { ops: o } : o)) });

        // 🧐 a monocle on its right eye, its chain hanging; that brow down on it, the other up
        face('monocle', 0x1F9D0, 0x1F610, [[white(circle(...ER, 29), { fill: null }), line(circle(...ER, 29), 8),
            line(`M${r(ER[0] + 22)} ${r(ER[1] + 20)}Q${r(ER[0] + 60)} ${r(DY + 40)} ${r(ER[0] + 40)} ${r(DY + 130)}`, 5),
            brow(EL[0], EL[1] - 30, 44, 12), line(`M${r(ER[0] - 26)} ${r(ER[1] - 40)}L${r(ER[0] + 28)} ${r(ER[1] - 34)}`, 7)]]);
        // 🤨 one brow raised
        face('eyebrow', 0x1F928, 0x1F610, [brow(EL[0], EL[1] - 34, 44, 14), line(`M${r(ER[0] - 24)} ${r(ER[1] - 26)}L${r(ER[0] + 24)} ${r(ER[1] - 22)}`, 7)]);
        // 🤩 stars for eyes
        face('starstruck', 0x1F929, 0x1F600, [[eyes], [black(star(...EL, 30, 13)), black(star(...ER, 30, 13))]]);
        // 🤪 one eye wide, one small (both outlined), its tongue out
        face('zany', 0x1F92A, 0x1F61B, [[eyes], [white(circle(EL[0] - 2, EL[1], 25), { width: 7 }), black(circle(EL[0] + 4, EL[1] + 4, 10)), white(circle(ER[0] + 2, ER[1] - 10, 13), { width: 6 }), black(circle(ER[0] + 4, ER[1] - 8, 6))]]);
        // 🤫 a tentacle to its lips (its lowest arm, bent up)
        face('shush', 0x1F92B, 0x1F610, [unarm([94]), [mouth], [black(ellipse(DX, MY, 12, 9))], { front: true, only: disc, ops: bend(94, at(94, DR + 70), [DX + 6, DY + 90], [DX + 4, MY - 16], 88, 56) }]);
        // 🤬 a black bar of swearing over its mouth
        face('cursing', 0x1F92C, 0x1F620, [[mouth], [black(rect(DX - 58, MY - 20, DX + 58, MY + 24)),
            ...[-46, -36].map((x) => line(`M${DX + x} ${MY - 13}L${DX + x - 3} ${MY + 17}`, 4, { color: '#fff' })), ...[-6, 6].map((y) => line(`M${DX - 54} ${MY + y}L${DX - 28} ${MY + y}`, 4, { color: '#fff' })),
            line(`M${DX - 10} ${MY - 13}L${DX - 10} ${MY + 6}`, 5, { color: '#fff' }), { d: circle(DX - 10, MY + 15, 3.5), fill: '#fff' },
            line(polyline(arcPts(DX + 16, MY + 2, 11, 11, -60, 260)), 4, { color: '#fff' }), { d: circle(DX + 16, MY + 2, 4), fill: '#fff' },
            line(`M${DX + 34} ${MY - 12}L${DX + 50} ${MY + 14}M${DX + 50} ${MY - 12}L${DX + 34} ${MY + 14}M${DX + 30} ${MY + 1}L${DX + 54} ${MY + 1}`, 4, { color: '#fff' })]]);
        // 🤭 a tentacle over its mouth, smiling behind it; 🫢 its eyes wide; 🥱 a yawn
        const overMouth = (k) => { const deg = k > 0 ? 39 : 148, o = at(deg, DR + 90); return [unarm([deg]), { front: true, only: disc, ops: bend(deg, o, [DX + k * 70, MY + 40], [DX - k * 24, MY], 92, 60) }]; };
        face('giggle', 0x1F92D, 0x1F60A, [[mouth], ...overMouth(1)]);
        face('gasp', 0x1FAE2, 0x1F62E, [[mouth], ...overMouth(1)]);
        face('yawn', 0x1F971, 0x1F62A, overMouth(-1));
        {   // 🤮 sick, pouring out and splashing (white, outlined, bits in it)
            const stream = `M${DX - 20} ${MY}Q${DX} ${MY - 10} ${DX + 20} ${MY}L${DX + 34} ${DY + 160}L${DX - 34} ${DY + 160}Z`;
            const splash = [stream, ellipse(DX, DY + 172, 112, 22), `M${DX - 70} ${DY + 166}Q${DX - 96} ${DY + 130} ${DX - 120} ${DY + 124}Q${DX - 94} ${DY + 150} ${DX - 40} ${DY + 160}Z`,
                `M${DX + 70} ${DY + 166}Q${DX + 96} ${DY + 128} ${DX + 122} ${DY + 120}Q${DX + 96} ${DY + 150} ${DX + 40} ${DY + 160}Z`];
            face('vomit', 0x1F92E, 0x1F616, [[mouth], { front: true, ops: [...splash.map((d) => line(d, 2 * LINE)), ...splash.map((d) => ({ d, fill: '#fff' })),
                black(ellipse(DX, MY + 2, 28, 16)), ...[[-8, 96], [10, 124], [-14, 146], [30, 174], [-46, 170]].map(([x, y]) => black(circle(DX + x, DY + y, 5)))] },
                [white(circle(DX - 146, DY + 104, 10), { width: 6 }), white(circle(DX + 150, DY + 98, 12), { width: 6 }), white(circle(DX - 112, DY + 88, 7), { width: 5 }), white(circle(DX + 116, DY + 80, 8), { width: 5 })]]);
        }
        // 🤯 the top of its head shattered off, blown up in a cloud
        {
            const puffs = [[-84, -122, 30], [-50, -136, 38], [-12, -148, 42], [30, -146, 40], [68, -132, 36], [96, -114, 28], [-30, -184, 34], [16, -192, 38], [58, -176, 30], [-70, -166, 26]].map(([x, y, rr]) => [DX + x, DY + y, rr]);
            // (the top of its head broken off along a jagged line, shards flying)
            const zy = DY - 76, zx = Math.sqrt((DR + 14) ** 2 - (zy - DY) ** 2), zig = Array.from({ length: 11 }, (_, i) => [DX - zx + i * 2 * zx / 10, zy + (i % 2 ? -10 : 8)]);
            const cap = P([...zig, ...arcPts(DX, DY, DR + 14, DR + 14, Math.atan2(zy - DY, zx) * 180 / Math.PI, Math.atan2(zy - DY, -zx) * 180 / Math.PI, 24)]);
            const shard = (x, y, deg) => white(P(place([[-9, 8], [10, 6], [0, -12]], x, y, deg)), { width: 6 });
            face('mindblown', 0x1F92F, 0x1F632, [{ front: true, ops: [{ d: cap, fill: '#fff' }, line(polyline(zig), 8)] },
                { front: true, ops: [...puffs.map(([x, y, rr]) => line(circle(x, y, rr), 2 * LINE)), ...puffs.map(([x, y, rr]) => ({ d: circle(x, y, rr), fill: '#fff' })),
                    shard(DX - 132, DY - 92, 20), shard(DX + 136, DY - 86, -30), shard(DX - 118, DY - 200, -10), shard(DX + 122, DY - 196, 40)] }]);
        }
        // 🥰 hearts round it
        face('hearts', 0x1F970, 0x1F60A, [[white(heart(DX - 118, DY - 92, 26), { width: 8 }), white(heart(DX + 126, DY - 70, 22), { width: 8 }), white(heart(DX - 140, DY + 34, 20), { width: 8 })]]);
        // 🥲 smiling, a tear
        face('tear', 0x1F972, 0x1F60A, [[white(drop(ER[0] + 14, ER[1] + 40, 11), { width: 6 })]]);
        // 🥳 a party hat and a blower
        {
            const a0 = 222 * Math.PI / 180, a1 = 266 * Math.PI / 180, b0 = [DX + (DR - 6) * Math.cos(a0), DY + (DR - 6) * Math.sin(a0)], b1 = [DX + (DR - 6) * Math.cos(a1), DY + (DR - 6) * Math.sin(a1)], tip = [DX - 120, DY - 250];
            const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
            const band = (t0, t1) => P([m(b0, tip, t0), m(b0, tip, t1), m(b1, tip, t1), m(b1, tip, t0)]);
            const horn = [[DX + 36, MY + 2], [DX + 150, MY + 50], [DX + 150, MY + 94], [DX + 30, MY + 22]];
            face('party', 0x1F973, 0x1F60A, [[white(P([b0, tip, b1])), black(band(0.3, 0.45)), black(band(0.62, 0.76)), white(circle(...tip, 18))],
                [white(P(horn)), black(P([m(horn[0], horn[1], 0.45), m(horn[0], horn[1], 0.6), m(horn[3], horn[2], 0.6), m(horn[3], horn[2], 0.45)])), white(ellipse(DX + 156, MY + 72, 14, 28))]]);
        }
        // 🥴 woozy: one eye drooping shut, one wide, a wavy mouth
        face('woozy', 0x1F974, 0x1F610, [[eyes, mouth], [line(polyline(arcPts(EL[0], EL[1] - 8, 20, 14, 20, 160, 16)), 8), black(circle(ER[0], ER[1] - 6, 19)),
            line(polyline(Array.from({ length: 41 }, (_, i) => [DX - 52 + i * 2.6, MY + 4 + 9 * Math.sin(i / 40 * Math.PI * 3)])), 8)]]);
        // 🥵 hot: dripping with sweat, brows up
        face('hot', 0x1F975, 0x1F62B, [[line(`M${EL[0] - 26} ${EL[1] - 30}L${EL[0] + 18} ${EL[1] - 44}M${ER[0] + 26} ${ER[1] - 30}L${ER[0] - 18} ${ER[1] - 44}`, 7), white(drop(DX - 80, DY - 10, 12), { width: 6 }), white(drop(DX + 82, DY + 4, 12), { width: 6 }), white(drop(DX + 66, DY - 66, 10), { width: 6 })]]);
        {   // 🥶 frozen: white icicles off its face (their white its face's), black ones off its arms
            const ice = [[64, 40], [80, 58], [96, 46], [112, 56], [126, 36]].map(([a, len]) => { const x = DX + DR * Math.cos(a * Math.PI / 180), y = DY + DR * Math.sin(a * Math.PI / 180), w = 11;
                return { fill: P([[x - w, y - 12], [x + w, y - 12], [x + w, y], [x, y + len], [x - w, y]]), edge: polyline([[x - w, y - 2], [x, y + len], [x + w, y - 2]]) }; });
            const hang = [[72, 392], [116, 394], [160, 396], [560, 464], [608, 468], [654, 470], [118, 548], [166, 530], [532, 548], [578, 568]];
            face('cold', 0x1F976, 0x1F62C, [[...ice.map((i) => ({ d: i.fill, fill: '#fff' })), ...ice.map((i) => line(i.edge, 7))],
                { plain: true, sun: true, ops: hang.map(([x, y], i) => black(P([[x - 11, y - 10], [x + 11, y - 10], [x, y + 30 + (i % 3) * 8]]))) }]);
        }
        // 🥸 a disguise: glasses, a big nose, a tall moustache (no lip), bushy brows
        face('disguise', 0x1F978, 0x1F642, [[mouth], [line(circle(...EL, 27), 7), line(circle(...ER, 27), 7), line(`M${EL[0] + 27} ${EL[1]}L${ER[0] - 27} ${ER[1]}`, 7),
            black(rect(EL[0] - 28, EL[1] - 50, EL[0] + 26, EL[1] - 36)), black(rect(ER[0] - 26, ER[1] - 50, ER[0] + 28, ER[1] - 36))],
            [white(circle(DX, DY + 10, 22), { width: 7 })],
            [black(`M${DX} ${DY + 26}Q${DX - 34} ${DY + 18} ${DX - 62} ${DY + 50}Q${DX - 40} ${DY + 68} ${DX} ${DY + 52}Q${DX + 40} ${DY + 68} ${DX + 62} ${DY + 50}Q${DX + 34} ${DY + 18} ${DX} ${DY + 26}Z`)]]);
        // 🥺 pleading: big eyes, two shines in each, brows up, a small frown
        face('pleading', 0x1F97A, 0x1F641, [[wipe(circle(...EL, 40) + circle(...ER, 40)), mouth], [line(polyline(arcPts(DX, MY + 18, 20, 13, 205, 335, 16)), 7), black(circle(EL[0], EL[1] + 4, 32)), black(circle(ER[0], ER[1] + 4, 32)),
            { d: circle(EL[0] - 10, EL[1] - 6, 11) + circle(ER[0] - 10, ER[1] - 6, 11) + circle(EL[0] + 11, EL[1] + 15, 5) + circle(ER[0] + 11, ER[1] + 15, 5), fill: '#fff' },
            line(`M${EL[0] - 28} ${EL[1] - 40}L${EL[0] + 18} ${EL[1] - 54}M${ER[0] + 28} ${ER[1] - 40}L${ER[0] - 18} ${ER[1] - 54}`, 7)]]);
        // 🫠 melting
        {   // 🫠 melting: its face running down off its chin in drips, each with a round drop at its end
            const a0 = 148, a1 = 32, at = (a) => [DX + DR * Math.cos(a * Math.PI / 180), DY + DR * Math.sin(a * Math.PI / 180)];
            const y0 = DY + DR + 26, drips = [[-70, 34, 40], [-22, 84, 44], [30, 56, 40], [76, 24, 32]];
            let d = `M${r(at(a0)[0])} ${r(at(a0)[1])}Q${r(DX - DR - 10)} ${r(y0 - 6)} ${DX - 92} ${y0}`;
            for (const [x, len, w] of drips) {
                const xl = DX + x - w / 2, xr = DX + x + w / 2, yb = y0 + len;
                d += `Q${xl - 4} ${y0} ${xl + 2} ${y0 + 12}L${xl + 6} ${yb}A${w / 2 - 1} ${w / 2 + 2} 0 1 0 ${xr - 6} ${yb}L${xr - 2} ${y0 + 12}Q${xr + 4} ${y0} ${xr + 6} ${y0}`;
            }
            const edge = d + `Q${r(DX + DR + 10)} ${r(y0 - 6)} ${r(at(a1)[0])} ${r(at(a1)[1])}`;
            const fill = edge + polyline(arcPts(DX, DY, DR - 6, DR - 6, a1, a0, 24)).replace('M', 'L') + 'Z';
            // and its arms running too: drops hanging off their undersides
            const drips2 = [[72, 392, 34], [118, 394, 52], [160, 396, 26], [560, 464, 44], [610, 468, 30], [654, 470, 50], [118, 548, 40], [168, 530, 28], [532, 548, 30], [578, 568, 46]];
            face('melting', 0x1FAE0, 0x1F642, [{ front: true, ops: [{ d: fill, fill: '#fff' }, line(edge, 8)] },
                { plain: true, sun: true, ops: drips2.flatMap(([x, y, len]) => [black(`M${x - 18} ${y - 12}Q${x - 9} ${y + 2} ${x - 9} ${y + len * 0.6}L${x - 10} ${y + len}L${x + 10} ${y + len}L${x + 9} ${y + len * 0.6}Q${x + 9} ${y + 2} ${x + 18} ${y - 12}Z`), black(circle(x, y + len, 14))]) }]);
        }
        // 🫡 a salute, a tentacle at its brow
        {   // (its arm in front of the sun but behind the white of its face, only its tip over its brow, above its eyes; the arm
            // laid after its tip, so nothing cuts across it)
            const pts = bez(at(345, DR + 30), [[DX + 156, DY - 46], [DX + 120, DY - 112], [DX - 34, DY - 84]]), n = pts.length;
            const k = pts.findIndex((p) => Math.hypot(p[0] - DX, p[1] - DY) < DR + 4), w = (i) => 92 + (50 - 92) * i / (n - 1);
            face('salute', 0x1FAE1, 0x1F642, [unarm([345]), { front: true, only: disc, ops: tentacle(pts.slice(k), w(k), 50) },
                { front: true, outside: disc, ops: [black(circle(...at(345, DR + 36), 57)), ...tentacle(pts, 92, 50)] }]);
        }
        // 🫣 peeking between its fingers
        // (two tentacles up over its face, its right eye peeking out between them)
        face('peeking', 0x1FAE3, 0x1F610, [unarm([124, 63]), [mouth], { front: true, only: disc, ops: [...bend(124, at(124, DR + 70), [DX - 60, DY + 40], [DX - 34, DY - 62], 92, 60),
            ...bend(63, at(63, DR + 70), [DX + 100, DY + 40], [DX + 92, DY - 54], 84, 52)] }], { tail: catTail(bez([334, 470], [[316, 600], [236, 700], [130, 640]])) });

        // 🫤 its mouth askew
        face('diagonal', 0x1FAE4, 0x1F610, [[mouth], [line(`M${DX - 46} ${MY + 12}L${DX + 46} ${MY - 10}`, 9)]]);
        // 🫥 dotted: the sun only its outline, its face dashed, its eyes and mouth dotted
        face('dotted', 0x1FAE5, 0x1F610, [{ hollow: LINE, ops: [] }, [eyes, mouth], [...Array.from({ length: 16 }, (_, i) => line(polyline(arcPts(DX, DY, DR - 13, DR - 13, i * 22.5 + 4, i * 22.5 + 14, 6)), 6)),
            ...[EL, ER].flatMap(([x, y]) => Array.from({ length: 6 }, (_, i) => black(circle(x + 15 * Math.cos(i * Math.PI / 3), y + 15 * Math.sin(i * Math.PI / 3), 4)))),
            ...[-36, -12, 12, 36].map((x) => line(`M${DX + x - 6} ${MY}L${DX + x + 6} ${MY}`, 7))]], { ring: false });
        // 🫨 shaking
        face('shaking', 0x1FAE8, 0x1F632, [[line(polyline(arcPts(DX, DY, DR - 16, DR - 16, 150, 210, 16)), 6), line(polyline(arcPts(DX, DY, DR - 16, DR - 16, -30, 30, 16)), 6),
            line(polyline(arcPts(DX, DY, DR - 30, DR - 30, 160, 200, 12)), 6), line(polyline(arcPts(DX, DY, DR - 30, DR - 30, -20, 20, 12)), 6)]]);
        // 🫩 bags under its eyes
        face('tired', 0x1FAE9, 0x1F610, [[...[EL, ER].flatMap(([x, y]) => [line(polyline(arcPts(x, y + 4, 22, 18, 30, 150, 16)), 5), line(polyline(arcPts(x, y + 8, 24, 26, 40, 140, 16)), 5)])]]);
    }
    return out;
}

// The cat: a tail behind, out between its lower left arms and curled up at its side, white with a black band by its tip. (Its ears
// are 😺's, as build/claudefont.mjs set them on the sun: LIB.ears.)
export function catTail(pts = bez([214, 590], [[170, 660], [56, 690], [40, 560]])) {
    const L = length(pts), w = 32;
    return { under: true, ops: [
        line(polyline(pts), w + 2 * LINE, { cap: 'round' }),
        line(polyline(cut(pts, 0, L - 50)), w, { cap: 'butt', color: '#fff' }),
        line(polyline(cut(pts, L - 30 + w / 2, L)), w, { cap: 'round', color: '#fff' }),
    ] };
}
// And a collar with a bell, round the bottom of its face (not where a costume says `collar: false`).
export function catCollar(SUN) {
    const { DX, DY, DR } = geometry(SUN), R = DR + 6, bx = DX, by = DY + R + 24;
    const band = polyline(arcPts(DX, DY, R, R, 48, 132));
    return { ops: [line(band, 7 + 12, { cap: 'round' }), line(band, 7, { cap: 'round', color: '#fff' }),
        white(circle(bx, by, 22)), line(`M${r(bx - 21)} ${r(by - 5)}L${r(bx + 21)} ${r(by - 5)}`, 6), black(circle(bx, by + 8, 5)), line(`M${r(bx)} ${r(by + 8)}L${r(bx)} ${r(by + 20)}`, 5)] };
}
export const EAR_LINE = 8;   // the ears' sides, about Symbola's

// In the page: rasterising those layers and laying them on a glyph (a mask of its ink, 1 black, the sun's pixels).
export function pageLib({ SUN, GAP, PARTS, EAR_LINE }) {
    const W = SUN.w, H = SUN.h, [x0, y0, x1, y1] = SUN.disc, DX = (x0 + x1) / 2, DY = (y0 + y1) / 2, DR = (x1 - x0) / 2;
    const R = new Float32Array(W * H); for (let i = 0; i < W * H; i++) R[i] = Math.hypot(i % W + 0.5 - DX, Math.floor(i / W) + 0.5 - DY);
    // Symbola's glyph (or some of its outlines), its box's middle at (x, y), size pixels across its longer side.
    const symPath = (op) => {
        const p = PARTS[op.sym], idx = op.only || p.c.map((_, i) => i);
        const a = Math.min(...idx.map((i) => p.boxes[i][0])), b = Math.min(...idx.map((i) => p.boxes[i][1]));
        const c = Math.max(...idx.map((i) => p.boxes[i][2])), d = Math.max(...idx.map((i) => p.boxes[i][3]));
        const k = op.size / Math.max(c - a, d - b), m = new DOMMatrix().translate(op.x, op.y).rotate(op.rot || 0).scale(k, -k).translate(-(a + c) / 2, -(b + d) / 2);
        const path = new Path2D(); for (const i of idx) path.addPath(new Path2D(p.c[i]), m);
        return path;
    };
    const raster = (ops) => {
        const c = new OffscreenCanvas(W, H), g = c.getContext('2d');
        for (const op of ops) {
            const path = op.sym ? symPath(op) : new Path2D(op.d);
            if (op.fill) { g.fillStyle = op.fill; g.fill(path, op.rule || 'nonzero'); }
            if (op.stroke) { g.strokeStyle = op.color || op.stroke; g.lineWidth = op.width; g.lineCap = op.cap || 'round'; g.lineJoin = op.join || 'round'; g.stroke(path); }
        }
        const d = g.getImageData(0, 0, W, H).data, paint = new Uint8Array(W * H), ink = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) { paint[i] = d[i * 4 + 3] > 127 ? 1 : 0; ink[i] = paint[i] && d[i * 4] < 128 ? 1 : 0; }
        return { paint, ink };
    };
    const enclosed = (m) => {   // m and everything it encloses
        const reach = new Uint8Array(W * H), st = [];
        const seed = (i) => { if (!m[i] && !reach[i]) { reach[i] = 1; st.push(i); } };
        for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
        for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
        while (st.length) { const i = st.pop(), x = i % W; if (x > 0) seed(i - 1); if (x < W - 1) seed(i + 1); if (i >= W) seed(i - W); if (i < W * H - W) seed(i + W); }
        const o = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) o[i] = reach[i] ? 0 : 1; return o;
    };
    const grow = (m, rad) => {   // dilated by a disc of radius rad
        const o = new Uint8Array(W * H), off = [];
        for (let v = -rad; v <= rad; v++) for (let u = -rad; u <= rad; u++) if (u * u + v * v <= rad * rad) off.push([u, v]);
        for (let i = 0; i < W * H; i++) if (m[i]) { const x = i % W, y = (i - x) / W; for (const [u, v] of off) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < W && Y < H) o[Y * W + X] = 1; } }
        return o;
    };
    // On top: white where it's drawn (and, unless `open`, all its outline encloses) and GAP round that, then its ink.
    // (With `hollow`, the sun is first left only as its outline, that thick; with `plain`, its ink is just added, no
    // white round it. With `erase`, nothing of the glyph in that outline is left first; with `only`, the white round it is cleared only
    // inside that outline. With `hide`, nothing of the glyph above that row is left; with `keep`, nothing of its `arms` (their angles) but
    // what's inside it.) Under: its ink only where the glyph isn't, nor within
    // GAP of it (nor in what it encloses).
    const lay = (B, layer) => {
        const { paint, ink } = raster(layer.ops), o = new Uint8Array(W * H);
        if (layer.under) {
            if (layer.keep) {
                const k = raster([{ d: layer.keep, fill: '#000' }]).paint;
                const arm = (i) => R[i] > DR + 2 && layer.arms.some((a) => Math.abs(((Math.atan2(Math.floor(i / W) + 0.5 - DY, i % W + 0.5 - DX) * 180 / Math.PI - a + 540) % 360) - 180) < 16);
                B = B.map((b, i) => (b && (k[i] || !arm(i)) ? 1 : 0));
            }
            const near = grow(enclosed(B), GAP); for (let i = 0; i < W * H; i++) o[i] = B[i] || (ink[i] && !near[i]) ? 1 : 0; return o;
        }
        if (layer.hollow) { const F = enclosed(B); B = B.map((b, i) => (b || (F[i] && R[i] > DR + 2) ? 1 : 0)); const off = grow(B.map((b) => 1 - b), layer.hollow); B = B.map((b, i) => (b && (R[i] <= DR || off[i]) ? 1 : 0)); }
        if (layer.plain) { for (let i = 0; i < W * H; i++) o[i] = B[i] || ink[i] ? 1 : 0; return o; }
        if (layer.erase) { const e = raster([{ d: layer.erase, fill: '#000' }]).paint; B = B.map((b, i) => (b && !e[i] ? 1 : 0)); }
        const S = grow(layer.open ? paint : enclosed(paint), GAP);
        if (layer.outside) { const k = raster([{ d: layer.outside, fill: '#000' }]).paint; for (let i = 0; i < W * H; i++) if (k[i]) { S[i] = 0; ink[i] = 0; } }
        if (layer.only) { const k = raster([{ d: layer.only, fill: '#000' }]).paint; if (layer.onlyMask) { const e = grow(layer.onlyMask, GAP + 4); for (let i = 0; i < W * H; i++) k[i] |= e[i]; } if (layer.onlyAlso) { const e = grow(raster(layer.onlyAlso).paint, GAP + 4); for (let i = 0; i < W * H; i++) k[i] |= e[i]; } for (let i = 0; i < W * H; i++) S[i] &= k[i]; }
        for (let i = 0; i < W * H; i++) o[i] = (B[i] && !S[i] && !(layer.hide && i < layer.hide * W)) || ink[i] ? 1 : 0;
        return o;
    };
    // A face alone: its disc and a ring round it (ringed as Symbola's are, about), the layers laid on that, then the
    // whole of it scaled up to fill the glyph (smoothly, then cut at half grey, so its edges stay round).
    const alone = (B, layers, ring = true) => {
        const RING = 12;
        let A = B.map((b, i) => (R[i] <= DR ? b : ring && R[i] <= DR + RING ? 1 : 0));
        for (const l of layers) if (!l.sun) A = lay(A, l);   // (not what's only on the sun's arms)
        let x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (let i = 0; i < W * H; i++) if (A[i]) { const x = i % W, y = (i - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const src = new OffscreenCanvas(W, H), sg = src.getContext('2d'), im = sg.createImageData(W, H);
        for (let i = 0; i < W * H; i++) { const v = A[i] ? 0 : 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
        sg.putImageData(im, 0, 0);
        const k = Math.min(W * 0.92 / (x1 - x0 + 1), H * 0.92 / (y1 - y0 + 1)), c = new OffscreenCanvas(W, H), g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(src, x0, y0, x1 - x0 + 1, y1 - y0 + 1, (W - (x1 - x0 + 1) * k) / 2, (H - (y1 - y0 + 1) * k) / 2, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k);
        const d = g.getImageData(0, 0, W, H).data, o = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) o[i] = d[i * 4] < 128 ? 1 : 0;
        return png(o);
    };
    // The cat's ears: 😺's (what lay outside its ring on the sun), as triangles: each one's tip, and the outer edges of
    // its two sides where they meet the ring, its sides carried on straight to the face, so that the white inside
    // each ear runs into the face's white in a triangle (Wendy); white inside, its two sides black, GAP round it.
    const ears = (B, { ink: E, ringOut }) => {
        const paint = new Uint8Array(W * H), ink = new Uint8Array(W * H);
        const c = new OffscreenCanvas(W, H), g = c.getContext('2d');
        for (const left of [true, false]) {
            let tip = null, a0 = null, a1 = null;
            const ang = (x, y) => Math.atan2(y - DY, x - DX);
            for (let i = 0; i < W * H; i++) {
                const x = i % W, y = (i - x) / W; if (!E[i] || (x < DX) !== left) continue;
                if (!tip || y < tip[1]) tip = [x + 0.5, y + 0.5];
                if (R[i] < ringOut + 3 || R[i] > ringOut + 7) continue;
                const a = ang(x + 0.5, y + 0.5); if (!a0 || a < a0[0]) a0 = [a, x + 0.5, y + 0.5]; if (!a1 || a > a1[0]) a1 = [a, x + 0.5, y + 0.5];
            }
            const meet = ([px, py], [qx, qy], rr) => {   // where tip → base first meets the circle rr round the disc's centre
                const ux = qx - px, uy = qy - py, fx = px - DX, fy = py - DY, A = ux * ux + uy * uy, Bq = 2 * (fx * ux + fy * uy), C = fx * fx + fy * fy - rr * rr;
                const t = (-Bq - Math.sqrt(Math.max(0, Bq * Bq - 4 * A * C))) / (2 * A); return [px + t * ux, py + t * uy];
            };
            const A = meet(tip, [a0[1], a0[2]], DR - 2), Bp = meet(tip, [a1[1], a1[2]], DR - 2);
            g.fillStyle = '#fff'; g.beginPath(); g.moveTo(...tip); g.lineTo(...A); g.lineTo(...Bp); g.closePath(); g.fill();
            // its sides, inside its outline (so the ear keeps its size), meeting in a point at the tip
            g.save(); g.beginPath(); g.moveTo(...tip); g.lineTo(...A); g.lineTo(...Bp); g.closePath(); g.clip();
            g.strokeStyle = '#000'; g.lineWidth = 2 * EAR_LINE; g.lineJoin = 'miter'; g.miterLimit = 20;
            g.beginPath(); g.moveTo(...A); g.lineTo(...tip); g.lineTo(...Bp); g.stroke(); g.restore();
        }
        const d = g.getImageData(0, 0, W, H).data;
        for (let i = 0; i < W * H; i++) { paint[i] = d[i * 4 + 3] > 127 ? 1 : 0; ink[i] = paint[i] && d[i * 4] < 128 && R[i] > DR ? 1 : 0; }
        const S = grow(paint, GAP), o = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i++) o[i] = (B[i] && !(S[i] && (R[i] > DR - 2 || paint[i]))) || ink[i] ? 1 : 0;
        return o;
    };
    const png = (B) => {
        const c = new OffscreenCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H);
        for (let i = 0; i < W * H; i++) { im.data[i * 4 + 3] = 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = B[i] ? 0 : 255; }
        g.putImageData(im, 0, 0);
        return c.convertToBlob({ type: 'image/png' }).then((b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }));
    };
    return { raster, enclosed, grow, lay, ears, png, alone };
}
