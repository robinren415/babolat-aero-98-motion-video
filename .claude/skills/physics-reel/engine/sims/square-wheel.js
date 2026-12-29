// square-wheel: a wagon with a goldfish bowl on two square wheels. On a flat road it bangs along, on a road of humps made for
// it the same wheels glide. Then other wheels, each on its own road (5, 6, 8 sides, round = flat), one that gets stuck (3 sides)
// and a heart that doesn't. The roads are worked out from the wheels: a wheel r(angle) keeps its axle level if the road is
// dx = r dangle, depth = r (for a polygon that gives upside-down catenaries). Nothing is keyframed but the hops in between.
import { RNG } from '../core/rng.js';
import { rgba, mix, shade, clamp, lerp, ease, canvas, fitFont, extruded } from '../core/gfx.js';

const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, atan, atan2, asin, sinh, cosh, asinh, tan, sqrt, floor, round, PI, exp } = Math;
const sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---------- wheels: r(p) = distance from the axle to the rim, p counted from the point that stands on the road, towards the way ahead ----------
function polygonWheel(n, a) {
  const s = TAU / n, w = 2 * a * asinh(tan(PI / n));
  return { n, a, R: a / cos(PI / n), w, turn: w * n, r: (p) => a / cos(p - s * round(p / s)),
    at: (x) => { const k = round(x / w), u = x - k * w; return { d: a * cosh(u / a), th: k * s + atan(sinh(u / a)) }; } };
}
const roundWheel = (a) => ({ n: 0, a, R: a, w: TAU * a / 8, turn: TAU * a, r: () => a, at: (x) => ({ d: a, th: x / a }) });
// a heart = a square standing on its tip + two half circles; the axle sits c (of half the diagonal d) above the middle of the square
function heartWheel(d, c) {
  const P = [], N = 1600, q = Math.SQRT1_2, add = (x, y) => P.push([atan2(x, y + c), hypot(x, y + c)]);
  for (let i = 0; i < N; i++) add(i / N, 1 - i / N);
  for (let i = 0; i <= N; i++) { const u = PI / 4 - PI * i / N; add(0.5 + q * cos(u), -0.5 + q * sin(u)); }
  const r = (p) => { p = abs(p % TAU); if (p > PI) p = TAU - p; let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][0] <= p) lo = m; else hi = m; } const f = clamp((p - P[lo][0]) / (P[hi][0] - P[lo][0] || 1)); return d * lerp(P[lo][1], P[hi][1], f); };
  return { ...tableWheel(r), heart: true, corners: [0, atan2(1, c), PI, TAU - atan2(1, c)] };
}
function tableWheel(r, n = 7200) {
  const X = new Float64Array(n + 1), D = new Float64Array(n + 1), h = TAU / n; let R = 0; D[0] = r(0);
  for (let i = 1; i <= n; i++) { D[i] = r(i * h); X[i] = X[i - 1] + h * (D[i - 1] + 4 * r((i - 0.5) * h) + D[i]) / 6; R = max(R, D[i]); }
  const turn = X[n];
  return { n: 1, a: turn / TAU, R, w: turn, turn, r, at: (x) => { const k = floor(x / turn), u = x - k * turn; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (X[m] <= u) lo = m; else hi = m; } const f = (u - X[lo]) / (X[hi] - X[lo] || 1); return { d: lerp(D[lo], D[hi], f), th: (lo + f) * h + k * TAU }; } };
}

export function create({ preset, W, H, fps }) {
  const P = preset.sim || {}, pal = preset.palette || {}, rng = RNG(preset.seed ?? 1), fx = rng.fork(5), K = W / 1080;
  const BEAT = 60 / (P.bpm ?? 180), BAR = 3 * BEAT, T1 = P.bumps ?? 4, L = P.base ?? 506, Y0 = P.axle ?? 1012, HOP = P.hop ?? 0.5, D = P.length ?? 22;
  const N = round(D * fps), DT = 1 / fps;

  // ---------- the ride: which wheel on which road from when to when ----------
  const sq = polygonWheel(4, P.inner ?? 110), side = 2 * sq.a, flatLevel = sq.R;
  // the square's own road: flat up to x = 0, humps after it. On the flat it tips over its corners, the axle draws arcs
  const squareRoad = { ...sq, road: (x) => (x < 0 ? flatLevel : sq.at(x - sq.w / 2).d), pose: (x) => { if (x >= 0) { const q = sq.at(x - sq.w / 2); return { y: 0, th: q.th + PI / 2 }; } const k = round(-x / side), u = x + k * side; return { y: sq.R - sqrt(sq.R * sq.R - u * u), th: PI / 4 - k * PI / 2 + asin(u / sq.R) }; } };
  const own = (w) => ({ ...w, road: (x) => w.at(x).d, pose: (x) => ({ y: 0, th: w.at(x).th }) });
  const list = [
    { w: squareRoad, t0: 0, v: sq.w / BEAT },
    { w: own(polygonWheel(5, P.five ?? 118)), t0: T1 + 4 * BAR, v: 640 },
    { w: own(polygonWheel(6, P.six ?? 123)), t0: T1 + 6 * BAR, v: 700 },
    { w: own(polygonWheel(8, P.eight ?? 128)), t0: T1 + 8 * BAR, v: 760 },
    { w: own(roundWheel(P.round ?? 134)), t0: T1 + 9 * BAR, v: 840 },
    { w: own(polygonWheel(3, L / 2 / (2 * asinh(tan(PI / 3))))), t0: T1 + 11 * BAR, v: 760, stuck: true }, // two humps between the axles, so both wheels stand and get stuck alike
    { w: own(heartWheel(P.heart ?? 118, P.heartAxle ?? 0.2)), t0: T1 + 11 * BAR + (P.pause ?? 2.5), v: 0 },
  ];
  list[6].v = list[6].w.turn / BAR; // the heart turns once a bar
  const tri = list[5], climax = list[6].t0;
  // the triangle: how far it gets before its corner digs into the next hump (worked out, not chosen)
  tri.jam = (() => { const w = tri.w, p = PI / 3; for (let x = 0; x < w.w / 2; x += 0.05) { const th = w.at(x).th, px = w.R * sin(p - th), py = w.R * cos(p - th); if (py > w.at(x + px).d + 0.02) return x; } return w.w / 2; })();

  const events = [], ev = (t, type, o = {}) => { if (t >= 0 && t < D) events.push({ t, type, x: 0.5, v: 1, ...o }); };
  // way of the front axle, frame by frame (world px). On the flat it is slower uphill (over the corner) and faster downhill
  const SUB = 8, F = []; // F[i] = everything about frame i
  const vBase = (t) => lerp(P.slow ?? 400, list[0].v, sm(t / T1));
  { // backwards from the first hump, so that a corner stands exactly on the edge when the tune starts
    const xs = []; let x = 0; for (let i = round(T1 * fps) * SUB; i >= 0; i--) { const t = i * DT / SUB; if (i % SUB === 0) xs[i / SUB] = x; const up = (squareRoad.pose(x).y + squareRoad.pose(x - L).y) / 2 / (sq.R - sq.a); x -= vBase(t) * (0.62 + 0.76 * up) * DT / SUB; }
    for (let i = 0; i <= round(T1 * fps); i++) F[i] = { xf: xs[i] };
  }
  const secAt = (t) => { let k = 0; while (k < list.length - 1 && t >= list[k + 1].t0 - 1e-6) k++; return k; };
  { let x = 0; for (let i = round(T1 * fps) + 1; i <= N; i++) { const t = i * DT, k = secAt(t - DT / 2), S = list[k], next = list[k + 1], into = next ? clamp((t - (next.t0 - HOP)) / HOP) : 0;
      let v = into > 0 ? lerp(S.stuck ? 0 : S.v, next.v, sm(into)) : S.v; if (t > D - HOP) v = lerp(S.v, vBase(0) * 0.9, sm((t - D + HOP) / HOP));
      if (S.stuck && into <= 0) { x = S.x0 + jamWay(t - S.t0); } else x += v * DT;
      if (next && t >= next.t0 - 1e-6 && next.x0 == null) next.x0 = x; if (S.t0 > 0 && S.x0 == null) S.x0 = x;
      F[i] = { xf: x }; } }
  // stuck: runs in, bangs, falls back, tries twice more
  function jamWay(s) { const J = tri.jam; if (s < 0.07) return J * sm(s / 0.07); let x = J - 10 * sin(min(1, (s - 0.07) / 0.3) * PI) * exp(-(s - 0.07) * 3); for (const [a, b] of [[0.62, 24], [1.22, 15]]) { if (s > a) { const q = (s - a) / 0.34; x -= b * (q < 1 ? sin(min(1, q * 1.25) * PI / 2) * (q > 0.8 ? 1 - ((q - 0.8) / 0.2) ** 2 : 1) : 0); } } return x; }
  list[0].x0 = 0;

  // ---------- poses: every frame of the wagon ----------
  const wheelPose = (k, xw) => { const S = list[k]; return S.w.pose(xw - S.x0); };
  const start = { f: wheelPose(0, F[0].xf), r: wheelPose(0, F[0].xf - L) };
  for (let i = 0; i <= N; i++) {
    const t = i * DT, k = secAt(t + 1e-6), S = list[k], next = list[k + 1], f = F[i]; f.t = t; f.k = k; f.m = 0; f.h = 0; f.k2 = k;
    const tn = next ? next.t0 : D, into = clamp((t - (tn - HOP)) / HOP);
    const a = wheelPose(k, f.xf), b = wheelPose(k, f.xf - L); f.yf = a.y; f.thf = a.th; f.yr = b.y; f.thr = b.th;
    if (into > 0 && into < 1 && i < N) { // in the air: the wheels change, the road under them changes too
      const i0 = round((tn - HOP) * fps), i1 = round(tn * fps), k2 = next ? k + 1 : 0, A = [wheelPose(k, F[i0].xf), wheelPose(k, F[i0].xf - L)], B = next ? [wheelPose(k2, F[i1].xf), wheelPose(k2, F[i1].xf - L)] : [start.f, start.r];
      const spin = (from, to) => { let q = to; while (q - from < PI * 0.9) q += TAU; while (q - from > PI * 2.9) q -= TAU; return lerp(from, q, into); };
      f.thf = spin(A[0].th, B[0].th); f.thr = spin(A[1].th, B[1].th); f.yf = lerp(A[0].y, B[0].y, into); f.yr = lerp(A[1].y, B[1].y, into);
      f.k2 = k2; f.m = sm((into - 0.12) / 0.62); f.h = 4 * (P.hopHeight ?? 128) * into * (1 - into); f.into = into;
    }
    f.pitch = atan2(f.yf - f.yr, L); f.y = (f.yf + f.yr) / 2 - f.h; f.x = f.xf - L / 2;
  }
  // slaps on the flat, corners in the valleys, landings: the events
  const slaps = [];
  for (let i = 1; i <= N; i++) for (const w of [0, 1]) { const x0 = F[i - 1].xf - w * L, x1 = F[i].xf - w * L; if (F[i].k !== 0 || F[i].h > 0) continue;
      const q0 = floor((x0 + side / 2) / side), q1 = floor((x1 + side / 2) / side); if (q1 > q0 && x1 < side / 2 && x0 < 0) { const f = (q1 * side - side / 2 - x0) / (x1 - x0), t = (i - 1 + f) * DT; if (t > 0.02) slaps.push({ t, w, v: clamp((x1 - x0) * fps / 600, 0.5, 1) }); } }
  slaps.unshift({ t: 0.005, w: 2, v: 1 });
  for (const s of slaps) { const x = s.w === 1 ? 0.3 : 0.7; ev(s.t, 'slap', { x, v: s.v }); for (let j = 0; j < 3; j++) ev(s.t + 0.035 + j * 0.042 + fx() * 0.02, 'rattle', { x: 0.3 + 0.4 * fx(), v: s.v * (0.9 - j * 0.22) }); ev(s.t + 0.05, 'slosh', { x: 0.5, v: s.v }); }
  for (let k = 1; k < list.length; k++) { const S = list[k]; ev(S.t0 - HOP, 'hop', { v: 1, p: k }); ev(S.t0, S.stuck ? 'crash' : 'land', { v: 1 }); }
  ev(D - HOP, 'hop', { p: 7 }); ev(tri.t0 + 0.05, 'crash2'); ev(tri.t0 + 0.96, 'clunk', { x: 0.7, v: 0.9 }); ev(tri.t0 + 1.56, 'clunk', { x: 0.7, v: 0.6 });
  for (const [q, v] of [[0.55, 1], [1.12, 0.8], [1.72, 0.65], [1.98, 0.5]]) ev(tri.t0 + q, 'drip', { v });
  for (const [q, v] of [[0.06, 0.9], [0.13, 0.75], [0.22, 0.6], [0.33, 0.4]]) ev(tri.t0 + q, 'crumble', { x: 0.35 + 0.5 * q, v });
  // every hop is a little run up the chord
  for (const t0 of [...list.slice(1).map((S) => S.t0 - HOP), D - HOP]) [69, 73, 76, 81, 85].forEach((m, j) => ev(t0 + 0.04 + j * 0.085, 'run', { f: 440 * 2 ** ((m + 12 - 69) / 12), v: 0.6 + 0.1 * j }));
  ev(climax, 'climax');

  // ---------- the tune: The Skaters' Waltz (Waldteufel, 1882), 16 bars in A; one bar is lost in the crash ----------
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const MEL = [[73, 0, 3], [76, 3, 2], [78, 5, 1], [78, 6, 6], [74, 12, 3], [78, 15, 2], [80, 17, 1], [80, 18, 6], [83, 24, 3], [81, 27, 2], [73, 29, 1], [76, 30, 3], [74, 33, 2], [73, 35, 1], [73, 36, 3], [71, 39, 3], [69, 42, 6]];
  const A_ = [45, [57, 61, 64]], E7 = [40, [56, 59, 62]], FM = [42, [57, 61, 66]], BM = [47, [59, 62, 66]], AE = [40, [57, 61, 64]], CH = [A_, A_, E7, E7, E7, E7, A_, A_, FM, FM, BM, BM, AE, E7, A_, A_];
  const crashBar = 11, when = (beat) => (beat < crashBar * 3 ? T1 + beat * BEAT : climax + (beat - (crashBar + 1) * 3) * BEAT);
  for (const [m, at, len] of MEL) { const bar = floor(at / 3); if (bar === crashBar) continue; const t = when(at), last = bar > crashBar; ev(t, 'mel', { f: hz(m), v: last ? 1 : at < 3 ? 0.7 : 0.85 }); if (last) ev(t, 'mel2', { f: hz(m + 12), v: 0.8 }); else ev(t, 'mel3', { f: hz(m - 12), v: 0.6 });
    if (len >= 6) { for (let j = 1; j < 11; j++) { const c = CH[bar + floor(j / 6)][1], q = [0, 1, 2, 3, 2, 1][j % 6]; if (t + j * BEAT / 2 < D - 0.25) ev(t + j * BEAT / 2, 'sparkle', { f: hz(q === 3 ? c[0] + 36 : c[q] + 24), v: j % 2 ? 0.55 : 0.8 }); } if (t + 3 * BEAT < D - 0.4) ev(t + 3 * BEAT, last ? 'mel2' : 'mel', { f: hz(m + (last ? 12 : 0)), v: 0.62 }); } }
  for (let b = 0; b < 16; b++) { if (b === crashBar) continue; const [lo, ch] = CH[b], t = when(b * 3), v = b < 1 ? 0.6 : b > crashBar ? 1 : 0.8; if (t > D - 0.35) continue; ev(t, 'oom', { f: hz(lo), v }); for (const q of [1, 2]) for (const m of ch) if (t + q * BEAT < D - 0.3) ev(t + q * BEAT, 'pah', { f: hz(m), v: v * 0.8 }); }

  // ---------- things that swing: the water, the fish, the lantern, sparks and drops ----------
  { let q = 0.05, qv = 0, e = 0.5, lp = 0.06, lv = 0, jx = 0, jv = 0, sp = 0, sv = 0, si = 0, shake = 0; const imp = slaps.slice(); const lands = list.slice(1).map((S) => [S.t0, S.stuck ? 3.2 : 0.55]);
    let vx0 = (F[1].x - F[0].x) * fps;
    for (let i = 0; i <= N; i++) { const f = F[i], t = f.t, vx = i < N ? (F[i + 1].x - f.x) * fps : vx0, ax = clamp((vx - vx0) * fps, -9000, 9000); vx0 = vx;
      let kick = 0; while (si < imp.length && imp[si].t <= t + 1e-6) { const s = imp[si++]; const dir = s.w === 1 ? -1 : 1; qv += dir * 2.6 * s.v; lv += dir * 1.5 * s.v; jv += dir * 120 * s.v; e = min(1, e + 0.55 * s.v); shake = max(shake, 0.7 * s.v); kick = s.v; }
      for (const l of lands) if (l && abs(l[0] - t) < DT / 2) { const s = l[1]; sv += 150 * min(1.6, s); e = min(1, e + 0.35 * s); shake = max(shake, min(1, 0.5 * s)); if (s > 1) { qv += 9.5; lv -= 7; jv += 700; } else qv += 0.5; }
      for (const c of [0.96, 1.56]) if (abs(tri.t0 + c - t) < DT / 2) { qv += 1.6 / c; lv -= 1.4; shake = max(shake, 0.3); sv += 30; }
      const n = 6, d = DT / n; for (let j = 0; j < n; j++) { const w = TAU * 1.85; qv += (-w * w * (q + clamp(ax / 16000, -0.25, 0.25)) - 2 * 0.17 * w * qv) * d; q += qv * d; const u = TAU * 1.05; lv += (-u * u * (lp + clamp(ax / 14000, -0.3, 0.3)) - 2 * 0.13 * u * lv) * d; lp += lv * d; jv += (-190 * jx - 13 * jv) * d; jx += jv * d; sv += (-900 * sp - 34 * sv) * d; sp += sv * d; }
      e *= exp(-DT * 3.2); shake *= exp(-DT * 9);
      Object.assign(f, { q: clamp(q, -0.62, 0.62), e, lamp: clamp(lp, -0.8, 0.8), jx: clamp(jx, -34, 34), dip: sp, shake, vx, kick }); } }
  const drops = []; const drop = (t, x, y, vx, vy, r, c, life = 1.2) => drops.push({ t, x, y, vx, vy, r, c, life });
  for (const s of slaps) { const f = F[min(N, round(s.t * fps))]; for (let j = 0; j < 7; j++) drop(s.t + 0.03, f.x + (fx() - 0.5) * 130, Y0 + f.y - 440, f.vx + (fx() - 0.5) * 420, -230 - 330 * fx(), 2.5 + 4 * fx(), 'water'); const cx = f.xf - (s.w === 1 ? L : 0); for (let j = 0; j < 9; j++) drop(s.t, cx + (fx() - 0.5) * side, Y0 + flatLevel - 2, f.vx * 0.25 + (fx() - 0.5) * 520, -60 - 260 * fx(), 1.6 + 2.6 * fx(), 'wet', 0.7); }
  { const t = tri.t0 + 0.05, f = F[round(t * fps)]; for (let j = 0; j < 46; j++) drop(t + 0.02 + fx() * 0.05, f.x + 40 + (fx() - 0.3) * 110, Y0 - 445, 220 + 620 * fx(), -160 - 520 * fx(), 3 + 6 * fx(), 'water', 1.5); for (let j = 0; j < 54; j++) drop(t, f.xf + 118, Y0 + 92, (fx() - 0.35) * 900, -120 - 700 * fx(), 1.5 + 2.4 * fx(), 'spark', 0.9); }
  for (let j = 0; j < 90; j++) { const t = climax + 3.6 * fx() * fx(), f = F[min(N, round(t * fps))]; drop(t, f.xf - (fx() < 0.5 ? L : 0) + (fx() - 0.5) * 200, Y0 + 60 + 40 * fx(), f.vx * (0.55 + 0.3 * fx()), -60 - 240 * fx(), 2 + 3 * fx(), 'ember', 1.3); }

  // where the camera stands: follows the wagon, lets us see the humps come, goes close to the corner that digs in
  for (const f of F) { const t = f.t, see = sm((t - T1 + 1.2) / 0.6) * (1 - sm((t - T1 - 1.2) / 1.2)), glide = sm((t - T1 - 0.6) / 1.4) * (1 - sm((t - tri.t0) / 0.12)), near = sm((t - tri.t0 - 0.05) / 0.22) * (1 - sm((t - climax + HOP) / 0.42)), hurt = t < tri.t0 + 0.05 || t > climax - HOP ? 0 : max(exp(-(t - tri.t0 - 0.05) * 2.2), t > tri.t0 + 0.96 ? exp(-(t - tri.t0 - 0.96) * 3) : 0, t > tri.t0 + 1.56 ? 0.8 * exp(-(t - tri.t0 - 1.56) * 3) : 0), end = sm((t - climax + 0.24) / 0.34) * (1 - sm((t - D + HOP) / HOP));
    f.sx = 540 - 66 * see - 96 * near; f.z = 1 - 0.05 * glide + 0.13 * near + 0.02 * end; f.hurt = hurt; f.sy = -70 * near; f.near = near; f.gold = end; f.glide = max(glide, end); }

  // ---------- pictures made once ----------
  const C = { night: '#0a1020', stone: '#3a4663', stoneLow: '#0c1220', wet: '#9fc4ff', lamp: '#ffb45a', wood: '#4a2a18', woodHi: '#8c5530', brass: '#d9a441', brassHi: '#fff0b8', brassLo: '#5a3a12', water: '#1c93b4', waterLo: '#062c4c', fish: '#ff7a2a', red: '#c81e3a', ...pal };
  const tile = 2160, far = canvas(tile, 520), near = canvas(tile, 940), UP = 180;
  { const g = far.getContext('2d'), r = rng.fork(11); const hills = (y, amp, col, k) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 520); for (let x = 0; x <= tile; x += 8) { const u = x / tile * TAU; g.lineTo(x, y + amp * (sin(u * k + 1) * 0.5 + sin(u * (2 * k + 1) + 2.3) * 0.3 + sin(u * (5 * k + 2)) * 0.12)); } g.lineTo(tile, 520); g.fill(); };
    hills(250, 90, rgba('#141d38', 0.95), 2); const mist = g.createLinearGradient(0, 200, 0, 520); mist.addColorStop(0, 'rgba(90,130,210,0)'); mist.addColorStop(1, 'rgba(90,130,210,0.20)'); g.fillStyle = mist; g.fillRect(0, 0, tile, 520); hills(350, 60, rgba('#0d1428', 1), 3);
    for (let i = 0; i < 46; i++) { const x = r() * tile, y = 330 + r() * 120, w = r.range(1.2, 2.6); g.fillStyle = rgba(r() < 0.75 ? '#ffc777' : '#bfe0ff', r.range(0.35, 0.9)); g.beginPath(); g.arc(x, y, w, 0, TAU); g.fill(); } }
  { const g = near.getContext('2d'); g.translate(0, UP); for (const x of [260, 980, 1700]) { g.strokeStyle = '#070b16'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 760); g.lineTo(x, 150); g.quadraticCurveTo(x, 78, x + 70, 78); g.stroke(); const q = g.createRadialGradient(x + 78, 100, 0, x + 78, 100, 210); q.addColorStop(0, 'rgba(255,196,110,0.62)'); q.addColorStop(0.16, 'rgba(255,170,80,0.24)'); q.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = q; g.fillRect(x - 140, -UP, 440, 330 + UP); g.fillStyle = '#ffe9bd'; g.beginPath(); g.ellipse(x + 78, 98, 22, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#070b16'; g.beginPath(); g.ellipse(x + 78, 84, 34, 10, 0, PI, TAU); g.fill(); } }
  const grain = canvas(420, 420); { const g = grain.getContext('2d'), r = rng.fork(12); for (let i = 0; i < 2600; i++) { const x = r() * 420, y = r() * 420, s = r.range(0.6, 2.6); g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r.range(0.02, 0.09).toFixed(3)})` : `rgba(0,0,0,${r.range(0.05, 0.22).toFixed(3)})`; g.fillRect(x, y, s * r.range(1, 3), s); } }
  // the background repeats exactly after the whole ride, so the last picture runs into the first one
  const total = F[N].x - F[0].x, par = (p) => max(1, round(total * p / tile)) * tile / total;
  const pFar = par(0.07), pNear = par(0.42);

  const SLAB = 96, WATER = 1652, span = total / max(1, round(total / 440)); // the bridge: thickness of the slab, height of the water, one arch
  // ---------- texts ----------
  const says = (P.say || []).map(([a, b, small, big, col]) => ({ a, b, lines: [small, big].map((s, i) => ({ text: s, size: i ? P.big ?? 124 : P.small ?? 68, dark: i ? col || '#ffd23f' : '#ffffff', color: i ? rgba(shade(col || '#ffd23f', -0.13)) : '#ececec' })).filter((l) => l.text) }));
  const meas = canvas(4, 4).getContext('2d');
  for (const s of says) { let y = H * 0.0765; for (const l of s.lines) { const q = fitFont(meas, l.text, 'Lilita', 400, l.size * K, W * 0.86, 0.02); l.size = q.size; y += l.size * 0.8; l.y = y; l.w = q.w; y += l.size * 0.22 + H * 0.008; } s.mid = (s.lines[0].y + s.lines.at(-1).y) / 2; }

  // ---------- drawing ----------
  const light = [-0.42, -0.907]; // from the upper left (the lantern)
  const metal = (b, warm = 0) => mix(b < 0.5 ? mix(C.brassLo, C.brass, b * 2) : mix(C.brass, C.brassHi, (b - 0.5) * 2), '#ffb45a', warm);
  function outline(f, th) { // the rim, seen from the front, as points round the axle
    const A = list[f.k].w, B = list[f.k2].w, m = f.m, pts = [], both = m > 0 && m < 1, one = m >= 1 ? B : A, poly = (w) => w.n >= 3;
    if (!both && poly(one)) { for (let i = 0; i < one.n; i++) { const p = (i + 0.5) * TAU / one.n; pts.push([one.R * sin(p - th), one.R * cos(p - th), p]); } return pts; }
    const n = both ? 120 : 96; for (let i = 0; i < n; i++) { const p = i * TAU / n, r = both ? lerp(A.r(p), B.r(p), m) : one.r(p); pts.push([r * sin(p - th), r * cos(p - th), p]); } return pts;
  }
  const inner = (pts, d) => pts.map(([x, y]) => { const r = hypot(x, y) || 1, k = max(0, r - d) / r; return [x * k, y * k]; });
  const trace = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  function wheel(g, f, cx, cy, th, dim) {
    const pts = outline(f, th), n = pts.length, TX = 26, TY = -15, red = f.gold * (dim ? 0.5 : 1);
    g.save(); g.translate(cx, cy);
    // thickness: the sides that look up or to the right
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = hypot(ex, ey) || 1; let nx = ey / l, ny = -ex / l; if (nx * (a[0] + b[0]) + ny * (a[1] + b[1]) < 0) { nx = -nx; ny = -ny; } if (nx * TX + ny * TY <= 0) continue; const lit = max(0, nx * light[0] + ny * light[1]); g.fillStyle = rgba(shade(metal(0.10 + 0.55 * lit), dim ? -0.6 : -0.18)); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0] + TX, b[1] + TY); g.lineTo(a[0] + TX, a[1] + TY); g.closePath(); g.fill(); }
    // face: dark oak, red enamel on the heart
    trace(g, pts); const R = 175, wg = g.createRadialGradient(-52, -70, 8, 0, 0, R); const hi = mix(C.woodHi, '#ff5a6e', red), lo = mix(C.wood, C.red, red); wg.addColorStop(0, rgba(shade(hi, dim ? -0.62 : 0))); wg.addColorStop(0.55, rgba(shade(lo, dim ? -0.7 : 0))); wg.addColorStop(1, rgba(shade(lo, dim ? -0.85 : -0.45))); g.fillStyle = wg; g.fill();
    if (!dim && red > 0) { g.save(); trace(g, pts); g.clip(); g.fillStyle = `rgba(255,225,215,${(0.30 * red).toFixed(3)})`; g.beginPath(); g.ellipse(-46, -74, 74, 24, -0.62, 0, TAU); g.fill(); g.restore(); }
    if (!dim && red < 1) { g.save(); trace(g, pts); g.clip(); g.globalAlpha = 1 - red; g.rotate(-th); g.strokeStyle = 'rgba(0,0,0,0.34)'; g.lineWidth = 2.5; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * 38, -200); g.lineTo(k * 38, 200); g.stroke(); } g.strokeStyle = 'rgba(255,220,170,0.07)'; g.lineWidth = 2; for (let k = -9; k <= 9; k++) { g.beginPath(); g.moveTo(k * 19 + 7, -200); g.quadraticCurveTo(k * 19 + 12 * sin(k), 0, k * 19 + 6, 200); g.stroke(); } g.restore(); }
    // brass rim, each piece lit by where it looks
    const inn = inner(pts, 17);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pts[i], b = pts[j], c = inn[j], d = inn[i], ex = b[0] - a[0], ey = b[1] - a[1], l = hypot(ex, ey) || 1; let nx = ey / l, ny = -ex / l; if (nx * (a[0] + b[0]) + ny * (a[1] + b[1]) < 0) { nx = -nx; ny = -ny; } const q = nx * light[0] + ny * light[1], b0 = 0.24 + 0.34 * max(0, q) + 0.75 * max(0, q) ** 14 + 0.10 * max(0, -q) ** 6; g.fillStyle = rgba(shade(metal(min(1, b0)), dim ? -0.62 : 0)); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); if (n > 40) { g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke(); } }
    if (!dim) {
      // spokes to the corners, bolts, hub
      const w = f.m >= 0.5 ? list[f.k2].w : list[f.k].w, dirs = w.corners || Array.from({ length: w.n >= 3 ? w.n : 8 }, (_, i) => (i + 0.5) * TAU / (w.n >= 3 ? w.n : 8)), open = f.m > 0 && f.m < 1 ? abs(f.m * 2 - 1) : 1;
      for (const p of dirs) { const r = (w.r(p) - 30) * open, x = sin(p - th), y = cos(p - th), q = abs(x * light[1] - y * light[0]); g.lineCap = 'round'; g.strokeStyle = rgba(shade(metal(0.18 + 0.2 * q), -0.35)); g.lineWidth = 15; g.beginPath(); g.moveTo(x * 20, y * 20); g.lineTo(x * r, y * r); g.stroke(); g.strokeStyle = rgba(metal(0.34 + 0.5 * q ** 3)); g.lineWidth = 7; g.beginPath(); g.moveTo(x * 20 - 1.5, y * 20 - 2); g.lineTo(x * r - 1.5, y * r - 2); g.stroke(); if (open > 0.9) { const bx = x * (r - 2), by = y * (r - 2); g.fillStyle = rgba(metal(0.3)); g.beginPath(); g.arc(bx, by, 11, 0, TAU); g.fill(); g.fillStyle = rgba(metal(0.95)); g.beginPath(); g.arc(bx - 3, by - 4, 4, 0, TAU); g.fill(); } }
      const hg = g.createRadialGradient(-11, -14, 2, 0, 0, 36); hg.addColorStop(0, rgba(C.brassHi)); hg.addColorStop(0.4, rgba(C.brass)); hg.addColorStop(1, rgba(C.brassLo)); g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill(); g.strokeStyle = 'rgba(30,16,4,0.7)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke(); g.fillStyle = 'rgba(30,16,4,0.85)'; g.save(); g.rotate(-th); g.fillRect(-13, -2.5, 26, 5); g.restore();
    }
    g.restore();
  }

  const depthAt = (f, x) => { const A = list[f.k], a = A.w.road(x - A.x0); if (!(f.m > 0)) return a; const B = list[f.k2]; const b = f.k2 === 0 ? flatLevel : B.w.road(x - B.x0); return lerp(a, b, f.m); };
  function road(g, f, X) { // X: world x -> screen
    const step = 5, DX = 46, DY = -34, x0 = f.camX - 640, x1 = f.camX + 640, xs = [], ys = []; for (let x = floor(x0 / step) * step; x <= x1; x += step) { xs.push(x); ys.push(Y0 + depthAt(f, x)); }
    // the top of the stone, lit by its slope, by the lantern and wet
    const lx = f.x - 190 + f.lamp * 60;
    for (let i = 0; i < xs.length - 1; i++) { const sl = (ys[i + 1] - ys[i]) / step, nn = 1 / sqrt(1 + sl * sl), nx = sl * nn, ny = -nn, far_ = (xs[i] - lx) / 330, warm = exp(-far_ * far_) * max(0, -ny * 0.9 + nx * clamp(-far_, -1, 1) * 0.8), cold = max(0, nx * 0.5 - ny * 0.62), gl = exp(-(((xs[i] - lx) / 90 + sl * 2.4) ** 2));
      const c = mix(mix(C.stoneLow, C.stone, 0.2 + 0.72 * cold), C.lamp, clamp(0.5 * warm)); g.fillStyle = rgba(mix(c, '#fff2d0', clamp(0.62 * gl + 0.12 * cold ** 6))); g.beginPath(); const a = X(xs[i]), b = X(xs[i + 1]) + 0.8; g.moveTo(a, ys[i]); g.lineTo(b, ys[i + 1]); g.lineTo(b + DX, ys[i + 1] + DY); g.lineTo(a + DX, ys[i] + DY); g.closePath(); g.fill(); }
    // the cut front of the stone
    g.beginPath(); g.moveTo(X(xs[0]), WATER); for (let i = 0; i < xs.length; i++) g.lineTo(X(xs[i]), ys[i]); g.lineTo(X(xs.at(-1)), WATER);
    for (let k = floor(x1 / span) + 1; k >= floor(x0 / span) - 1; k--) { const c = X((k + 0.5) * span), hw = span / 2 - 46, top = Y0 + flatLevel + SLAB + 34, lift = WATER - top; g.lineTo(c + hw, WATER); for (let j = 16; j >= -16; j--) { const u = j / 16; g.lineTo(c + hw * u, WATER - lift * (1 - (cosh(1.9 * u) - 1) / (cosh(1.9) - 1))); } }
    g.closePath(); const fg = g.createLinearGradient(0, Y0 + 90, 0, Y0 + 620); fg.addColorStop(0, rgba(mix(C.stone, C.stoneLow, 0.42))); fg.addColorStop(0.35, rgba(mix(C.stone, C.stoneLow, 0.74))); fg.addColorStop(1, rgba(mix(C.stone, C.stoneLow, 0.92))); g.fillStyle = fg; g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(175,200,250,0.20)'; g.lineWidth = 9; g.stroke(); const off = ((f.camX % 420) + 420) % 420; for (let x = -off - 140; x < W + 420; x += 420) for (let y = Y0 + 60; y < H; y += 420) g.drawImage(grain, x, y);
    const wg = g.createRadialGradient(X(lx + 40), Y0 + 130, 10, X(lx + 40), Y0 + 130, 420); wg.addColorStop(0, 'rgba(255,170,80,0.30)'); wg.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = wg; g.fillRect(-60, Y0, W + 120, 700);
    // joints between the stones: one hump = one stone
    const S = list[f.m >= 0.5 ? f.k2 : f.k], jw = f.m >= 0.5 && f.k2 === 0 ? side : S.w.w, flat = S.w.n === 0; const J = []; if (S === list[0] || f.k2 === 0) { for (let k = -14; k <= 0; k++) J.push(S === list[0] ? k * side : f.x + k * side + 7 * side); if (S === list[0]) for (let k = 1; k < 40; k++) J.push(k * sq.w); } else for (let k = -90; k < 90; k++) J.push((S.x0 ?? 0) + (flat ? k : k + 0.5) * jw);
    for (const x of J) { if (x < x0 || x > x1) continue; const y = Y0 + depthAt(f, x), sx = X(x); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, Y0 + flatLevel + SLAB); g.stroke(); g.strokeStyle = 'rgba(170,200,255,0.10)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 4, y); g.lineTo(sx + 4, Y0 + flatLevel + SLAB); g.stroke(); }
    const by = Y0 + flatLevel + SLAB; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(-60, by - 6, W + 120, 6); g.fillStyle = 'rgba(190,215,255,0.13)'; g.fillRect(-60, by, W + 120, 3);
    g.restore();
    // a bright wet edge along the profile
    g.lineJoin = 'round'; g.lineWidth = 3.5; const eg = g.createLinearGradient(X(lx - 520), 0, X(lx + 620), 0); eg.addColorStop(0, rgba(C.wet, 0.30)); eg.addColorStop(0.45, rgba('#ffd9a0', 0.95)); eg.addColorStop(1, rgba(C.wet, 0.42)); g.strokeStyle = eg; g.beginPath(); xs.forEach((x, i) => (i ? g.lineTo(X(x), ys[i]) : g.moveTo(X(x), ys[i]))); g.stroke();
  }

  function river(g, f, X) { // under the bridge: water, the far bank, the lights in it
    const t = f.t, wg = g.createLinearGradient(0, WATER - 190, 0, H + 60); wg.addColorStop(0, '#0b1630'); wg.addColorStop(0.2, '#0c1a36'); wg.addColorStop(0.55, '#081226'); wg.addColorStop(1, '#03060d'); g.fillStyle = wg; g.fillRect(-80, WATER - 190, W + 160, H - WATER + 320);
    { const q0 = (f.x - F[0].x) * pFar * 2, by = WATER - 190; g.fillStyle = '#070d1c'; g.beginPath(); g.moveTo(-80, by + 4); for (let x = -80; x <= W + 80; x += 20) { const u = (x + q0) / tile * TAU; g.lineTo(x, by - 20 - 12 * sin(u * 3) - 7 * sin(u * 8 + 1) - 5 * sin(u * 21 + 2)); } g.lineTo(W + 80, by + 4); g.fill(); const hz_ = g.createLinearGradient(0, by - 90, 0, by + 60); hz_.addColorStop(0, 'rgba(110,150,230,0)'); hz_.addColorStop(0.62, 'rgba(110,150,230,0.20)'); hz_.addColorStop(1, 'rgba(110,150,230,0)'); g.fillStyle = hz_; g.fillRect(-80, by - 90, W + 160, 150);
      for (let k = 0; k < 15; k++) { const wx = (k * 144 + 40 * sin(k * 2.4)) , x = ((wx - q0) % tile + tile) % tile; if (x > W + 40) continue; g.fillStyle = rgba(k % 4 ? '#ffc777' : '#cfe6ff', 0.85); g.beginPath(); g.arc(x, by - 9 - 5 * sin(k * 1.7), 2.3, 0, TAU); g.fill(); g.fillStyle = rgba(k % 4 ? '#ffc777' : '#cfe6ff', 0.09); g.fillRect(x - 2, by + 8, 4, 22 + 8 * sin(t * 2 + k)); } }
    g.save(); g.globalCompositeOperation = 'lighter'; const lx = X(f.x - 190 + f.lamp * 60), glow = (x, w, n, c, a) => { for (let j = 0; j < n; j++) { const y = WATER - 60 + j * 15 + j * j * 0.42, k = (1 - j / n) ** 1.2, ww = w * (0.45 + 0.75 * abs(sin(j * 1.7 + t * 2.3))) * (1 + j * 0.05), dx = 9 * sin(j * 2.1 - t * 2.9); g.fillStyle = rgba(c, a * k * (0.45 + 0.55 * abs(sin(j * 2.9 + t * 1.7)))); g.beginPath(); g.ellipse(x + dx, y, ww, 2.6 + j * 0.10, 0, 0, TAU); g.fill(); } };
    glow(lx, 78, 26, '#ffae58', 0.50); glow(X(f.x + 76), 46, 22, '#58c8ff', 0.26); const q = (f.x - F[0].x) * pNear; for (const s of [260, 980, 1700]) for (const o of [-tile, 0, tile]) { const x = ((s + 78 - q % tile) + o); if (x > -120 && x < W + 120) glow(x, 30, 22, '#ffc27a', 0.30); }
    g.restore();
    g.strokeStyle = 'rgba(150,190,255,0.10)'; g.lineWidth = 2; for (let j = 0; j < 15; j++) { const y = WATER - 20 + j * 19 + j * j * 0.7; g.beginPath(); for (let x = -60; x <= W + 60; x += 60) { const yy = y + 2.6 * sin(x * 0.021 + j * 2.2 + t * 1.9); x > -60 ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); }
  }
  function trail(g, f, X) { // the line the axle draws: arcs on the flat road, dead straight on the right one
    const i1 = round(f.t * fps), n = 46; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [wd, al] of [[13, 0.20], [5, 0.95]]) for (let j = 0; j < n; j++) { const a = i1 - j, b = a - 1, p = (i) => { const q = F[((i % N) + N) % N], dx = i < 0 ? -total : 0; return [X(q.xf + dx), Y0 + q.yf - q.h]; }; if (a < -N) break; const [ax, ay] = p(a), [bx, by] = p(b); if (ax < -80) break; const k = 1 - j / n; g.strokeStyle = rgba(mix('#ff6a4d', '#8ff0ff', F[a < 0 ? N + a : a].glide), al * k ** 1.4); g.lineWidth = wd * (0.55 + 0.45 * k); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  }

  function bowl(g, f) { // origin = middle of the bowl's foot on the deck
    const R = 128, cy = -R + 14, t = f.t, lev = cy - 26, q = f.q - f.pitch, wob = f.e;
    g.save();
    // light from the bowl on the deck
    const dg = g.createRadialGradient(0, -6, 4, 0, -6, 190); dg.addColorStop(0, 'rgba(120,240,255,0.34)'); dg.addColorStop(1, 'rgba(120,240,255,0)'); g.fillStyle = dg; g.fillRect(-200, -30, 400, 50);
    const ball = () => { g.beginPath(); g.arc(0, cy, R, PI * 0.5 + 0.42, PI * 2.5 - 0.42); g.closePath(); };
    ball(); const back = g.createRadialGradient(0, cy, R * 0.55, 0, cy, R); back.addColorStop(0, 'rgba(150,205,255,0.03)'); back.addColorStop(0.86, 'rgba(150,205,255,0.10)'); back.addColorStop(1, 'rgba(200,235,255,0.38)'); g.fillStyle = back; g.fill();
    // water
    g.save(); g.beginPath(); g.arc(0, cy, R - 6, 0, TAU); g.clip(); const surf = (x) => lev + x * tan(q) + wob * (7 * sin(x * 0.052 + t * 23) + 4 * sin(x * 0.11 - t * 31));
    g.beginPath(); g.moveTo(-R, cy + R); for (let x = -R; x <= R; x += 8) g.lineTo(x, surf(x)); g.lineTo(R, cy + R); g.closePath(); const wg = g.createLinearGradient(0, lev, 0, cy + R); wg.addColorStop(0, rgba(C.water, 0.80)); wg.addColorStop(0.55, rgba(mix(C.water, C.waterLo, 0.6), 0.86)); wg.addColorStop(1, rgba(C.waterLo, 0.94)); g.fillStyle = wg; g.fill();
    const ray = g.createRadialGradient(-70, lev + 6, 4, -40, lev + 60, 170); ray.addColorStop(0, 'rgba(255,206,130,0.40)'); ray.addColorStop(1, 'rgba(255,190,110,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = ray; g.fill(); g.restore();
    fish(g, f, cy);
    // the surface, seen a little from above
    const half = sqrt(max(100, (R - 7) ** 2 - (lev - cy) ** 2)); g.save(); g.translate(0, lev); g.transform(1, tan(q), 0, 1, 0, 0); g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40 * TAU, x = half * cos(u), y = 17 * sin(u) + wob * (7 * sin(x * 0.052 + t * 23) + 4 * sin(x * 0.11 - t * 31)); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); const sg = g.createLinearGradient(-half, 0, half, 0); sg.addColorStop(0, 'rgba(255,236,190,0.92)'); sg.addColorStop(0.3, 'rgba(140,220,235,0.60)'); sg.addColorStop(1, 'rgba(60,160,195,0.50)'); g.fillStyle = sg; g.fill(); g.strokeStyle = 'rgba(235,255,255,0.9)'; g.lineWidth = 2.5; g.stroke(); g.restore();
    g.restore();
    // glass in front: edge, rim, the lantern mirrored in it
    ball(); g.strokeStyle = 'rgba(205,238,255,0.55)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(0, cy, R - 16, PI * 0.93, PI * 1.17); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 5; g.beginPath(); g.arc(0, cy, R - 14, PI * 0.06, PI * 0.3); g.stroke();
    const ry = cy - R * 0.80, rw = R * 0.60; g.strokeStyle = 'rgba(215,242,255,0.85)'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, ry, rw, 13, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, ry + 1, rw - 2, 12, 0, 0.3, PI - 0.3); g.stroke();
    g.fillStyle = 'rgba(255,214,150,0.85)'; g.save(); g.translate(-80, cy - 64); g.rotate(0.62); g.fillRect(-5, -9, 10, 18); g.restore();
    // brass ring that holds it
    const bg = g.createLinearGradient(-90, 0, 90, 0); bg.addColorStop(0, rgba(C.brassLo)); bg.addColorStop(0.3, rgba(C.brassHi)); bg.addColorStop(0.55, rgba(C.brass)); bg.addColorStop(1, rgba(C.brassLo)); g.fillStyle = bg; g.beginPath(); g.moveTo(-74, -16); g.lineTo(74, -16); g.lineTo(88, 2); g.lineTo(-88, 2); g.closePath(); g.fill();
    g.restore();
  }
  function fish(g, f, cy) {
    const t = f.t, calm = 1 - clamp(f.e * 1.3), sw = t * 1.15, x = 44 * sin(sw) * (0.4 + 0.6 * calm) + f.jx, y = cy + 34 + 15 * sin(sw * 1.7 + 1) - 0.25 * abs(f.jx), dir = cos(sw) >= 0 ? 1 : -1, turn = clamp(abs(cos(sw)) * 2.2, 0.32, 1), wag = sin(t * (9 + 16 * f.e)) * (0.28 + 0.5 * f.e);
    g.save(); g.translate(x, y); g.scale(dir * turn * 1.24, 1.24); g.rotate(0.10 * sin(sw * 1.7) + 0.012 * f.jx);
    g.fillStyle = rgba('#ff9a4a', 0.72); g.beginPath(); g.moveTo(-26, 0); g.bezierCurveTo(-46, -8 + 22 * wag, -66, -30 + 34 * wag, -78, -26 + 40 * wag); g.bezierCurveTo(-66, -4 + 34 * wag, -66, 6 + 34 * wag, -76, 28 + 40 * wag); g.bezierCurveTo(-60, 28 + 30 * wag, -44, 10 + 16 * wag, -26, 0); g.fill();
    g.fillStyle = rgba('#ff8a3a', 0.85); g.beginPath(); g.moveTo(-14, -17); g.quadraticCurveTo(-4, -42 - 6 * wag, 16, -36); g.quadraticCurveTo(14, -24, 16, -17); g.fill(); g.beginPath(); g.moveTo(-2, 16); g.quadraticCurveTo(-12, 32 + 8 * wag, -20, 34); g.quadraticCurveTo(-14, 22, -14, 14); g.fill();
    const bg = g.createRadialGradient(8, -9, 2, 0, 2, 40); bg.addColorStop(0, '#ffe3a0'); bg.addColorStop(0.35, C.fish); bg.addColorStop(1, '#b8330c'); g.fillStyle = bg; g.beginPath(); g.moveTo(38, 1); g.bezierCurveTo(28, -22, -8, -24, -32, -2); g.bezierCurveTo(-10, 22, 26, 22, 38, 1); g.fill();
    g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 1.6; g.beginPath(); g.arc(12, 0, 13, 2.2, 4.1); g.stroke(); g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(24, -4, 5.4, 0, TAU); g.fill(); g.fillStyle = '#140a06'; g.beginPath(); g.arc(25.4, -4, 3.3, 0, TAU); g.fill(); g.restore();
  }
  function lantern(g, f) { // hangs from a bent brass rod at the back; origin = its hook
    g.save(); g.rotate(f.lamp - f.pitch); g.strokeStyle = rgba(C.brass); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); g.stroke(); g.translate(0, 72);
    g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, 0, 4, 0, 0, 230); gl.addColorStop(0, 'rgba(255,190,100,0.60)'); gl.addColorStop(0.2, 'rgba(255,160,70,0.22)'); gl.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = gl; g.fillRect(-240, -240, 480, 480); g.restore();
    g.fillStyle = '#ffdf9a'; g.beginPath(); g.moveTo(-22, -34); g.lineTo(22, -34); g.lineTo(30, 34); g.lineTo(-30, 34); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; const fl = 1 + 0.06 * sin(f.t * 17); g.beginPath(); g.moveTo(0, -20 * fl); g.quadraticCurveTo(15, 6, 0, 22); g.quadraticCurveTo(-15, 6, 0, -20 * fl); g.fill();
    g.strokeStyle = rgba(C.brassLo); g.lineWidth = 5; g.beginPath(); g.moveTo(-22, -34); g.lineTo(-30, 34); g.moveTo(22, -34); g.lineTo(30, 34); g.moveTo(0, -34); g.lineTo(0, 34); g.stroke(); g.fillStyle = rgba(C.brass); g.beginPath(); g.moveTo(-30, -32); g.lineTo(0, -54); g.lineTo(30, -32); g.closePath(); g.fill(); g.fillRect(-36, 32, 72, 11); g.restore();
  }

  let i = 0;
  return {
    get t() { return i * DT; }, get count() { return min(7, list.filter((S) => i * DT >= S.t0 - 1e-6).length); }, get countAt() { return list[secAt(i * DT + 1e-6)].t0; }, get climax() { return climax; }, get winner() { return ''; }, get note() { return ''; },
    events, curves: { speed: F.map((f) => abs(f.vx) * (f.glide > 0.02 ? 0.35 + 0.65 * f.glide : 0.2)), rough: F.map((f) => (f.k === 0 && f.t < T1 + L / list[0].v ? 1 : 0)) },
    step() { i = min(N, i + 1); },
    draw(g) {
      const f = F[min(i, N)], t = f.t; f.camX = f.x; const X = (x) => 540 + (x - f.camX);
      const sh = f.shake * 9, dx = sh * sin(t * 97), dy = sh * cos(t * 83);
      // hills and street lamps far behind
      g.save(); const q = f.x - F[0].x; let a = -((q * pFar) % tile); g.globalAlpha = 1; for (let x = a; x < W; x += tile) g.drawImage(far, x, 640 + 0.3 * dy); a = -((q * pNear) % tile); for (let x = a; x < W; x += tile) g.drawImage(near, x + 0.5 * dx, 470 - UP + 0.5 * dy); g.restore();
      const mist = g.createLinearGradient(0, 760, 0, 1130); mist.addColorStop(0, 'rgba(70,110,190,0)'); mist.addColorStop(1, 'rgba(70,110,190,0.26)'); g.fillStyle = mist; g.fillRect(0, 760, W, 380);
      if (f.gold > 0) { const gg = g.createRadialGradient(540, 860, 20, 540, 860, 760); gg.addColorStop(0, rgba('#ff8a5a', 0.34 * f.gold)); gg.addColorStop(1, rgba('#ff5a6a', 0)); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gg; g.fillRect(0, 0, W, H); g.restore(); }
      g.save(); g.translate(f.sx + dx, Y0 + f.sy + dy); g.scale(f.z, f.z); g.translate(-540, -Y0);
      river(g, f, X); road(g, f, X);
      // shadow under the wagon
      const sq_ = clamp(1 - f.h / 260); for (const w of [0, 1]) { const cx = X(f.xf - w * L) + 20, gy = Y0 + depthAt(f, f.xf - w * L) - 10; const s = g.createRadialGradient(cx, gy, 4, cx, gy, 150); s.addColorStop(0, `rgba(0,0,0,${(0.62 * sq_).toFixed(3)})`); s.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, gy * 0.72); g.scale(1, 0.28); g.fillStyle = s; g.fillRect(cx - 160, gy - 160, 320, 320); g.restore(); }
      const hub = (w) => [X(f.xf - w * L), Y0 + (w ? f.yr : f.yf) - f.h + (f.h > 0 ? 9 * sm(f.h / 60) : 0)], [hf, hr] = [hub(0), hub(1)];
      // far side: wheels in the dark, the axles
      wheel(g, f, hf[0] + 74, hf[1] - 44, f.thf, true); wheel(g, f, hr[0] + 74, hr[1] - 44, f.thr, true);
      trail(g, f, X);
      for (const h of [hf, hr]) { g.strokeStyle = rgba(C.brassLo); g.lineWidth = 20; g.lineCap = 'butt'; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(h[0] + 74, h[1] - 44); g.stroke(); }
      // the wagon: arms, deck, bowl, lantern
      g.save(); g.translate(X(f.x), Y0 + f.y + f.dip * 0.5); g.rotate(f.pitch);
      const deck = -196; for (const s of [-1, 1]) { g.strokeStyle = rgba(C.brassLo); g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * L / 2 + 30, -18); g.quadraticCurveTo(s * L / 2 + 30, deck + 60, s * (L / 2 - 90) + 30, deck + 30); g.stroke(); g.strokeStyle = rgba(C.brass); g.lineWidth = 9; g.beginPath(); g.moveTo(s * L / 2 + 26, -20); g.quadraticCurveTo(s * L / 2 + 26, deck + 60, s * (L / 2 - 90) + 26, deck + 28); g.stroke(); }
      const dl = L / 2 + 96, th = 46; g.fillStyle = rgba(shade(C.woodHi, -0.10)); g.beginPath(); g.moveTo(-dl, deck); g.lineTo(dl, deck); g.lineTo(dl + 60, deck - 36); g.lineTo(-dl + 60, deck - 36); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-dl + 15 * k, deck - 9 * k); g.lineTo(dl + 15 * k, deck - 9 * k); g.stroke(); }
      const wd = g.createLinearGradient(0, deck, 0, deck + th); wd.addColorStop(0, rgba(C.woodHi)); wd.addColorStop(0.25, rgba(C.wood)); wd.addColorStop(1, rgba(shade(C.wood, -0.55))); g.fillStyle = wd; g.fillRect(-dl, deck, dl * 2, th); g.fillStyle = rgba(shade(C.wood, -0.6)); g.beginPath(); g.moveTo(dl, deck); g.lineTo(dl + 60, deck - 36); g.lineTo(dl + 60, deck - 36 + th); g.lineTo(dl, deck + th); g.closePath(); g.fill();
      const be = g.createLinearGradient(-dl, 0, dl, 0); be.addColorStop(0, rgba(C.brassLo)); be.addColorStop(0.24, rgba(C.brassHi)); be.addColorStop(0.45, rgba(C.brass)); be.addColorStop(0.75, rgba(mix(C.brass, C.brassLo, 0.5))); be.addColorStop(1, rgba(C.brass)); g.fillStyle = be; g.fillRect(-dl, deck + th - 9, dl * 2, 9); g.fillRect(-dl, deck - 2, dl * 2, 6); for (const s of [-0.92, -0.46, 0.46, 0.92]) { g.beginPath(); g.arc(s * dl, deck + 24, 6, 0, TAU); g.fill(); }
      // rod and lantern
      const rx = -L / 2 - 26, top = deck - 330; g.strokeStyle = rgba(C.brassLo); g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(rx, deck - 12); g.lineTo(rx, top + 70); g.bezierCurveTo(rx, top - 20, rx + 96, top - 26, rx + 104, top + 34); g.stroke(); g.strokeStyle = rgba(C.brassHi, 0.9); g.lineWidth = 4; g.beginPath(); g.moveTo(rx + 3, deck - 12); g.lineTo(rx + 3, top + 70); g.bezierCurveTo(rx + 3, top - 16, rx + 94, top - 22, rx + 101, top + 34); g.stroke();
      g.save(); g.translate(rx + 104, top + 36); lantern(g, f); g.restore();
      g.save(); g.translate(76, deck - 14); bowl(g, f); g.restore();
      g.restore();
      wheel(g, f, hr[0], hr[1], f.thr, false); wheel(g, f, hf[0], hf[1], f.thf, false);
      if (f.hurt > 0.02) for (const [h, th] of [[hf, f.thf], [hr, f.thr]]) { const p = PI / 3 - (th - TAU / 3 * round(th / (TAU / 3))), px = h[0] + tri.w.R * sin(p), py = h[1] + tri.w.R * cos(p), k = f.hurt, r = 26 + 74 * k, hg = g.createRadialGradient(px, py, 2, px, py, r * 1.7); hg.addColorStop(0, `rgba(255,120,80,${(0.95 * k).toFixed(3)})`); hg.addColorStop(0.3, `rgba(255,60,40,${(0.5 * k).toFixed(3)})`); hg.addColorStop(1, 'rgba(255,40,30,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hg; g.fillRect(px - r * 2, py - r * 2, r * 4, r * 4); g.restore(); }
      // drops, spray, sparks, embers
      for (const d of drops) { const s = t - d.t; if (s < 0 || s > d.life) continue; const G = d.c === 'ember' ? -40 : 1500, x = d.x + d.vx * s, y = d.y + d.vy * s + G * s * s / 2, sx = X(x); if (sx < -80 || sx > W + 80) continue; if (d.c !== 'ember' && d.vy + G * s > 0 && y > Y0 + depthAt(f, x)) continue; const k = 1 - s / d.life, vy = d.vy + G * s; if (d.c === 'water') { g.fillStyle = `rgba(150,240,250,${(0.9 * k).toFixed(3)})`; g.beginPath(); g.ellipse(sx, y, d.r * 0.8, d.r * (1 + min(1.6, abs(vy) / 700)), atan2(d.vx - f.vx, vy) * -1, 0, TAU); g.fill(); } else if (d.c === 'wet') { g.fillStyle = `rgba(190,215,255,${(0.55 * k).toFixed(3)})`; g.beginPath(); g.arc(sx, y, d.r, 0, TAU); g.fill(); } else { g.strokeStyle = d.c === 'spark' ? `rgba(255,214,130,${k.toFixed(3)})` : `rgba(255,190,120,${(0.8 * sin(PI * k)).toFixed(3)})`; g.lineWidth = d.r; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx - (d.vx - f.vx) * 0.018, y - vy * 0.018); g.stroke(); } }
      g.restore();
      // words
      for (const s of says) { if (t < s.a || t >= s.b) continue; const k = clamp((t - s.a) / 0.26), al = min(clamp((t - s.a) / 0.09), clamp((s.b - t) / 0.1)), sc = 0.82 + 0.18 * ease.back(k); g.save(); g.globalAlpha = al; g.translate(W / 2, s.mid); g.scale(sc, sc); g.translate(-W / 2, -s.mid); s.lines.forEach((l, j) => extruded(g, l.text, W / 2, l.y, { size: l.size, color: l.color, depth: j ? 0.075 : 0.04, depthColor: rgba(shade(l.dark, -0.62)), outline: 0.1, outlineColor: '#000000', spacing: 0.02 })); g.restore(); }
    },
    boxes(t) { const out = []; for (const s of says) if (t >= s.a + 0.2 && t < s.b) for (const l of s.lines) out.push({ kind: 'text', text: l.text, x: W / 2 - l.w / 2, y: l.y - l.size * 0.8, w: l.w, h: l.size * 1.1 }); return out; },
    checksum() { const f = F[min(i, N)]; return [f.xf, f.thf, f.thr, f.q, f.lamp].map((v) => v.toFixed(4)).join(','); },
    info() { return { score: 0, line: `triangle stuck after ${tri.jam.toFixed(1)} px of a ${tri.w.w.toFixed(1)} px hump, ride ${total.toFixed(0)} px` }; },
    parts: { list, squareRoad, sq, L, F },
    proof() { // the check prints these: every wheel lies on its own road without cutting into it, only the triangle can't
      const cuts = list.map((S, k) => { const w = S.w, road = k === 0 ? (x) => sq.at(x).d : w.road, at = k === 0 ? sq.at : w.at, mean = w.turn / TAU; let cut = 0; for (let a = 0; a < 180; a++) { const x = a / 180 * w.turn, th = at(x).th; for (let j = 0; j < 360; j++) { const p = j / 360 * TAU, rr = w.r(p); cut = Math.max(cut, rr * cos(p - th) - road(x + rr * sin(p - th))); } } return cut / mean * 100; }), rest = Math.max(...cuts.filter((_, k) => k !== 5));
      return [{ name: 'wheels fit their roads', ok: rest < 0.05, detail: `the deepest cut is ${rest.toFixed(3)} % of the wheel` }, { name: 'three sides', ok: cuts[5] > 5, detail: `would cut ${cuts[5].toFixed(1)} % into its road, so it is stuck after ${(tri.jam / tri.w.w * 100).toFixed(0)} % of a hump` }];
    },
  };
}
