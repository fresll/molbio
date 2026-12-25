/* mb-cell-3d.js — объёмная клетка раздела I курса «Молекулярная биология»: WebGL 2, без сторонних библиотек. */
(function () {
"use strict";
/* Интерактивная клетка · движок (WebGL 2, без библиотек и сети): геометрия мембран, отложенное освещение, тени, глубина резкости, выбор структуры под курсором */
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const HEX = {}, hex = h => HEX[h] || (HEX[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const mixc = (a, b, t) => { a = hex(a); b = hex(b); return '#' + [0, 1, 2].map(i => Math.round(mix(a[i], b[i], t)).toString(16).padStart(2, '0')).join(''); };
/* базис: z вдоль d */
function frameZ(d) { const z = norm(d), u = Math.abs(z[1]) > .94 ? [1, 0, 0] : [0, 1, 0], x = norm(cross(u, z)), y = cross(z, x); return [x, y, z]; }
const mat = (o, B = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], s = 1) => { const S = Array.isArray(s) ? s : [s, s, s]; return { o, x: mul(B[0], S[0]), y: mul(B[1], S[1]), z: mul(B[2], S[2]), B }; };
const rotB = (rx = 0, ry = 0, rz = 0) => { const R = v => { let [x, y, z] = v, c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(rz); s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; return [x, y, z]; }; return [R([1, 0, 0]), R([0, 1, 0]), R([0, 0, 1])]; };
const n3 = (x, y, z) => Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1 + z)) * .5 + Math.sin(y * 2.1 + 1.7 * Math.sin(z * .9 + x * .7)) * .3 + Math.sin(z * 1.9 + 1.1 * Math.sin(x * 1.3 + y)) * .2;
/* типы поверхности: 0 белок/гладкая, 1 липидные головки, 2 срез мембраны, 3 свечение, 4 микротрубочка, 5 след маршрута, 6 канат, 7 хроматин, 8 окончатый эндотелий */
const T_P = 0, T_L = 1, T_R = 2, T_E = 3, T_MT = 4, T_TR = 5, T_ROPE = 6, T_CHR = 7, T_FEN = 8;
const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm),
  f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const out = [{ v, f }]; for (let l = 0; l < 4; l++) { v = v.slice(); const c = {}, m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (c[k] == null) { v.push(norm(add(v[a], v[b]))); c[k] = v.length - 1; } return c[k]; }, g = [];
    f.forEach(([a, b, d]) => { const x = m(a, b), y = m(b, d), z = m(d, a); g.push([a, x, z], [b, y, x], [d, z, y], [x, y, z]); }); f = g; out.push({ v, f }); } return out; })();
class Geo {
  constructor() { this.cap = 1 << 17; this.ab = new ArrayBuffer(this.cap * 32); this.view(); this.n = 0; this.ix = new Uint32Array(1 << 19); this.m = 0; this.M = null; this.id = 0; }
  view() { this.f = new Float32Array(this.ab); this.b = new Uint8Array(this.ab); this.i8 = new Int8Array(this.ab); }
  at(M, fn) { const old = this.M; this.M = old ? { o: this.pt(M.o, old), x: this.dr(M.x, old), y: this.dr(M.y, old), z: this.dr(M.z, old) } : M; fn(); this.M = old; return this; }
  pt(p, M) { return [M.o[0] + p[0] * M.x[0] + p[1] * M.y[0] + p[2] * M.z[0], M.o[1] + p[0] * M.x[1] + p[1] * M.y[1] + p[2] * M.z[1], M.o[2] + p[0] * M.x[2] + p[1] * M.y[2] + p[2] * M.z[2]]; }
  dr(p, M) { return [p[0] * M.x[0] + p[1] * M.y[0] + p[2] * M.z[0], p[0] * M.x[1] + p[1] * M.y[1] + p[2] * M.z[1], p[0] * M.x[2] + p[1] * M.y[2] + p[2] * M.z[2]]; }
  v(p, n, c, m, u = 0, w = 0) {
    if (this.n >= this.cap) { this.cap *= 2; const a = new ArrayBuffer(this.cap * 32); new Uint8Array(a).set(this.b); this.ab = a; this.view(); }
    if (this.M) { p = this.pt(p, this.M); n = norm(this.dr(n, this.M)); }
    const i = this.n * 8, j = this.n * 32, f = this.f, b = this.b; f[i] = p[0]; f[i + 1] = p[1]; f[i + 2] = p[2]; this.i8[j + 12] = n[0] * 127; this.i8[j + 13] = n[1] * 127; this.i8[j + 14] = n[2] * 127;
    if (typeof c === 'string') c = hex(c); b[j + 16] = c[0]; b[j + 17] = c[1]; b[j + 18] = c[2]; b[j + 19] = 255; b[j + 20] = m[0]; b[j + 21] = m[1]; b[j + 22] = m[2]; b[j + 23] = m[3] || 0; f[i + 6] = u; f[i + 7] = w; return this.n++;
  }
  t(a, b, c) { if (this.m + 3 > this.ix.length) { const x = new Uint32Array(this.ix.length * 2); x.set(this.ix); this.ix = x; } this.ix[this.m++] = a; this.ix[this.m++] = b; this.ix[this.m++] = c; }
  /* сетка (u, v) → точка; нормали — по граням */
  grid(nu, nv, fn, { c, m, wrap = false, flip = false, uv = null, skip = null }) {
    const W = nu + 1, N = W * (nv + 1), P = new Array(N), Q = new Float32Array(N * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P[j * W + i] = fn(i / nu, j / nv);
    const ac = (a, n) => { Q[a * 3] += n[0]; Q[a * 3 + 1] += n[1]; Q[a * 3 + 2] += n[2]; };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1, n = cross(sub(P[e], P[a]), sub(P[d], P[b])); ac(a, n); ac(b, n); ac(d, n); ac(e, n); }
    if (wrap) for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; for (let k = 0; k < 3; k++) { const s = Q[a * 3 + k] + Q[b * 3 + k]; Q[a * 3 + k] = Q[b * 3 + k] = s; } }
    const base = this.n, s = flip ? -1 : 1;
    for (let k = 0; k < N; k++) { const n = norm([Q[k * 3] * s, Q[k * 3 + 1] * s, Q[k * 3 + 2] * s]), u = (k % W) / nu, w = (k / W | 0) / nv, U = uv ? uv(u, w) : [u, w]; this.v(P[k], n, typeof c === 'function' ? c(u, w, P[k]) : c, m, U[0], U[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip && skip((i + .5) / nu, (j + .5) / nv)) continue; const a = base + j * W + i, b = a + 1, d = a + W, e = d + 1; this.t(a, b, e); this.t(a, e, d); }
  }
  /* оболочка с окном: эллипсоид с показателем n, окно вокруг направления dir до угла th(φ); толщина t; виден срез бислоя */
  shell({ r, n = 2, dir = [0, 0, 1], th = 0, t = .1, co, ci, id = this.id, lip = 60, seg = [64, 40], kind = 0, rimc = null, noise = 0, ns = 1, seed = 0, skip = null, gap = null, pre = null, warp = null }) {
    const [ex, ey, ez] = frameZ(dir), thf = typeof th === 'function' ? th : () => th;
    const D = (th, ph) => { const s = Math.sin(th), a = Math.cos(ph) * s, b = Math.sin(ph) * s, c = Math.cos(th); return [ex[0] * a + ey[0] * b + ez[0] * c, ex[1] * a + ey[1] * b + ez[1] * c, ex[2] * a + ey[2] * b + ez[2] * c]; };
    const S = (th, ph, off) => { const d = D(th, ph), k = Math.pow(Math.pow(Math.abs(d[0] / r[0]), n) + Math.pow(Math.abs(d[1] / r[1]), n) + Math.pow(Math.abs(d[2] / r[2]), n), -1 / n); let p = mul(d, k);
      if (noise) p = mul(p, 1 + noise * n3(d[0] * 2.2 * ns + seed, d[1] * 2.2 * ns, d[2] * 2.2 * ns));
      if (off) { const g = norm([0, 1, 2].map(i => Math.sign(p[i]) * Math.pow(Math.abs(p[i] / r[i]), n - 1) / r[i])); p = sub(p, mul(g, off)); } return warp ? warp(p) : p; };
    if (pre) pre(S); const [nu, nv] = seg, sk = skip && ((u, v) => { const ph = u * TAU, t0 = thf(ph); return skip(ph, t0 + (Math.PI - t0) * v); }), F = off => (u, v) => { const ph = u * TAU, t0 = thf(ph); return S(t0 + (Math.PI - t0) * v, ph, off); };
    this.grid(nu, nv, F(0), { c: co, m: [id, T_L, lip, 0], wrap: true, flip: true, skip: sk });
    if (ci) this.grid(nu, nv, F(t), { c: ci, m: [id, T_L, lip, Math.max(...r) > 3 ? 1 : 0], wrap: true, flip: false, skip: sk });
    if (ci && thf(0) > .001) { let L = 0, pr = null; const nr = nu * 2, A = [], B = [], NN = [], U = []; for (let i = 0; i <= nr; i++) { const ph = i / nr * TAU, t0 = thf(ph), a = S(t0, ph, 0), b = S(t0, ph, t), q = S(t0 + .03, ph, 0); if (pr) L += len(sub(a, pr)); pr = a; A.push(a); B.push(b); NN.push(norm(sub(a, q))); U.push(L / t); }
      const k = Math.round(L / t / .36) * .36 / (L / t), bs = this.n; for (let i = 0; i <= nr; i++) { this.v(A[i], NN[i], rimc || co, [id, T_R, kind, 0], U[i] * k, 0); this.v(B[i], NN[i], rimc || co, [id, T_R, kind, 0], U[i] * k, 1); }
      for (let i = 0; i < nr; i++) { if (gap && gap((i + .5) / nr * TAU)) continue; const a = bs + i * 2; this.t(a, a + 1, a + 3); this.t(a, a + 3, a + 2); } }
    return { at: (ph, off = t / 2) => { const t0 = thf(ph), p = S(t0, ph, off), q = S(t0, ph, off + .05); return { p, n: norm(sub(p, q)), f: norm(sub(S(t0, ph, 0), S(t0 + .03, ph, 0))) }; }, S };
  }
  /* лист с просветом (цистерна ЭПР): fn(u, v, w) → точка, w ∈ [-1, 1] — поперёк */
  sheet(nu, nv, fn, { co, id = this.id, lip = 70, th = .24, rimc = null, kind = 1 }) {
    const e = .02, up = sub(fn(.5, .5, 1), fn(.5, .5, -1)), nn = cross(sub(fn(.5 + e, .5, 1), fn(.5 - e, .5, 1)), sub(fn(.5, .5 + e, 1), fn(.5, .5 - e, 1))), pos = dot(up, nn) > 0;
    this.grid(nu, nv, (u, v) => fn(u, v, 1), { c: co, m: [id, T_L, lip, 0], flip: !pos }); this.grid(nu, nv, (u, v) => fn(u, v, -1), { c: co, m: [id, T_L, lip, 0], flip: pos });
    const edge = (k, f, inn) => { let L = 0, pr = null; const b = this.n; for (let i = 0; i <= k; i++) { const s = i / k, a = f(s, 1), z = f(s, -1), q = inn(s), nn = norm(sub(mul(add(a, z), .5), q)); if (pr) L += len(sub(a, pr)); pr = a; this.v(a, nn, rimc || co, [id, T_R, kind, 0], L / th, 0); this.v(z, nn, rimc || co, [id, T_R, kind, 0], L / th, 1); } for (let i = 0; i < k; i++) { const a = b + i * 2; this.t(a, a + 1, a + 3); this.t(a, a + 3, a + 2); } };
    edge(nu, (s, w) => fn(s, 0, w), s => fn(s, .04, 0)); edge(nu, (s, w) => fn(s, 1, w), s => fn(s, .96, 0)); edge(nv, (s, w) => fn(0, s, w), s => fn(.04, s, 0)); edge(nv, (s, w) => fn(1, s, w), s => fn(.96, s, 0));
  }
  tube(P, r, { c, m, seg = 8, sub: K = 6, closed = false, rf = null, end = false, us = 1, raw = false }) {
    const pts = raw ? P : spline(P, K, closed), n = pts.length, tg = pts.map((p, i) => norm(sub(pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)])));
    let x = frameZ(tg[0])[0]; const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + len(sub(pts[i], pts[i - 1]))); const tot = L[n - 1], b = this.n, cf = typeof c === 'function';
    for (let i = 0; i < n; i++) { x = norm(sub(x, mul(tg[i], dot(x, tg[i])))); const y = cross(tg[i], x), R = r * (rf ? rf(L[i] / tot) : 1); for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, d = add(mul(x, Math.cos(a)), mul(y, Math.sin(a))); this.v(add(pts[i], mul(d, R)), d, cf ? c(L[i] / tot, L[i]) : c, m, (end ? tot - L[i] : L[i]) * us, j / seg); } }
    const W = seg + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = b + i * W + j; this.t(a, a + 1, a + W + 1); this.t(a, a + W + 1, a + W); }
    if (!closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const R = r * (rf ? rf(i ? 1 : 0) : 1), k = this.v(add(pts[i], mul(tg[i], R * s * .6)), mul(tg[i], s), cf ? c(i ? 1 : 0, L[i]) : c, m, (end ? tot - L[i] : L[i]) * us, 0); for (let j = 0; j < seg; j++) this.t(k, b + i * W + j, b + i * W + j + 1); }
    return { pts, L, tot };
  }
  ball(p, r, c, m, { lv = 2, amp = 0, fr = 1, seed = 0, s = null } = {}) { const g = ICO[lv], b = this.n; g.v.forEach(d => { const k = r * (1 + (amp ? amp * n3(d[0] * fr + seed, d[1] * fr + seed * .7, d[2] * fr) : 0)), q = s ? [d[0] * k * s[0], d[1] * k * s[1], d[2] * k * s[2]] : mul(d, k); this.v(add(p, q), s ? norm([d[0] / s[0], d[1] / s[1], d[2] / s[2]]) : d, c, m); }); g.f.forEach(f => this.t(b + f[0], b + f[1], b + f[2])); }
  box(p, h, c, m) { const F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]; F.forEach(([a, s]) => { const n = [0, 0, 0]; n[a] = s; const u = (a + 1) % 3, w = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const v = p.slice(); v[a] += s * h[a]; v[u] += x * h[u]; v[w] += y * h[w]; return this.v(v, n, c, m); }); this.t(q[0], q[1], q[2]); this.t(q[0], q[2], q[3]); }); }
}
function spline(P, K = 6, closed = false) { if (P.length < 3 && !closed) { const o = []; for (let i = 0; i <= K; i++) o.push(lerp3(P[0], P[1], i / K)); return o; } const n = P.length, o = [], g = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)], N = closed ? n : n - 1;
  for (let i = 0; i < N; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let k = 0; k < K; k++) { const t = k / K, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(closed ? o[0].slice() : P[n - 1].slice()); return o; }
const fib = (n, k) => { const y = 1 - 2 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; };

/* ---------- матрицы 4×4 (по столбцам) ---------- */
const m4mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
const look = (e, t, up = [0, 1, 0]) => { const z = norm(sub(e, t)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const persp = (f, a, n, r, ox = 0, oy = 0) => new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, ox, oy, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);
const orthoM = (R, n, f) => new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

const VS = `#version 300 es
precision highp float;precision highp int;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;layout(location=4) in vec2 aU;
layout(location=5) in vec4 iP;layout(location=6) in vec4 iC;layout(location=7) in vec4 iM;
uniform mat4 uVP,uV;uniform float uT,uInst,uSwell,uSway;uniform vec4 uFx[64];uniform vec4 uPos[64];uniform vec4 uTn[64];uniform vec3 uCR;
out vec3 vL,vN,vV;out vec4 vC;flat out vec4 vM;flat out vec4 vT;out vec2 vU;
void main(){vec3 p=aP;vec4 m=aM*255.;vC=aC;vec3 n=aN;
 if(uInst>.5){p=aP*iP.w+iP.xyz;vC=iC;m=iM*255.;vL=aP*iP.w;}else vL=aP;
 int id=int(m.x+.5);vec4 fx=uFx[id];
 vT=vec4(0.);if(uInst<.5){p=p*uPos[id].w+uPos[id].xyz;vT=uTn[id];}
 if(uSwell>0.){float e=length(p/uCR);p*=1.+uSwell*smoothstep(.62,1.,e)*(1.-step(1.6,e));}
 p+=sin(uT*vec3(.61,.53,.47)+p.yzx*.55)*uSway;
 vM=m;vU=aU;vN=n;vec4 v=uV*vec4(p,1.);vV=v.xyz;gl_Position=uVP*vec4(p,1.);}`;
const FSG = `#version 300 es
precision highp float;precision highp int;
in vec3 vL,vN,vV;in vec4 vC;flat in vec4 vM;flat in vec4 vT;in vec2 vU;
uniform mat4 uV;uniform vec4 uFx[64];uniform float uT,uTrail,uDim,uShadow;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec4 beads(vec3 p){vec3 g=floor(p-.5);float d=9.;vec3 r=vec3(0);for(int i=0;i<8;i++){vec3 c=g+vec3(i&1,(i>>1)&1,i>>2);vec3 e=p-(c+.5+(h33(c+91.)-.5)*.62);float l=dot(e,e);if(l<d){d=l;r=e;}}return vec4(r,sqrt(d));}
float head(vec2 p,float r){return 1.-smoothstep(r-.02,r+.02,length(p));}
void main(){int id=int(vM.x+.5),ty=int(vM.y+.5);vec4 fx=uFx[id];
 if(uShadow>.5&&(id==1||id==3||id==4))discard;
 if(fx.x>.003){float h=h13(floor(vL*14.)+3.);if(h<fx.x*1.02)discard;}
 vec3 c=pow(vC.rgb,vec3(2.2));vec3 N=normalize(vN);if(ty!=2&&!gl_FrontFacing&&ty==8)N=-N;float a=.18;
 if(ty==8){vec2 q=vU*vec2(1.,1.1547);vec2 f=vec2(q.x+.5*mod(floor(q.y),2.),q.y);if(length((fract(f)-.5)*vec2(1.,.866))<.27)discard;}
 if(ty==4){float s=vM.z*.02;if(vU.x<s*(.5+.5*sin(uT*.55+vM.w*2.1)))discard;}
 if(ty==5){if(vU.x>uTrail)discard;}
 if(uShadow<.5){
 if(ty==0||ty==1){float k=vM.z/8.;if(k>.0){vec3 q=vL*k;float fw=length(fwidth(q));float fd=1.-smoothstep(.1,.42,fw);if(fd>.01){vec4 b=beads(q);vec3 t=b.xyz-N*dot(b.xyz,N);float s=ty==1?1.5:.9;float qt=ty==1&&vM.w>.5?.3:1.;N=normalize(N+t*s*fd*qt);float g=smoothstep(.72,.22,b.w);c*=mix(1.,mix(ty==1?.55:.7,1.12,g),fd*qt);if(ty==1)c*=mix(1.,.9+.2*h13(floor(q)),fd*qt);}}a=ty==1?.3:.16;}
 else if(ty==2){float y=vU.y,x=vU.x;vec3 tail=vec3(.93,.72,.38);float fd=1.-smoothstep(.25,.9,fwidth(x)*3.);
  if(vM.z<.5){float r=.155;vec2 q=vec2((fract(x/.36)-.5)*.36,0.);float h=max(head(q+vec2(0,y-.17),r),head(q+vec2(0,y-.83),r));float tl=.82+.18*sin(x/.36*TAUX*2.+1.57);vec3 tc=tail*mix(1.,tl,fd)*(1.-.35*smoothstep(.06,.0,abs(y-.5)));vec2 e=q+vec2(0,y<.5?y-.17:y-.83);c=mix(mix(tc,c,.12),c*(1.12-1.8*dot(e,e)/(r*r)*.25),max(h,1.-smoothstep(.0,.3,min(y,1.-y))*fd-(1.-fd)*.55));}
  else{float yy=min(y,1.-y)/.27;if(yy<1.){float w=.12;vec2 q=vec2((fract(x/w)-.5)*w,0.);float h=max(head((q+vec2(0,(yy-.2)*.27))/.055*.155,.155),head((q+vec2(0,(yy-.8)*.27))/.055*.155,.155));c=mix(tail*.9,c,max(h,1.-fd));}else c=mix(c,vec3(1.),.35)*.9;}a=.12;}
 else if(ty==3||ty==5){a=ty==5?.92:.8;if(ty==5)c*=.8+.45*smoothstep(.6,.0,uTrail-vU.x);}
 else if(ty==4){float fd=1.-smoothstep(.2,.8,fwidth(vU.y)*13.);float s=sin(vU.y*TAUX*13.),d=step(.5,fract(vU.x*7.+vU.y*1.5));c*=mix(1.,(.8+.22*s)*(.86+.28*d),fd);a=.25;}
 else if(ty==6){float fd=1.-smoothstep(.25,.9,fwidth(vU.x)*vM.z*.1);c*=mix(1.,.78+.3*sin((vU.x*vM.z*.1+vU.y)*TAUX),fd);}
 else if(ty==7){float f=fract(vU.x*vM.z*.1);float fd=1.-smoothstep(.2,.8,fwidth(vU.x*vM.z*.1));float g=smoothstep(.5,.12,abs(f-.5));c*=mix(1.,.55+.6*g,fd);}
 }
 float hl=fx.y;if(vT.a>0.){float g=dot(c,vec3(.3,.6,.1));c=mix(c,pow(vT.rgb,vec3(2.2))*(.34+1.45*g)+vec3(.05)*g*g,vT.a);}
 if(uDim>0.&&id>0&&id<20){float g=dot(c,vec3(.3,.6,.1));c=mix(c,mix(vec3(g),c,.35),uDim*(1.-hl));}
 c+=c*hl*.12;o0=vec4(pow(c,vec3(1./2.2)),a);o1=vec4(normalize(mat3(uV)*N)*.5+.5,1.);o2=vec4(vM.x/255.,hl,float(ty)/255.,1.);}`.replace(/TAUX/g, '6.2831853');
const VSQ = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const COMMON = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D tD;uniform vec4 uPr;uniform vec2 uPz,uPx;uniform float uSplit;
vec2 loc(vec2 u){return uSplit<.5?u:uSplit<1.5?vec2(fract(u.x*2.),u.y):vec2(u.x,fract(u.y*2.));}
vec2 glo(vec2 l,vec2 u){return uSplit<.5?l:uSplit<1.5?vec2((clamp(l.x,.002,.998)+floor(u.x*2.))*.5,l.y):vec2(l.x,(clamp(l.y,.002,.998)+floor(u.y*2.))*.5);}
float lz(float d){return uPz.y/((d*2.-1.)+uPz.x);}
vec3 vp(vec2 u){float z=lz(texture(tD,u).r);vec2 n=loc(u)*2.-1.;return vec3((n+uPr.zw)*uPr.xy*z,-z);}`;
const FSAO = COMMON + `uniform sampler2D tN;uniform float uR;uniform vec2 uF;out float o;
void main(){float d0=texture(tD,uv).r;if(d0>=1.){o=1.;return;}vec3 P=vp(uv),N=normalize(texture(tN,uv).xyz*2.-1.);float z=-P.z;
 float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float s=0.,w=0.;vec2 l=loc(uv);
 for(int i=0;i<14;i++){float f=(float(i)+rn)/14.;float R=uR*mix(.12,1.,f*f)*(i%3==0?2.6:1.);float a=(float(i)*2.399963+rn*6.283);vec2 q=l+vec2(cos(a),sin(a))*uF*R/z*.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;vec3 S=vp(glo(q,uv))-P;float L=length(S)+1e-4;float k=max(0.,dot(N,S/L)-.12)*(1.-smoothstep(R*.8,R*2.6,L));s+=k;w+=1.;}
 o=clamp(1.-1.75*s/max(w,1.),0.,1.);o=o*o*.55+o*.45;}`;
const FSBL = COMMON + `uniform sampler2D tA;out float o;void main(){float z=lz(texture(tD,uv).r),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=uv+(vec2(i,j)+.5)*uPx;float k=exp(-abs(lz(texture(tD,q).r)-z)*6./max(1.,z*.12));s+=texture(tA,q).r*k;w+=k;}o=w>.001?s/w:texture(tA,uv).r;}`;
const FSC = COMMON + `uniform sampler2D tC,tN,tI,tA;uniform highp sampler2DShadow tS;uniform mat4 uSM;uniform vec3 uL,uBg0,uBg1,uHi;uniform float uDark,uFog,uSc,uRef,uLine;out vec4 o;
float shd(vec3 P,vec3 N){vec4 s=uSM*vec4(P+N*.05*uSc,1.);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;float rn=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;float r=0.;for(int i=0;i<8;i++){float a=float(i)*2.4+rn,k=sqrt((float(i)+.5)/8.)*.0042;r+=texture(tS,vec3(q.xy+vec2(cos(a),sin(a))*k,q.z-.0018));}return r/8.;}
void main(){vec2 l=loc(uv);vec2 e=(l-vec2(.5,.52))*vec2(1.15,1.);vec3 bg=mix(uBg0,uBg1,smoothstep(.05,.85,length(e)));
 vec4 I=texture(tI,uv);float d=texture(tD,uv).r;vec4 C=texture(tC,uv);float gl=0.;for(int i=0;i<12;i++){float a=float(i)*.5236;gl+=texture(tI,uv+vec2(cos(a),sin(a))*uPx*(i%2==0?2.5:6.)).g;}gl/=12.;
 if(d>=1.){vec3 c=mix(bg,uHi,gl*.75);o=vec4(c,1.);return;}
 vec3 P=vp(uv),N=normalize(texture(tN,uv).xyz*2.-1.);float ao=texture(tA,uv).r,z=-P.z;vec3 al=pow(C.rgb,vec3(2.2));vec3 V=normalize(-P),H=normalize(uL+V);
 float sh=shd(P,N);float nl=dot(N,uL),df=clamp(nl*.62+.38,0.,1.);df*=df;vec3 sky=mix(vec3(.88,.94,1.),vec3(.34,.46,.66),uDark),gr=mix(vec3(.86,.78,.72),vec3(.16,.13,.24),uDark);
 vec3 amb=mix(gr,sky,N.y*.5+.5)*mix(.74,.62,uDark);vec3 key=mix(vec3(1.05,1.,.92),vec3(1.05,.98,.9),uDark)*mix(.98,1.08,uDark);
 float s2=mix(.3,1.,sh);vec3 c=al*(amb*mix(vec3(ao),vec3(1.),al*.25*ao)+key*df*s2*mix(.55,1.,ao));float fr=pow(1.-max(dot(N,V),0.),3.);
 c+=(C.a<.5?C.a:.1)*pow(max(dot(N,H),0.),38.)*sh*ao*.9;c+=fr*ao*mix(vec3(.16,.2,.26),vec3(.16,.3,.5),uDark)*mix(vec3(.7),vec3(1.),al);
 if(C.a>.5)c=al*mix(1.15,1.9,uDark)*(.75+.35*df)+al*fr;
 float ed=0.;vec3 id=vec3(I.r,0.,0.);for(int i=0;i<4;i++){vec2 q=uv+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*uPx;float zq=lz(texture(tD,q).r);ed=max(ed,smoothstep(.035,.13,(zq-z)/z*uRef/max(z,.001)*.35));}
 c*=1.-ed*mix(.42,.5,uDark)*uLine;
 c=mix(c,uHi*uHi*1.6,clamp((gl-I.g)*1.1,0.,.8));c+=uHi*uHi*I.g*.045;
 float fg=1.-exp(-max(0.,z-uRef)/min(uRef,14.)*uFog*.62);c=mix(c,pow(mix(bg,vec3(.80,.86,.93),.12*(1.-uDark)),vec3(2.2)),fg*.86);
 c=c*(1.+c*.12)/(1.+c*.33);o=vec4(pow(max(c*1.12,0.),vec3(1./2.2)),1.);}`;
const FSF = COMMON + `uniform sampler2D tC;uniform float uFocus,uAp;out vec4 o;float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float coc(float z){return clamp(abs(z-uFocus)/z*uAp,0.,1.);}
void main(){vec3 c=texture(tC,uv).rgb;float a=lum(texture(tC,uv+vec2(-1,-1)*uPx).rgb),b=lum(texture(tC,uv+vec2(1,-1)*uPx).rgb),d=lum(texture(tC,uv+vec2(-1,1)*uPx).rgb),e=lum(texture(tC,uv+uPx).rgb),m=lum(c);
 float mn=min(m,min(min(a,b),min(d,e))),mx=max(m,max(max(a,b),max(d,e)));vec2 di=vec2(-((a+b)-(d+e)),((a+d)-(b+e)));float rd=max((a+b+d+e)*.03125,.0078);di=clamp(di/(min(abs(di.x),abs(di.y))+rd),-6.,6.)*uPx;
 vec3 r1=.5*(texture(tC,uv+di*(1./3.-.5)).rgb+texture(tC,uv+di*(2./3.-.5)).rgb),r2=r1*.5+.25*(texture(tC,uv-di*.5).rgb+texture(tC,uv+di*.5).rgb);float l2=lum(r2);c=(l2<mn||l2>mx)?r1:r2;
 if(uAp>.01){float z=lz(texture(tD,uv).r);float k=coc(z);float rn=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;vec3 s=c;float w=1.;for(int i=0;i<22;i++){float A=float(i)*2.4+rn,R=sqrt((float(i)+.5)/22.);vec2 q=uv+vec2(cos(A),sin(A))*uPx*R*11.;float zq=lz(texture(tD,q).r),kq=coc(zq);float t=smoothstep(R-.12,R+.12,zq<z?kq:min(k,kq));s+=texture(tC,q).rgb*t;w+=t;}c=s/w;}
 o=vec4(c,1.);}`;

class Engine {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }); if (!gl) throw new Error('webgl2'); const ri = gl.getExtension('WEBGL_debug_renderer_info'); if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gl.getParameter(ri ? ri.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')) throw new Error('webgl2: программная отрисовка');
    this.pG = this.prog(VS, FSG); this.pA = this.prog(VSQ, FSAO); this.pB = this.prog(VSQ, FSBL); this.pC = this.prog(VSQ, FSC); this.pF = this.prog(VSQ, FSF); this.vq = gl.createVertexArray();
    this.SZ = 2048; this.sT = this.tex(gl.DEPTH_COMPONENT24, this.SZ, this.SZ, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.sF = this.fbo([], this.sT); this.q = 1; this.w = 0;
    const g = new Geo(); g.ball([0, 0, 0], 1, '#ffffff', [0, 0, 0, 0], { lv: 2 }); this.balls = this.mesh(g, true);
    const h = new Geo(); h.grid(20, 12, (u, v) => { const a = u * TAU, t = v * Math.PI, r = Math.sin(t), z = .42 * Math.cos(t) * (.42 + 1.25 * r * r * (1.12 - r)); return [r * Math.cos(a), z, r * Math.sin(a)]; }, { c: '#ffffff', m: [0, 0, 0, 0], wrap: true, flip: true }); this.discs = this.mesh(h, true);
    this.fxA = new Float32Array(256); this.fxB = new Float32Array(256); this.trail = null; this.light = norm([-.42, .62, .66]);
  }
  sh(t, s) { const gl = this.gl, o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + s.split('\n').slice(0, 4).join('|')); return o; }
  prog(v, f) { const gl = this.gl, p = gl.createProgram(); gl.attachShader(p, this.sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, this.sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  tex(f, w, h, flt) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, flt || gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  fbo(cs, d) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); cs.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c, 0)); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); gl.drawBuffers(cs.length ? cs.map((c, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]); return f; }
  attr(o, st, inst) { const gl = this.gl; [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20], [4, 2, gl.FLOAT, false, 24]].forEach(([l, n, t, z, of]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, z, 32, of); }); }
  mesh(g, inst) { const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(g.ab, 0, g.n * 32), gl.STATIC_DRAW); this.attr();
    let ib = null; if (inst) { ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); [[5, 4, gl.FLOAT, false, 0], [6, 4, gl.UNSIGNED_BYTE, true, 16], [7, 4, gl.UNSIGNED_BYTE, true, 20]].forEach(([l, n, t, z, of]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, z, 24, of); gl.vertexAttribDivisor(l, 1); }); }
    const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.ix.subarray(0, g.m), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, vb, eb, ib, m: g.m, n: g.n }; }
  free(o) { if (!o) return; const gl = this.gl; gl.deleteVertexArray(o.vao); gl.deleteBuffer(o.vb); gl.deleteBuffer(o.eb); }
  size(w, h) { w = Math.max(16, w | 0); h = Math.max(16, h | 0); if (w === this.w && h === this.h) return; const gl = this.gl; (this.ts || []).forEach(t => gl.deleteTexture(t)); (this.fs || []).forEach(f => gl.deleteFramebuffer(f)); this.w = w; this.h = h; this.cv.width = w; this.cv.height = h; const a = this.aw = w >> 1, b = this.ah = h >> 1;
    this.c0 = this.tex(gl.RGBA8, w, h); this.c1 = this.tex(gl.RGB10_A2, w, h); this.c2 = this.tex(gl.RGBA8, w, h); this.dt = this.tex(gl.DEPTH_COMPONENT24, w, h); this.a0 = this.tex(gl.R8, a, b, gl.LINEAR); this.a1 = this.tex(gl.R8, a, b, gl.LINEAR); this.ct = this.tex(gl.RGBA8, w, h, gl.LINEAR); this.ts = [this.c0, this.c1, this.c2, this.dt, this.a0, this.a1, this.ct];
    this.fG = this.fbo([this.c0, this.c1, this.c2], this.dt); this.f0 = this.fbo([this.a0]); this.f1 = this.fbo([this.a1]); this.fC = this.fbo([this.ct]); this.fs = [this.fG, this.f0, this.f1, this.fC]; }
  /* список экземпляров: [x, y, z, r, '#цвет', id, тип, параметр] */
  upload(mesh, L) { const gl = this.gl, n = L.length, ab = new ArrayBuffer(n * 24), f = new Float32Array(ab), b = new Uint8Array(ab); for (let i = 0; i < n; i++) { const e = L[i], j = i * 6, k = i * 24, c = typeof e[4] === 'string' ? hex(e[4]) : e[4]; f[j] = e[0]; f[j + 1] = e[1]; f[j + 2] = e[2]; f[j + 3] = e[3]; b[k + 16] = c[0]; b[k + 17] = c[1]; b[k + 18] = c[2]; b[k + 19] = 255; b[k + 20] = e[5]; b[k + 21] = e[6]; b[k + 22] = e[7]; } gl.bindBuffer(gl.ARRAY_BUFFER, mesh.ib); gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW); return n; }
  geom(P, S, fx, st, balls, discs, trail) { const gl = this.gl, u = P.u; gl.uniform4fv(u.uFx, fx); gl.uniform4fv(u.uPos, st.pos); gl.uniform4fv(u.uTn, st.tn); gl.uniform1f(u.uSwell, 0); gl.uniform1f(u.uInst, 0); for (const m of [S.mesh, S.layer]) if (m) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.m, gl.UNSIGNED_INT, 0); } if (trail && this.trail) { gl.uniform1f(u.uTrail, this.trail.p); gl.bindVertexArray(this.trail.vao); gl.drawElements(gl.TRIANGLES, this.trail.m, gl.UNSIGNED_INT, 0); }
    gl.uniform1f(u.uInst, 1); for (const [ms, L] of [[this.balls, balls], [this.discs, discs]]) if (L && L.length) { const n = this.upload(ms, L); gl.bindVertexArray(ms.vao); gl.drawElementsInstanced(gl.TRIANGLES, ms.m, gl.UNSIGNED_INT, 0, n); } }
  render(S, cam, t, th, views, split) {
    const gl = this.gl, w = this.w, h = this.h, V = look(cam.e, cam.t), sw = split === 1 ? w >> 1 : w, shh = split === 2 ? h >> 1 : h, asp = sw / shh, f = 1 / Math.tan(cam.fov / 2), nr = cam.d * .06, fr = cam.d * 6 + 60, Pm = persp(f, asp, nr, fr, cam.ox, cam.oy), VP = m4mul(Pm, V); this.V = V; this.VP = VP; this.asp = asp;
    const us = P => { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSway, S.sway == null ? .02 : S.sway * Math.min(1, cam.d / 9)); gl.uniform3fv(u.uCR, S.cr || [1e3, 1e3, 1e3]); };
    /* тень */
    const R = Math.min(S.R || 13, cam.d * .75), LV = look(add(cam.t, mul(this.light, 40)), cam.t), NM = m4mul(orthoM(R, 1, 80), LV); us(this.pG); const u = this.pG.u; const redo = S !== this.sS || (this.fr = (this.fr | 0) + 1) % (this.lite ? 6 : 2) === 0; if (redo) { this.sS = S; this.SM = NM; } const SM = this.SM; gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sF); gl.viewport(0, 0, this.SZ, this.SZ); if (redo) gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.uVP, false, SM); gl.uniform1f(u.uShadow, 1); gl.uniform1f(u.uDim, 0); gl.uniform1f(u.uTrail, 0); if (redo) this.geom(this.pG, S, views[0].fx, views[0].st, views[0].balls, views[0].discs, false);
    /* буферы поверхности */
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fG); gl.viewport(0, 0, w, h); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [.5, .5, 1, 1]); gl.clearBufferfv(gl.COLOR, 2, [0, 0, 0, 0]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uShadow, 0);
    views.forEach((v, i) => { if (split) gl.viewport(split === 1 ? i * sw : 0, split === 2 ? (1 - i) * shh : 0, sw, shh); gl.uniform1f(u.uDim, v.dim || 0); this.geom(this.pG, S, v.fx, v.st, v.balls, v.discs, true); });
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vq); const A = -(fr + nr) / (fr - nr), pz = [-A, 2 * fr * nr / (fr - nr) ];
    const full = (P, fb, W, H, tx) => { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); tx.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], i); }); gl.uniform4f(P.u.uPr, asp / f, 1 / f, cam.ox, cam.oy); gl.uniform2fv(P.u.uPz, [-pz[0], -pz[1]]); gl.uniform2f(P.u.uPx, 1 / W, 1 / H); gl.uniform1f(P.u.uSplit, split); };
    const go = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    full(this.pA, this.f0, this.aw, this.ah, [['tD', this.dt], ['tN', this.c1]]); gl.uniform1f(this.pA.u.uR, S.ao ? S.ao * Math.min(1, cam.d / 20) : .55 * Math.min(1, cam.d / 20)); gl.uniform2f(this.pA.u.uF, f / asp, f); go();
    full(this.pB, this.f1, this.aw, this.ah, [['tD', this.dt], ['tA', this.a0]]); go();
    full(this.pC, this.fC, w, h, [['tD', this.dt], ['tC', this.c0], ['tN', this.c1], ['tI', this.c2], ['tA', this.a1], ['tS', this.sT]]); const c = this.pC.u, IV = V, L = this.light, lv = [0, 1, 2].map(i => IV[i] * L[0] + IV[4 + i] * L[1] + IV[8 + i] * L[2]);
    const e = cam.e, inv = new Float32Array([V[0], V[4], V[8], 0, V[1], V[5], V[9], 0, V[2], V[6], V[10], 0, e[0], e[1], e[2], 1]); gl.uniformMatrix4fv(c.uSM, false, m4mul(SM, inv)); gl.uniform3fv(c.uL, lv); const bg = (S.bg && S.bg[th.dark]) || th; gl.uniform3fv(c.uBg0, bg.bg0); gl.uniform3fv(c.uBg1, bg.bg1); gl.uniform3fv(c.uHi, th.hi); gl.uniform1f(c.uDark, th.dark); gl.uniform1f(c.uFog, th.dark && S.fogD ? S.fogD : S.fog == null ? 1 : S.fog); gl.uniform1f(c.uSc, Math.min(1, cam.d / 20)); gl.uniform1f(c.uRef, cam.d); gl.uniform1f(c.uLine, S.line == null ? 1 : S.line); go();
    full(this.pF, null, w, h, [['tD', this.dt], ['tC', this.ct]]); gl.uniform1f(this.pF.u.uFocus, cam.d); gl.uniform1f(this.pF.u.uAp, this.lite ? 0 : cam.ap); go(); gl.bindVertexArray(null);
  }
  pick(x, y) { const gl = this.gl, b = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fG); gl.readBuffer(gl.COLOR_ATTACHMENT2); gl.readPixels(clamp(x * this.w | 0, 0, this.w - 1), clamp((1 - y) * this.h | 0, 0, this.h - 1), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return b[0]; }
}
/* Детали: белки, рибосома, митохондрия, пузырьки, ДНК */
const PAL = { pm: '#5C8FCB', pmI: '#A9C1DF', head: '#5C8FCB', nuc: '#7C8FC4', nucI: '#A7B2DC', er: '#7FB2D9', ribo: '#7A67D8', ribo2: '#9C8CE8', gol: ['#F0CF7A', '#EDBE5F', '#E8AC4E', '#E29845', '#DB8541'], mito: '#D98C72', mitoI: '#EBB49C', cri: '#E79C80', mt: '#2E8E9E', act: '#6E8FB2', ifi: '#B08A52', lys: '#E58C88', enz: '#C0392B', ee: '#F0A874', le: '#E5936A', per: '#86BC80', aut: '#B49AD6', gran: '#F1D25C', prot: '#8595A6', prot2: '#B3BFCB', chan: '#2E9B57', pump: '#C8432F', carr: '#7C4DBE', aqp: '#3B9BD6', rec: '#E8912A', mrna: '#D2452F', chr: ['#6C7FB5', '#8D77BE', '#5E93AE', '#A98BB4', '#7E9A8D', '#B59A78'], hi: '#E07B00' };
const P0 = (id, k = 0) => [id, T_P, k, 0];
const Parts = {
  ribosome(g, p, d, id, s = 1) { const B = frameZ(d); g.at(mat(p, B, s), () => { g.ball([0, 0, .055], .082, PAL.ribo, P0(id, 160), { lv: 1, amp: .16, fr: 2.2, seed: p[0] }); g.ball([0, .015, .145], .06, PAL.ribo2, P0(id, 160), { lv: 1, amp: .16, fr: 2, seed: p[1], s: [1.25, .8, .8] }); }); },
  /* пучок трансмембранных спиралей */
  bundle(g, M, id, { n = 6, R = .2, r = .085, h = .5, c, tilt = .25, off = 0, top = 0, k = 90 }) { g.at(M, () => { for (let i = 0; i < n; i++) { const a = i / n * TAU + off, x = Math.cos(a), y = Math.sin(a), t = tilt; g.tube([[x * R - y * t * .1, y * R + x * t * .1, -h / 2], [x * R * 1.05, y * R * 1.05, 0], [x * R + y * t * .1, y * R - x * t * .1, h / 2]], r, { c, m: [id, T_ROPE, 90, 0], seg: 10, sub: 5 }); if (top) g.ball([x * R, y * R, h / 2 + .02], top, c, P0(id, k), { lv: 1, amp: .15, fr: 2, seed: i }); } }); },
  channel(g, M, id) { this.bundle(g, M, id, { n: 5, R: .2, r: .1, h: .62, c: PAL.chan, top: .11 }); },
  pump(g, M, id) { this.bundle(g, M, id, { n: 7, R: .2, r: .085, h: .5, c: PAL.pump }); g.at(M, () => { g.ball([0, 0, 0], .13, PAL.pump, P0(id, 90), { lv: 2, amp: .1 }); g.ball([.02, .1, -.5], .23, '#D9644F', P0(id, 90), { lv: 2, amp: .2, fr: 2 }); g.ball([-.16, -.13, -.62], .19, '#B53A28', P0(id, 90), { lv: 2, amp: .2, fr: 2, seed: 4 }); g.ball([.17, -.12, -.6], .17, '#E37A62', P0(id, 90), { lv: 2, amp: .2, fr: 2, seed: 7 }); }); },
  carrier(g, M, id) { g.at(M, () => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = s * .15 + Math.cos(a) * .1, y = Math.sin(a) * .13; g.tube([[x + s * .07, y, -.31], [x, y, 0], [x - s * .02, y, .3]], .068, { c: s > 0 ? PAL.carr : '#9468CF', m: [id, T_ROPE, 90, 0], seg: 8, sub: 4 }); } }); },
  aqp(g, M, id) { g.at(M, () => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.tube([[x * .16 + Math.cos(a) * .085, y * .16 + Math.sin(a) * .085, -.25], [x * .16 + Math.cos(a + .4) * .09, y * .16 + Math.sin(a + .4) * .09, .25]], .055, { c: (x * y > 0) ? PAL.aqp : '#6BB6E6', m: [id, T_ROPE, 90, 0], seg: 7, sub: 3 }); } }); },
  receptor(g, M, id) { g.at(M, () => { g.tube([[0, 0, -.42], [0, 0, 0], [0, 0, .35]], .075, { c: PAL.rec, m: [id, T_ROPE, 80, 0] }); g.ball([0, 0, -.45], .15, '#D47F1E', P0(id, 90), { lv: 2, amp: .15, fr: 2 }); for (const s of [-1, 1]) { g.ball([s * .13, 0, .5], .15, PAL.rec, P0(id, 90), { lv: 2, amp: .14, fr: 2, seed: s }); g.ball([s * .24, 0, .74], .13, '#F2AC52', P0(id, 90), { lv: 2, amp: .14, fr: 2, seed: s * 3 }); } g.ball([0, 0, .83], .14, '#F6D34A', P0(id, 90), { lv: 2, amp: .06, fr: 3 }); }); },
  atpsyn(g, p, d, id, s = 1) { g.at(mat(p, frameZ(d), s), () => { g.tube([[0, 0, -.02], [0, 0, .07]], .014, { c: '#C9702B', m: P0(id), seg: 5, sub: 1 }); g.ball([0, 0, .1], .042, '#F0A23C', P0(id), { lv: 1 }); }); },
  mito(g, M, id, { r = [1.9, .86, .86], open = true, sid = id, hi = true } = {}) { g.at(M, () => { const dir = [0, .38, 1], th = open ? 1.2 : 0;
    g.shell({ r, n: 2.5, dir, th, t: .1, co: PAL.mito, ci: open ? PAL.mitoI : null, id, lip: 100, seg: open ? [72, 34] : [40, 30], noise: .02 }); if (!open) return;
    const r2 = r.map(x => x - .17); g.shell({ r: r2, n: 2.5, dir, th: th + .05, t: .075, co: PAL.mitoI, ci: '#F3CDBB', id, lip: 110, seg: [72, 34], noise: .02, rimc: PAL.cri });
    const n = 10; for (let i = 0; i < n; i++) { const x = mix(-r2[0] * .8, r2[0] * .8, i / (n - 1)), k = Math.pow(1 - Math.pow(Math.abs(x / r2[0]), 2.5), .4), s = i % 2 ? 1 : -1, R = r2[1] * k;
      g.at(mat([x, s * R * .17, -.06], rotB(0, .12 * Math.sin(i * 2.1), .1 * Math.sin(i * 1.7))), () => { g.shell({ r: [.1, R * .8, R * .84], n: 3.2, dir: [0, s * .5, 1], th: .62, t: .035, co: PAL.cri, ci: '#B9543C', id, lip: 150, seg: [40, 20], rimc: '#D9785A' });
        for (let j = 0; j < 9; j++) for (const q of [-1, 1]) { const u = (j + .5 + (i % 2) * .25 + q * .2) / 9 * 2 - 1, y = u * R * .66, z = Math.sqrt(Math.max(0, 1 - u * u)) * R * .5; Parts.atpsyn(g, [q * .097, y, z], [q, 0, .15], sid, .62); } }); }
    g.tube(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU; return [-.12 + .13 * Math.cos(a) + .03 * Math.sin(3 * a), -.02 + .1 * Math.sin(a), .56 + .03 * Math.cos(2 * a)]; }), .014, { c: '#5668B8', m: [id, T_ROPE, 200, 0], seg: 6, sub: 4, closed: true }); }); },
  cage(g, p, r, c, id, w = .02) { /* решётка: усечённый икосаэдр */ const { v, f } = ICO[0], E = {}; f.forEach(t => [[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => { E[[t[a], t[b]].sort((x, y) => x - y).join()] = 1; })); const q = (a, b) => mul(norm(lerp3(v[a], v[b], 1 / 3)), r); g.at(mat(p), () => { Object.keys(E).forEach(k => { const [a, b] = k.split(',').map(Number); g.tube([q(a, b), q(b, a)], w, { c, m: P0(id), seg: 5, sub: 2 }); }); f.forEach(([a, b, d]) => [[a, b, d], [b, d, a], [d, a, b]].forEach(([x, y, z]) => g.tube([q(x, y), q(x, z)], w, { c, m: P0(id), seg: 5, sub: 2 }))); }); },
  vesicle(g, p, r, c, id, cage) { g.ball(p, r, c, [id, T_L, 130, 0], { lv: 3 }); if (cage) this.cage(g, p, r * 1.22, cage, id, r * .075); },
  /* двойная спираль вдоль пути; col(s) → цвета цепей и ступеней */
  dna(g, P, id, { r = .2, pitch = 1.15, w = .052, cA = '#3E6FB6', cB = '#7F9CC9', bp = ['#D9A441', '#6BA38C', '#C4645A', '#8C7BC0'], sub: K = 8, phase = 0, open = null, raw = false, rung = 10.5, m = null } = {}) {
    const pts = raw ? P : spline(P, K), L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + len(sub(pts[i], pts[i - 1]))); const tot = L[L.length - 1], N = Math.max(8, Math.round(tot / pitch * 16)), A = [], B = [], C = []; let j = 0, x = null;
    const R = rng(Math.round(tot * 1000) + id); for (let i = 0; i <= N; i++) { const s = tot * i / N; while (j < L.length - 2 && L[j + 1] < s) j++; const u = (s - L[j]) / (L[j + 1] - L[j] || 1), p = lerp3(pts[j], pts[j + 1], u), t = norm(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j)])); x = x ? norm(sub(x, mul(t, dot(x, t)))) : frameZ(t)[0]; const y = cross(t, x), a = s / pitch * TAU + phase, o = open ? open(s / tot) : 0, rr = r * (1 + o * 2.6), a1 = a, a2 = a + 2.45 + o * .7; const q = k => add(p, add(mul(x, Math.cos(k) * rr), mul(y, Math.sin(k) * rr))); A.push(q(a1)); B.push(q(a2)); C.push([s, o]); }
    const mm = m || [id, T_P, 0, 0]; g.tube(A, w, { c: cA, m: mm, seg: 7, raw: true }); g.tube(B, w, { c: cB, m: mm, seg: 7, raw: true });
    const nr = Math.round(tot / pitch * rung); for (let i = 1; i < nr; i++) { const k = i / nr * N, i0 = Math.floor(k), f = k - i0, a = lerp3(A[i0], A[Math.min(N, i0 + 1)], f), b = lerp3(B[i0], B[Math.min(N, i0 + 1)], f); if (C[i0][1] > .12) { const c1 = bp[R() * 4 | 0]; g.tube([a, lerp3(a, b, .22)], w * .5, { c: c1, m: mm, seg: 5, sub: 1 }); g.tube([b, lerp3(b, a, .22)], w * .5, { c: bp[R() * 4 | 0], m: mm, seg: 5, sub: 1 }); continue; } const z = R() * 4 | 0, md = lerp3(a, b, .5), pr = [1, 0, 3, 2][z]; g.tube([a, md], w * .55, { c: bp[z], m: mm, seg: 5, sub: 1 }); g.tube([md, b], w * .55, { c: bp[pr], m: mm, seg: 5, sub: 1 }); }
    return { A, B, tot }; },
  chromosome(g, M, idL, idR, idC, c1, c2, s = 1) { g.at(M, () => { for (const q of [-1, 1]) { const id = q < 0 ? idL : idR; g.tube([[q * .19, .85, .1], [q * .15, .5, .03], [q * .1, .06, 0], [q * .15, -.45, .03], [q * .2, -.8, -.06]].map(p => mul(p, s)), .13 * s, { c: q < 0 ? c1 : c2, m: [id, T_CHR, 60, 0], seg: 12, sub: 6, rf: u => .82 + .3 * Math.sin(u * Math.PI) - .28 * Math.exp(-Math.pow((u - .5) * 14, 2)) }); g.ball([q * .2 * s, .03, 0], .07 * s, '#F1C24A', P0(id, 0), { lv: 1 }); }
      g.tube(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return [Math.cos(a) * .24 * s, .16 * s, Math.sin(a) * .17 * s]; }), .03 * s, { c: '#E8912A', m: P0(idC), seg: 6, sub: 3, closed: true }); }); }
};
/* Органеллы · общие построители мембран для всех объёмных клеток курсов.
   Правила: криста — складка внутренней мембраны, её просвет открыт в межмембранное пространство; в ядерной поре наружная и внутренняя мембраны переходят друг в друга;
   впячивание плазматической мембраны — её продолжение; через мембрану вещества идут только сквозь белки. */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const Org = {
  /* занятые места: сетка по уже построенным вершинам; free(p) истинно, если рядом с p ничего нет */
  occ(g, lo, hi, h = .25, not = {}) { const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), B = new Uint8Array(N[0] * N[1] * N[2]), f = g.f, b = g.b; for (let i = 0; i < g.n; i++) { if (not[b[i * 32 + 20]]) continue; const x = Math.floor((f[i * 8] - lo[0]) / h), y = Math.floor((f[i * 8 + 1] - lo[1]) / h), z = Math.floor((f[i * 8 + 2] - lo[2]) / h); if (x < 0 || y < 0 || z < 0 || x >= N[0] || y >= N[1] || z >= N[2]) continue; B[(z * N[1] + y) * N[0] + x] = 1; }
    return p => { const q = [0, 1, 2].map(i => Math.floor((p[i] - lo[i]) / h)); for (let z = q[2] - 1; z <= q[2] + 1; z++) for (let y = q[1] - 1; y <= q[1] + 1; y++) for (let x = q[0] - 1; x <= q[0] + 1; x++) if (x >= 0 && y >= 0 && z >= 0 && x < N[0] && y < N[1] && z < N[2] && B[(z * N[1] + y) * N[0] + x]) return false; return true; }; },
  /* поле f → поверхность f = lev внутри ящика lo…hi; верхняя грань ящика — плоскость среза, поверхность кончается ровно на ней */
  net(g, f, lo, hi, N, lev, { c, m, sg = 1 }) {
    const [nx, ny, nz] = N, h = [0, 1, 2].map(i => (hi[i] - lo[i]) / N[i]), W = nx + 1, H = ny + 1, V = new Float32Array(W * H * (nz + 1)), at = (i, j, k) => (k * H + j) * W + i, P = (i, j, k) => [lo[0] + i * h[0], lo[1] + j * h[1], lo[2] + k * h[2]], G = Org.grad(f);
    for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V[at(i, j, k)] = f(P(i, j, k)) - lev;
    const X = new Int32Array(nx * ny * nz).fill(-1), ce = (i, j, k) => (k * ny + j) * nx + i, ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cf = typeof c === 'function';
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = [0, 1, 2, 3, 4, 5, 6, 7].map(q => V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); let s = 0; for (const x of v) if (x > 0) s++; if (!s || s === 8) continue;
      const top = k === nz - 1 && new Set([4, 5, 6, 7].map(q => v[q] > 0)).size > 1; let p = [0, 0, 0], n = 0;
      for (const [a, b] of ED) { if (v[a] > 0 === v[b] > 0 || top && a < 4 || top && b < 4) continue; const t = v[a] / (v[a] - v[b]); p = add(p, lerp3([a & 1, a >> 1 & 1, a >> 2], [b & 1, b >> 1 & 1, b >> 2], t)); n++; }
      p = [0, 1, 2].map(q => lo[q] + ([i, j, k][q] + p[q] / n) * h[q]); if (top) p[2] = hi[2]; const p0 = p;
      for (let q = 0; q < 2; q++) { const d = G(p); if (top) d[2] = 0; const L = dot(d, d); if (L > 1e-6) p = sub(p, mul(d, clamp((f(p) - lev) / L, -h[1], h[1]))); if (p[2] > hi[2]) p[2] = hi[2]; } if (len(sub(p, p0)) > h[1] * 1.5) p = p0;
      const nn = mul(norm(G(p)), sg); X[ce(i, j, k)] = g.v(p, nn, cf ? c(p) : c, m, 0, 0); }
    const qd = (a, b, d, e) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; g.t(a, b, d); g.t(a, d, e); };
    for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = V[at(i, j, k)] > 0;
      if (i < nx && j > 0 && j < ny && k > 0 && k < nz && V[at(i + 1, j, k)] > 0 !== v) qd(X[ce(i, j - 1, k - 1)], X[ce(i, j, k - 1)], X[ce(i, j, k)], X[ce(i, j - 1, k)]);
      if (j < ny && i > 0 && i < nx && k > 0 && k < nz && V[at(i, j + 1, k)] > 0 !== v) qd(X[ce(i - 1, j, k - 1)], X[ce(i, j, k - 1)], X[ce(i, j, k)], X[ce(i - 1, j, k)]);
      if (k < nz && i > 0 && i < nx && j > 0 && j < ny && V[at(i, j, k + 1)] > 0 !== v) qd(X[ce(i - 1, j - 1, k)], X[ce(i, j - 1, k)], X[ce(i, j, k)], X[ce(i - 1, j, k)]); }
  },
  grad: (f, e = .004) => p => [(f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]])) / (2 * e), (f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]])) / (2 * e), (f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])) / (2 * e)],
  /* линия f = 0 на плоскости z = zc: замкнутые контуры */
  contour(f, lo, hi, nx, ny, zc) {
    const hx = (hi[0] - lo[0]) / nx, hy = (hi[1] - lo[1]) / ny, V = [], G = Org.grad(f), C = {}, L = {}; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) V.push(f([lo[0] + i * hx, lo[1] + j * hy, zc])); const v = (i, j) => V[j * (nx + 1) + i];
    const cell = (i, j) => { const k = j * nx + i; if (C[k]) return C[k]; const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; let p = [0, 0], n = 0; for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4], x = v(...a), y = v(...b); if (x > 0 === y > 0) continue; const t = x / (x - y); p = [p[0] + mix(a[0], b[0], t), p[1] + mix(a[1], b[1], t)]; n++; } p = [lo[0] + p[0] / n * hx, lo[1] + p[1] / n * hy, zc]; for (let e = 0; e < 3; e++) { const d = G(p); d[2] = 0; p = sub(p, mul(d, f(p) / (dot(d, d) || 1))); } return C[k] = p; };
    const ln = (a, b) => { (L[a] = L[a] || []).push(b); (L[b] = L[b] || []).push(a); }; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { if (i < nx && j > 0 && j < ny && v(i, j) > 0 !== v(i + 1, j) > 0) { cell(i, j - 1); cell(i, j); ln((j - 1) * nx + i, j * nx + i); } if (j < ny && i > 0 && i < nx && v(i, j) > 0 !== v(i, j + 1) > 0) { cell(i - 1, j); cell(i, j); ln(j * nx + i - 1, j * nx + i); } }
    const out = [], used = {}; for (const k0 of Object.keys(L).sort((a, b) => L[a].length - L[b].length)) { if (used[k0]) continue; const P = []; let k = +k0; while (k != null && !used[k]) { used[k] = 1; P.push(C[k]); k = L[k].find(x => !used[x]); } if (P.length > 6) out.push(P); } return out.map(P => ({ P, N: P.map(p => { const d = G(p); return norm([d[0], d[1], 0]); }) }));
  },
  /* лента среза бислоя вдоль линии P, поперёк — N; up — нормаль плоскости среза; ширина w — число или функция номера точки */
  ribbon(g, P, N, w, { c, id, up = [0, 0, 1], closed = true, kind = 0 }) { const ww = typeof w === 'function' ? w : () => w, uf = typeof up === 'function' ? up : () => up, idf = typeof id === 'function' ? id : () => id, n = P.length, L = [0]; for (let i = 1; i <= (closed ? n : n - 1); i++) L.push(L[i - 1] + len(sub(P[i % n], P[i - 1])) / ww(i % n)); const T = L[L.length - 1], k = closed ? Math.max(1, Math.round(T / .36)) * .36 / T : 1, b = g.n, cf = typeof c === 'function';
    L.forEach((l, i) => { const p = P[i % n], q = N[i % n], h = ww(i % n) / 2, cc = cf ? c(i % n) : c; g.v(add(p, mul(q, -h)), uf(i % n), cc, [idf(i % n), T_R, kind, 0], l * k, 0); g.v(add(p, mul(q, h)), uf(i % n), cc, [idf(i % n), T_R, kind, 0], l * k, 1); if (i) { const a = b + (i - 1) * 2; g.t(a, a + 1, a + 3); g.t(a, a + 3, a + 2); } }); },
  /* сетка с пропусками: ячейки, в которых skip(центр) истинно, не рисуются */
  gridSkip(g, nu, nv, fn, nf, { c, m, skip }) { const b = g.n, W = nu + 1, cf = typeof c === 'function'; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); g.v(p, nf(p, i / nu, j / nv), cf ? c(p) : c, m, i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip && skip(fn((i + .5) / nu, (j + .5) / nv))) continue; const a = b + j * W + i; g.t(a, a + 1, a + W + 1); g.t(a, a + W + 1, a + W); } },

  /* ---------- митохондрия ---------- */
  /* форма внутренней мембраны: f > 0 — матрикс; f < 0 — межмембранное пространство и просветы крист. Кристы соединены с пристеночной частью узкими шейками */
  mitoMap(r = [1.9, .86, .86], xx = null, O = {}) { const key = r.join() + (xx || '').toString() + JSON.stringify(O); Org._mm = Org._mm || {}; if (Org._mm[key]) return Org._mm[key];
    const q = O.q || r.map(v => v - .155 * r[1] / .86), e = O.e || q[1] / .705, n = O.n || 2.5, zc = O.zc == null ? .2 * e : O.zc, a = O.a || .07 * e, k = .05 * e, h = O.h || .026 * e, nw = O.nw || .034 * e, zn = zc - .03 * e, xs = xx || [-1.36, -1.0, -.64, -.28, .36, .72, 1.08, 1.42];
    /* O.cr — короткие складки [место, верх | низ, длина]: вершина не доходит до середины */
    const cr = O.cr ? O.cr.map(([x, s, L], i) => { const R = q[1] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / q[0]), n) - Math.pow(Math.abs(zc / q[2]), n)), 1 / n), ry = (L - .1 * e) / 2, cy = s * (R - .1 * e - ry); return { i, x, R, s, L, tl: .05 * Math.sin(i * 1.7 + .4), y0: cy, z0: zc, cy, ry, rz: zc + q[2] - .17 * e }; }) : xs.map((x, i) => { if (!xx) x *= q[0] / 1.745; const R = q[1] * Math.pow(1 - Math.pow(Math.abs(x / q[0]), n), 1 / n), s = i % 2 ? 1 : -1, sh = !xx && (i === 3 || i === 4) ? .06 : 0; return { i, x, R, s, tl: .09 * Math.sin(i * 1.7 + .4), cy: s * (.1 - sh) * e, ry: R - (.2 - sh) * e, rz: R - .17 * e }; });
    const mid = (c, y, z) => c.x + c.tl * (y - (c.y0 || 0)) + .028 * e * Math.sin(3 * z / e + c.i * 1.3 + 2.2 * y / e);
    const wall = p => { const x = Math.abs(p[0] / q[0]), y = Math.abs(p[1] / q[1]), z = Math.abs(p[2] / q[2]), S = Math.pow(x, n) + Math.pow(y, n) + Math.pow(z, n), F = Math.pow(S, 1 / n); if (F < .2) return q[1] * .8; const w = Math.pow(S, 1 / n - 1); return (1 - F) / Math.hypot(Math.pow(x, n - 1) * w / q[0], Math.pow(y, n - 1) * w / q[1], Math.pow(z, n - 1) * w / q[2]); };
    const f = p => { let d = wall(p); for (const c of cr) { const dx0 = p[0] - c.x; if (dx0 > .3 * e || dx0 < -.3 * e) continue; const dx = Math.abs(p[0] - mid(c, p[1], p[2])), Y = p[1] - c.cy, A = Y / c.ry, B = (p[2] - (c.z0 || 0)) / c.rz, K = Math.hypot(A, B), D = K < .05 ? -c.ry : K * (K - 1) / Math.hypot(A / c.ry, B / c.rz); const s = Math.hypot(dx, Math.max(D + a, 0)) - a; d = smin(d, s, k);
        const nk = Math.max(Math.hypot(Math.max(dx - .018 * e, 0), Math.max(Math.abs(p[2] - zn) - .07 * e, 0)) - nw, c.ry - .12 * e - c.s * Y); d = smin(d, nk, k); } return d; };
    const G = Org.grad(f), on = p => { for (let i = 0; i < 6; i++) { const d = G(p); p = sub(p, mul(d, f(p) / (dot(d, d) || 1))); } return { p, n: norm(G(p)) }; };
    /* точка в плоскости среза: криста i, доля пути t от шейки (0) к вершине (1), сдвиг dx поперёк складки (0 — просвет) */
    const cp = (i, t, dx = 0, dz = -.02) => { const c = cr[i], y = c.cy + c.s * c.ry * (1 - 2 * t); return [mid(c, y, zc) + dx * e, y, zc + dz * e]; };
    /* край мембран на срезе: доля x вдоль митохондрии, s = 1 — верхняя сторона; белок стоит в толще мембраны */
    const rim = (x, s, R, off = 0) => { const X = Math.abs(x / R[0]), Z = Math.abs(zc / R[2]), y = s * R[1] * Math.pow(Math.max(0, 1 - Math.pow(X, n) - Math.pow(Z, n)), 1 / n), nn = norm([Math.sign(x) * Math.pow(X, n - 1) / R[0], s * Math.pow(Math.abs(y / R[1]), n - 1) / R[1], 0]); return { p: add([x, y, zc], mul(nn, off)), n: nn }; };
    const gate = (x, s) => { const o = rim(x, s, r, -.035 * e), i = rim(x, s, q); return { o, i }; };
    return Org._mm[key] = { r, q, e, n, zc, a, h, cr, mid, f, on, cp, rim, gate, G }; },
  /* порин наружной мембраны: бочонок, открытый с обеих сторон */
  porin(g, p, n, id, s = 1, c = '#3F9E8F') { g.at(mat(p, frameZ(n), s), () => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = a + .55; g.tube([[Math.cos(a) * .052, Math.sin(a) * .052, -.055], [Math.cos((a + b) / 2) * .05, Math.sin((a + b) / 2) * .05, 0], [Math.cos(b) * .052, Math.sin(b) * .052, .055]], .017, { c: i % 2 ? c : mixc(c, '#FFFFFF', .25), m: P0(id), seg: 5, sub: 2 }); } }); },
  /* переносчик внутренней мембраны: две половины вокруг щели */
  shuttle(g, p, n, id, s = 1, c = '#7C4DBE') { g.at(mat(p, frameZ(n), s), () => { for (const q of [-1, 1]) for (let i = 0; i < 3; i++) g.tube([[q * .034, (i - 1) * .035, -.055], [q * (.045 + .01 * (i % 2)), (i - 1) * .04, 0], [q * .03, (i - 1) * .034, .055]], .021, { c: q > 0 ? c : mixc(c, '#FFFFFF', .28), m: P0(id), seg: 6, sub: 3 }); }); },
  /* транслоказы: наружной (с рецептором со стороны цитозоля) и внутренней мембраны */
  tom(g, p, n, id, s = 1) { g.at(mat(p, frameZ(n), s), () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.tube([[Math.cos(a) * .062, Math.sin(a) * .062, -.06], [Math.cos(a + .3) * .058, Math.sin(a + .3) * .058, 0], [Math.cos(a + .5) * .062, Math.sin(a + .5) * .062, .06]], .022, { c: i % 2 ? '#C2572E' : '#D97B4F', m: P0(id), seg: 6, sub: 2 }); } for (const q of [-1, 1]) g.ball([q * .075, .02 * q, .1], .036, '#E39A6E', P0(id, 130), { lv: 2, amp: .14, fr: 2, seed: q }); }); },
  tim(g, p, n, id, s = 1) { g.at(mat(p, frameZ(n), s), () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.tube([[Math.cos(a) * .046, Math.sin(a) * .046, -.06], [Math.cos(a + .3) * .044, Math.sin(a + .3) * .044, 0], [Math.cos(a + .5) * .046, Math.sin(a + .5) * .046, .06]], .02, { c: i % 2 ? '#8A3F8F' : '#A964AE', m: P0(id), seg: 6, sub: 2 }); } g.ball([.05, 0, -.09], .034, '#C08AC4', P0(id, 130), { lv: 2, amp: .14, fr: 2 }); }); },
  complex(g, m, p, n, id, k, s = 1) { const c = ['#4C78C9', '#2F9C8D', '#8A62C4'][k]; for (const [a, b, q] of [[-.03, 0, .9], [.024, .012, 1], [.07, -.008, k ? .75 : 1.05]]) g.ball(add(p, add(mul(n, a * s), [0, b * s, 0])), .036 * q * s, c, P0(id, 140), { lv: 1, amp: .14, fr: 2.2, seed: k + a }); }
};
/* митохондрия с окном: наружная мембрана, внутренняя мембрана со складками-кристами, белки, мтДНК; q — подробность */
/* одинаковые митохондрии строятся один раз и ставятся на места копиями */
Org.copy = function (g, s, M, ids) { const mm = g.M ? { o: g.pt(M.o, g.M), x: g.dr(M.x, g.M), y: g.dr(M.y, g.M), z: g.dr(M.z, g.M) } : M, b0 = g.n, m0 = g.m; while (g.n + s.n > g.cap) { g.cap *= 2; const a = new ArrayBuffer(g.cap * 32); new Uint8Array(a).set(g.b); g.ab = a; g.view(); } while (g.m + s.m > g.ix.length) { const x = new Uint32Array(g.ix.length * 2); x.set(g.ix); g.ix = x; }
  g.b.set(s.b.subarray(0, s.n * 32), b0 * 32); const { o, x, y, z } = mm, f = g.f, i8 = g.i8, b = g.b; for (let i = b0, e = b0 + s.n; i < e; i++) { const k = i * 8, j = i * 32, p0 = f[k], p1 = f[k + 1], p2 = f[k + 2], n0 = i8[j + 12], n1 = i8[j + 13], n2 = i8[j + 14]; f[k] = o[0] + p0 * x[0] + p1 * y[0] + p2 * z[0]; f[k + 1] = o[1] + p0 * x[1] + p1 * y[1] + p2 * z[1]; f[k + 2] = o[2] + p0 * x[2] + p1 * y[2] + p2 * z[2];
    const a0 = n0 * x[0] + n1 * y[0] + n2 * z[0], a1 = n0 * x[1] + n1 * y[1] + n2 * z[1], a2 = n0 * x[2] + n1 * y[2] + n2 * z[2], l = 127 / (Math.hypot(a0, a1, a2) || 1); i8[j + 12] = a0 * l; i8[j + 13] = a1 * l; i8[j + 14] = a2 * l; b[j + 20] = ids[b[j + 20]]; }
  for (let i = 0; i < s.m; i++) g.ix[m0 + i] = s.ix[i] + b0; g.n += s.n; g.m += s.m; };
Parts.mito = function (g, M, id, o = {}) { if (o.open === false) return Parts.mito1(g, M, id, o); const sid = o.sid == null ? id : o.sid, k = JSON.stringify([o.r, o.q, o.imp, o.dna, o.xs]), C = Org._mc = Org._mc || {}, s = C[k] || (C[k] = (() => { const t = new Geo(); Parts.mito1(t, mat([0, 0, 0]), 1, Object.assign({}, o, { sid: 2 })); return t; })()); Org.copy(g, s, M, { 1: id, 2: sid }); };
Parts.mito1 = function (g, M, id, { r = [1.9, .86, .86], open = true, sid = id, q: Q = 1, imp = false, dna = true, xs = null } = {}) { g.at(M, () => {
  if (!open) { g.shell({ r, n: 2.5, t: .1, co: PAL.mito, ci: null, id, lip: 100, seg: [40, 30], noise: .02 }); return; }
  const m = Org.mitoMap(r, xs), { e, zc, h, cr, f, on, q } = m, thf = ph => { const c = Math.abs(Math.cos(ph) / r[0]), s = Math.abs(Math.sin(ph) / r[1]); return Math.atan2(Math.pow(1 - Math.pow(zc / r[2], 2.5), .4) / Math.pow(Math.pow(c, 2.5) + Math.pow(s, 2.5), .4), zc); };
  g.shell({ r, n: 2.5, dir: [0, 0, 1], th: thf, t: .07 * e, co: PAL.mito, ci: '#E9AE97', id, lip: 100, seg: Q < 1 ? [60, 22] : [90, 34], rimc: '#B9654A' });
  const lo = [-q[0] - .1 * e, -q[1] - .1 * e, -q[2] - .1 * e], hi = [q[0] + .1 * e, q[1] + .1 * e, zc], N = [Math.round((hi[0] - lo[0]) / (.03 * e) * Math.sqrt(Q)), Math.round((hi[1] - lo[1]) / (.05 * e) * Q), Math.round((hi[2] - lo[2]) / (.06 * e) * Q)];
  Org.net(g, f, lo, hi, N, h, { c: '#F0B07E', m: [id, T_L, 140, 0], sg: 1 }); Org.net(g, f, lo, hi, N, -h, { c: '#D4754C', m: [id, T_L, 140, 0], sg: -1 });
  Org.contour(f, lo, hi, Q < 1 ? 190 : 260, Q < 1 ? 70 : 96, zc).forEach(l => Org.ribbon(g, l.P, l.N, 2 * h, { c: '#C2542F', id }));
  /* АТФ-синтазы — парами вдоль изогнутого края складки, головкой в матрикс; дыхательные комплексы — на плоских сторонах */
  cr.forEach(c => { const nA = Q < 1 ? 7 : 13; for (let j = 0; j < nA; j++) { const w = -Math.PI * (.015 + .97 * j / (nA - 1)), y0 = c.cy - c.s * Math.cos(w) * -1 * c.ry; const Y = c.cy - c.s * c.ry * Math.cos(w * 1), Z = Math.sin(w) * c.rz + zc - .045 * e; void y0; if (c.s * (Y - c.cy) > c.ry * .8) continue; const n2 = norm([0, (Y - c.cy) / (c.ry * c.ry), Math.min(0, Z) / (c.rz * c.rz)]), b = sub([m.mid(c, Y, Z), Y, Z], mul(n2, m.a * 1.0)); for (const s of [-1, 1]) { const k = on(add(b, mul(norm([s * .8, n2[1], n2[2]]), m.a))); if (k.p[2] > zc - .02 * e) continue; Parts.atpsyn(g, k.p, k.n, sid, .95 * e); } }
    if (Q >= 1) for (let j = 0; j < 12; j++) { const t = .16 + .16 * (j % 4) + .05 * (j / 4 | 0), z = zc - (.04 + .2 * (j / 4 | 0)) * e, s = (j + c.i) % 2 ? 1 : -1, y = c.cy + c.s * c.ry * (1 - 2 * t); if (Math.hypot((y - c.cy) / c.ry, z / c.rz) > .82) continue; const k = on([m.mid(c, y, z) + s * m.a, y, z]); Org.complex(g, m, k.p, k.n, sid, (j + c.i) % 3, e); } });
  /* порины наружной мембраны; переносчик АДФ/АТФ — во внутренней, напротив порина */
  if (Q >= 1) { for (let i = 0; i < 70; i++) { const d = fib(70, i), k = Math.pow(Math.pow(Math.abs(d[0] / r[0]), 2.5) + Math.pow(Math.abs(d[1] / r[1]), 2.5) + Math.pow(Math.abs(d[2] / r[2]), 2.5), -.4), p = mul(d, k); if (p[2] > zc - .12) continue; const n = norm([0, 1, 2].map(a => Math.sign(p[a]) * Math.pow(Math.abs(p[a] / r[a]), 1.5) / r[a])); Org.porin(g, sub(p, mul(n, .035 * e)), n, id, .85 * e); }
    for (const [x, s] of [[.52, 1], [-.86, 1], [-.46, -1]]) { const k = m.gate(x * e, s); Org.porin(g, k.o.p, k.o.n, id, 1.15 * e); Org.shuttle(g, k.i.p, k.i.n, id, 1.05 * e); }
    if (imp) { const k = m.gate(-.1 * e, -1); Org.tom(g, k.o.p, k.o.n, id, 1.15 * e); Org.tim(g, k.i.p, k.i.n, id, 1.1 * e); } }
  if (dna) for (const [x, y, z, s] of imp ? [] : [[.04, .1, .06, 1]]) g.tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [x * e + (.1 * Math.cos(a) + .016 * Math.sin(3 * a)) * s * e, y * e + (.16 * Math.sin(a) + .02 * Math.cos(2 * a)) * s * e, z * e + .03 * e * Math.cos(2 * a)]; }), .014 * e, { c: '#4458B5', m: [id, T_ROPE, 200, 0], seg: 6, sub: 4, closed: true });
}); };
/* ---------- ядерная оболочка: две мембраны, переходящие друг в друга в каждой поре ---------- */
/* a — наружный радиус; t — толщина мембраны; gp — перинуклеарное пространство; nd — ось окна, tw — его угол; N — число пор, edge — углы пор на срезе */
Org.envelope = function (g, { a, t, gp, nd, tw, N = 90, edge = [], id, pid, co = PAL.nuc, ci = PAL.nucI, lm = '#8E9FD0', seg = [150, 74], s = 1, bask = true, free = null, er = null, erS = null, pale = 0, fl = 1 }) {
  const Rm = a - t - gp / 2, hm = (t + gp) / 2, H = hm + t / 2, h0 = gp / 2, rp = .15 * s, rc = rp + H, E = frameZ(nd), cw = Math.cos(tw), sw = Math.sin(tw), GR = rc + .1 * s;
  const dirW = (th, ph) => norm(add(mul(E[2], Math.cos(th)), mul(add(mul(E[0], Math.cos(ph)), mul(E[1], Math.sin(ph))), Math.sin(th))));
  /* наружная мембрана продолжается в мембрану грЭПР: просвет цистерны — часть перинуклеарного пространства */
  const ER = er && (() => { const wc = .125 * s - t / 2, CL = spline([[0, -.1], [0, .28], [.1, .52], [.42, .66], [.95, .7], [er.L || 1.6, .66]].map(([x, h]) => [x * s, h * s + hm, 0]), 8), f = p => { let d = 9; for (let i = 1; i < CL.length; i++) { const a0 = CL[i - 1], b = sub(CL[i], a0), v = sub([p[0], p[1], 0], a0), k = clamp(dot(v, b) / dot(b, b)); d = Math.min(d, len(sub(v, mul(b, k)))); } return smin(p[1] - hm, d - wc, .2 * s); }; const X = .56 * s, l = Org.contour(f, [-X, hm - .1 * s], [(er.L || 1.6) * s + .4 * s, hm + 1.1 * s], 150, 60, 0).sort((x, y) => y.P.length - x.P.length)[0]; if (l.P[0][0] > l.P[l.P.length - 1][0]) { l.P.reverse(); l.N.reverse(); } let e = l.P.length - 1; while (e > 0 && l.P[e][0] > X && l.P[e][1] < hm + .03 * s) e--; return { P: l.P.slice(0, e + 1), N: l.N.slice(0, e + 1), X, dt: (er.dt || .7) }; })();
  const erX = (ph, th) => { let d = ph - er.ph; d -= Math.round(d / TAU) * TAU; return d * Rm * Math.sin(th); }, erP = (i, v, k) => { const p = ER.P[i], n = ER.N[i], th = tw + v * ER.dt, z = Math.sqrt(Math.max(0, 1 - Math.pow(v, 5))), h = p[1] + n[1] * k, h1 = h > hm + k ? hm + k + (h - hm - k) * z : h; return mul(dirW(th, er.ph + (p[0] + n[0] * k * z) / (Rm * Math.sin(th))), Rm + h1); };
  /* поры: общий ряд за срезом и поры точно на срезе */
  const eg = edge.map(ph => { const d = dirW(tw, ph), y = norm(sub(mul(d, cw), E[2])), x = cross(y, d); return { d, x, y, ph, e: 1 }; }), P = eg.slice();
  for (let i = 0; i < N; i++) { const d = fib(N, i), th = Math.acos(clamp(dot(d, nd), -1, 1)); if ((th - tw) * Rm < GR * 1.15 || eg.some(q => Math.acos(clamp(dot(q.d, d), -1, 1)) * Rm < GR * 2.1) || free && free(d) || ER && (() => { const p = [dot(d, E[0]), dot(d, E[1])], x = erX(Math.atan2(p[1], p[0]), th); return x > -.75 * s && x < (er.L + .2) * s && th < tw + ER.dt + .15; })()) continue; const B = frameZ(d); P.push({ d, x: B[0], y: B[1] }); }
  const pt = (q, ro, al, h) => { const b = ro / Rm, sb = Math.sin(b); return mul(add(mul(q.d, Math.cos(b)), mul(add(mul(q.x, Math.cos(al)), mul(q.y, Math.sin(al))), sb)), Rm + h); };
  /* четыре поверхности двух мембран; у пор — отверстия, край прикрыт воротником поры */
  const near = {}, key = d => [0, 1, 2].map(i => Math.round(d[i] * 4)).join(); P.forEach(q => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const v = [Math.round(q.d[0] * 4) + i, Math.round(q.d[1] * 4) + j, Math.round(q.d[2] * 4) + k].join(); (near[v] = near[v] || []).push(q); } });
  const hole = (Rh, R) => p => { const d = norm(p), L = near[key(d)]; return !!L && L.some(q => dot(q.d, d) > Math.cos(Rh / Rm)); }, rows = seg[1];
  for (const [R, c, sg, Rh, k] of [[a, co, 1, rc + .02 * s, 1], [a - t, lm, -1, rc - .02 * s, .7], [a - t - gp, lm, 1, rc - .02 * s, .7], [a - 2 * t - gp, ci, -1, rc + .02 * s, 1]]) Org.gridSkip(g, Math.round(seg[0] * k), Math.round(rows * k), (u, v) => mul(dirW(tw + (Math.PI - tw) * v, u * TAU), R), p => mul(norm(p), sg), { c, m: [id, T_L, 66, sg < 0 && k === 1 ? 1 : 0], skip: (ho => ER && R > Rm ? p => { if (ho(p)) return true; const d = norm(p), th = Math.acos(clamp(dot(d, nd), -1, 1)); return th < tw + ER.dt * .97 && Math.abs(erX(Math.atan2(dot(d, E[1]), dot(d, E[0])), th)) < .4 * s; } : ho)(hole(Rh)) });
  /* стенка поры: наружная мембрана загибается и переходит во внутреннюю */
  const wall = (q, near1) => { const nA = near1 ? 30 : 20, prof = [[GR + .02 * s, H + .004]].concat(Array.from({ length: 11 }, (_, i) => { const w = Math.PI / 2 + Math.PI * i / 10; return [rc + H * Math.cos(w), H * Math.sin(w)]; }), [[GR + .02 * s, -H - .004]]), b = g.n, L = prof.length;
    const row = (ro, i) => { let a0 = 0, a1 = TAU; if (q.e) { const k = Math.asin(clamp(cw / sw * Math.tan(ro / Rm / 2), -1, 1)); a0 = -k; a1 = Math.PI + k; } return mix(a0, a1, i / nA); };
    prof.forEach(([ro, h], j) => { for (let i = 0; i <= nA; i++) { const al = row(ro, i), w = j === 0 ? [0, 1] : j === L - 1 ? [0, -1] : norm([(ro - rc) * 1, h]), r = add(mul(q.x, Math.cos(al)), mul(q.y, Math.sin(al))); g.v(pt(q, ro, al, h), norm(add(mul(q.d, w[1]), mul(r, w[0]))), h >= 0 ? mixc(lm, co, sstep(0, H, h)) : mixc(lm, ci, sstep(0, H, -h)), [id, T_L, 66, 0], 0, 0); } }); for (let j = 0; j < L - 1; j++) for (let i = 0; i < nA; i++) { const k = b + j * (nA + 1) + i; g.t(k, k + 1, k + nA + 2); g.t(k, k + nA + 2, k + nA + 1); }
    if (q.e) { const b2 = g.n, M = 7; for (let j = 0; j <= M; j++) for (let i = 0; i <= nA; i++) { const w = Math.PI / 2 + Math.PI * j / M, ro = rc + h0 * Math.cos(w), h = h0 * Math.sin(w), al = row(ro, i), r = add(mul(q.x, Math.cos(al)), mul(q.y, Math.sin(al))); g.v(pt(q, ro, al, h), norm(add(mul(q.d, -Math.sin(w)), mul(r, -Math.cos(w)))), lm, [id, T_L, 66, 0], 0, 0); } for (let j = 0; j < M; j++) for (let i = 0; i < nA; i++) { const k = b2 + j * (nA + 1) + i; g.t(k, k + 1, k + nA + 2); g.t(k, k + nA + 2, k + nA + 1); } } };
  /* комплекс поры: восемь секторов; цитоплазматическое кольцо с фибриллами, внутреннее кольцо, ядерное кольцо с корзиной, в канале — рыхлые нити FG-белков */
  const npc = (q, i) => { const F = mat(mul(q.d, Rm), [q.x, q.y, q.d], s), hc = H / s, ok = al => !q.e || Math.sin(al) > -.12, pk = c => q.e || !pale ? c : mixc(c, ci, pale); g.at(F, () => { for (let k = 0; k < 8; k++) { const al = (k + .5) / 8 * TAU + (q.e ? 0 : i); if (!ok(al)) continue; const C = Math.cos(al), S = Math.sin(al), p = (r, z) => [C * r, S * r, z];
        g.ball(p(.265, hc + .03), .062, pk('#3F5F86'), P0(pid, 110), { lv: 1, s: [1.15, 1.15, .8] }); g.ball(p(.112, 0), .05, pk('#6C93BE'), P0(pid, 110), { lv: 1, s: [.85, .85, 1.9] }); g.ball(p(.265, -hc - .03), .06, pk('#4D7099'), P0(pid, 110), { lv: 1, s: [1.15, 1.15, .8] }); if (q.e) { g.ball(p(.19, hc * .72), .048, '#54789F', P0(pid, 110), { lv: 1 }); g.ball(p(.19, -hc * .72), .048, '#5F84AB', P0(pid, 110), { lv: 1 }); }
        g.tube([p(.25, hc + .06), p(.22, hc + .06 + .1 * fl), p(.13 + .03 * Math.sin(k * 3), hc + .06 + .19 * fl)], .017, { c: '#54789F', m: P0(pid), seg: 5, sub: q.e ? 4 : 2 }); if (bask) g.tube([p(.25, -hc - .05), p(.21, -hc - .2), p(.11, -hc - .34)], .015, { c: '#7D9CBF', m: P0(pid), seg: 5, sub: q.e ? 4 : 2 });
        if (q.e) for (let j = 0; j < 2; j++) g.tube([p(.095, .09 - j * .16), [C * .05 + .02 * Math.sin(k * 5 + j), S * .05 + .03 * Math.cos(k * 3), .07 - j * .15], [C * .025 + .03 * Math.cos(k * 4 + j), S * .04, .03 - j * .1]], .0085, { c: '#A9C4DE', m: P0(pid), seg: 4, sub: 4 }); }
      if (bask) { const al = q.e ? [0, Math.PI] : [0, TAU]; g.tube(Array.from({ length: 9 }, (_, k) => { const w = mix(al[0], al[1], k / 8); return [Math.cos(w) * .105, Math.sin(w) * .105, -hc - .345]; }), .02, { c: '#7D9CBF', m: P0(pid), seg: 5, sub: 2 }); } }); };
  P.forEach((q, i) => { wall(q, q.e); npc(q, i); });
  if (ER) { const n = ER.P.length, M = 22; for (const [k, c, sg] of [[t / 2, erS.co, 1], [-t / 2, erS.ci, -1]]) { const b = g.n; for (let j = 0; j <= M; j++) for (let i = 0; i < n; i++) { const v = j / M, p = erP(i, v, k), i1 = Math.min(n - 1, i + 1), i0 = Math.max(0, i - 1), a1 = sub(erP(i1, v, k), erP(i0, v, k)), a2 = sub(erP(i, Math.min(1, v + .02), k), erP(i, Math.max(0, v - .02), k)); let q = norm(cross(a1, a2)); const w = sub(erP(i, v, k + .02), p); if (dot(q, w) < 0) q = mul(q, -1); g.v(p, mul(q, sg), mixc(k > 0 ? co : lm, c, sstep(.02, .3, ER.P[i][1] / s - hm / s)), [erS.id, T_L, 66, sg < 0 ? 1 : 0], 0, 0); } for (let j = 0; j < M; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i; g.t(a, a + 1, a + n + 1); g.t(a, a + n + 1, a + n); } } if (erS.rb) erS.rb((u, v) => { const i = Math.round(u * (n - 1)); return ER.P[i][1] < hm + .3 * s ? null : { p: erP(i, v, t / 2), n: norm(sub(erP(i, v, t / 2 + .05), erP(i, v, t / 2))) }; }); }
  /* срез окна: между соседними порами обе мембраны образуют один замкнутый контур */
  const seq = eg.map(q => (q.ph % TAU + TAU) % TAU).sort((x, y) => x - y), dph = ro => 2 * Math.asin(clamp(Math.sin(ro / Rm / 2) / sw, -1, 1)); const L = seq.length ? seq.map((p, i) => [p, i + 1 < seq.length ? seq[i + 1] : seq[0] + TAU]) : [[0, TAU]];
  L.forEach(([p0, p1]) => { const Q = [], add1 = (ph, h, nr, nh) => { const d = dirW(tw, ph), tg = norm(cross(E[2], d)); Q.push({ p: mul(d, Rm + h), n: norm(add(mul(tg, nr), mul(d, nh))), u: norm(sub(E[2], mul(d, cw))) }); }, d0 = dph(rc);
    const put = K => Org.ribbon(g, K.map(q => q.p), K.map(q => q.n), t, { c: '#6B7DB8', id, up: i => K[i].u }); if (!seq.length) { for (const h of [hm, -hm]) { Q.length = 0; for (let i = 0; i < 160; i++) add1(i / 160 * TAU, h, 0, 1); put(Q.slice()); } return; }
    const n = Math.max(6, Math.round((p1 - p0 - 2 * d0) * Rm * sw / .09)); const pe = ER && [er.ph, er.ph + TAU].find(x => x > p0 + d0 && x < p1 - d0), dx = ER ? ER.X / (Rm * sw) : 0; for (let i = 0; i <= n; i++) { const ph = mix(p0 + d0, p1 - d0, i / n); if (pe && Math.abs(ph - pe) < dx + .02) { if (!Q.er) { Q.er = 1; ER.P.forEach((q, j) => { const p = erP(j, 0, 0), dd = norm(p); Q.push({ p, n: norm(sub(erP(j, 0, .02), p)), u: norm(sub(E[2], mul(dd, dot(E[2], dd)))) }); }); } continue; } add1(ph, hm, 0, 1); } for (let i = 1; i < 12; i++) { const w = Math.PI * i / 12, ro = rc - hm * Math.sin(w); add1(p1 - dph(ro), hm * Math.cos(w), Math.sin(w), Math.cos(w)); } for (let i = n; i >= 0; i--) add1(mix(p0 + d0, p1 - d0, i / n), -hm, 0, -1); for (let i = 11; i > 0; i--) { const w = Math.PI * i / 12, ro = rc - hm * Math.sin(w); add1(p0 + dph(ro), hm * Math.cos(w), -Math.sin(w), Math.cos(w)); } put(Q); });
  return { P, eg, Rm, H, rc, dirW, pore: i => { const q = eg[i]; return { p: mul(q.d, Rm), n: q.d, x: q.x, y: q.y }; } };
};
/* ---------- впячивание мембраны на краю окна: шейка и полость — продолжение той же мембраны ---------- */
/* S(угол от оси, угол по краю, глубина), th(φ) — край окна; t — толщина мембраны; ph — место; rn — шейка, Rv — полость, tv — толщина стенки полости */
Org.rimPatch = function (S, th, t, ph) { const e = .01, L = (a, b) => len(sub(a, b)) / (2 * e), kp = L(S(th(ph + e), ph + e, t / 2), S(th(ph - e), ph - e, t / 2)), kt = L(S(th(ph) + e, ph, t / 2), S(th(ph) - e, ph, t / 2)); return { kp, kt, ph, q: (x, y, h) => { const f = ph + x / kp; return S(th(f) + y / kt, f, t / 2 - h); }, inv: (f, tt) => { let d = f - ph; d -= Math.round(d / TAU) * TAU; return [d * kp, (tt - th(f)) * kt]; } }; };
Org.pit = function (g, W, { t, tv, rn = .2, Rv = .42, rf = .26, X0 = .86, co, ci, cv = null, id, idc = id, rimc, lip = 60 }) {
  const A = [], ps = Math.asin(rn / Rv), c = rf + Rv * Math.cos(ps); for (let i = 0; i < 5; i++) A.push([mix(X0, rn + rf, i / 5), 0]); for (let i = 0; i < 8; i++) { const b = Math.PI / 2 * (1 + i / 8); A.push([rn + rf + rf * Math.cos(b), -rf + rf * Math.sin(b)]); } for (let i = 0; i <= 22; i++) { const w = mix(ps, Math.PI, i / 22); A.push([Rv * Math.sin(w), -c + Rv * Math.cos(w)]); }
  let P = A; for (let k = 0; k < 5; k++) P = P.map((p, i) => i === 0 || i === P.length - 1 || i < 4 ? p : [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4]); P[P.length - 1] = [0, P[P.length - 1][1]];
  const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = i === n - 1 ? [-P[n - 2][0], P[n - 2][1]] : P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), w = P.map((p, i) => mix(t, tv, sstep(3, 15, i))), col = (i, base) => cv ? mixc(base, cv, sstep(8, 18, i)) : base, nA = 26;
  for (const [s, base] of [[1, co], [-1, ci || co]]) { const b = g.n, pos = (i, al, k = 0) => { const r = P[i][0] + N[i][0] * (s * w[i] / 2 + k), h = P[i][1] + N[i][1] * (s * w[i] / 2 + k) + (i < 4 ? s * .005 : 0); return W.q(Math.max(0, r) * Math.cos(al), Math.max(0, r) * Math.sin(al), h); }; for (let i = 0; i < n; i++) for (let j = 0; j <= nA; j++) { const al = Math.PI * j / nA, p = pos(i, al), q = pos(i, al, s * .02); g.v(p, norm(sub(q, p)), col(i, base), [i < 12 ? idc : id, T_L, lip, s < 0 ? 1 : 0], 0, 0); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < nA; j++) { const k = b + i * (nA + 1) + j; g.t(k, k + 1, k + nA + 2); g.t(k, k + nA + 2, k + nA + 1); } }
  const at3 = (i, sx, d) => W.q(sx * (P[i][0] + N[i][0] * d), 0, P[i][1] + N[i][1] * d), K = [...Array(n).keys()].map(i => [i, 1]).concat([...Array(n - 1).keys()].reverse().map(i => [i, -1])), pp = K.map(([i, s]) => at3(i, s, 0)), nn = K.map(([i, s], j) => norm(sub(at3(i, s, .02), pp[j]))), up = norm(sub(W.q(0, -.02, 0), W.q(0, .02, 0)));
  Org.ribbon(g, pp, nn, i => w[K[i][0]], { c: i => col(K[i][0], rimc || co), id: i => K[i][0] < 12 ? idc : id, up, closed: false });
  return { c: W.q(0, 0, -c), C: c, q: W.q, X0, Rv, at: (w2, y, d = 0) => { const r = Rv + d, p = W.q(Math.sin(w2) * r * Math.sqrt(1 - y * y), r * y, -c + Math.cos(w2) * r * Math.sqrt(1 - y * y)), o = W.q(0, 0, -c); return { p, n: norm(sub(o, p)) }; } }; };
/* решётка клатрина на цитоплазматической стороне ямки */
Org.lattice = function (g, pit, r, c, id, w) { const { v, f } = ICO[1], M = {}, q = {}; f.forEach((t, i) => { const m = norm(add(add(v[t[0]], v[t[1]]), v[t[2]])); q[i] = m; [[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => { const k = [t[a], t[b]].sort((x, y) => x - y).join(); (M[k] = M[k] || []).push(i); }); }); const top = pit.C - .42, P = d => pit.q(d[0] * r, d[2] * r, -pit.C + d[1] * r); Object.values(M).forEach(([a, b]) => { const A = q[a], B = q[b]; if (A[2] < -.02 && B[2] < -.02 || Math.max(A[1], B[1]) * r > top) return; const x = lerp3(A, B, .5); g.tube([P(A), P(norm(x)), P(B)], w, { c, m: P0(id), seg: 6, sub: 3 }); }); };
/* цистерна: замкнутая мембрана вокруг просвета; передний край (v = 1) срезан — виден просвет и обе стенки. fn(u, v, w), w = ±1 — наружные поверхности */
Org.cisterna = function (g, nu, nv, fn, { co, ci, id, tm = .06, lip = 66, rimc = null, skip = null }) {
  const D = .01, fr = (u, v) => { const o = fn(u, v, 0), a = sub(fn(u, v, 1), fn(u, v, -1)), hw = len(a) / 2, k = Math.sqrt(sstep(0, .05, v)); return { o, n: norm(a), hw: hw * k, tu: norm(sub(fn(Math.min(1, u + D), v, 0), fn(Math.max(0, u - D), v, 0))) }; }, nc = 8, T = 2 * nu + 2 * nc;
  const at = (i, v, d) => { i = (i + T) % T; let F, a, s; if (i <= nu) { F = fr(i / nu, v); return { p: add(F.o, mul(F.n, Math.max(.004, F.hw - d))), n: F.n }; } if (i < nu + nc) { F = fr(1, v); a = (i - nu) / nc * Math.PI; s = 1; } else if (i <= 2 * nu + nc) { F = fr(1 - (i - nu - nc) / nu, v); return { p: sub(F.o, mul(F.n, Math.max(.004, F.hw - d))), n: mul(F.n, -1) }; } else { F = fr(0, v); a = Math.PI + (i - 2 * nu - nc) / nc * Math.PI; s = 1; } const dir = add(mul(F.n, Math.cos(a) * s), mul(F.tu, Math.sin(a))); return { p: add(F.o, mul(dir, Math.max(.004, F.hw - d))), n: dir }; };
  for (const [d, c, sg] of [[0, co, 1], [tm, ci || co, -1]]) { const b = g.n; for (let j = 0; j <= nv; j++) for (let i = 0; i <= T; i++) { const q = at(i % T, j / nv, d); g.v(q.p, mul(q.n, sg), c, [id, T_L, lip, sg < 0 ? 1 : 0], 0, 0); } for (let j = 0; j < nv; j++) for (let i = 0; i < T; i++) { const k = b + j * (T + 1) + i; g.t(k, k + 1, k + T + 2); g.t(k, k + T + 2, k + T + 1); } }
  const sb = 3, P = [], N = [], up = []; for (let i = 0; i < T; i++) { const q = at(i, 1, tm / 2); P.push(q.p); N.push(q.n); up.push(norm(sub(at(i, 1, tm / 2).p, at(i, .97, tm / 2).p))); } void sb; Org.ribbon(g, P, N, tm, { c: rimc || co, id, up: i => up[i] }); };
/* почка на мембране: полусфера с шейкой, переходящей в мембрану; n — наружу от донора */
Org.bud = function (g, p, n, r, c, id, { h = .85, coat = null, two = false } = {}) { const B = frameZ(n), H = r * (1 + h * .6); g.at(mat(p, B), () => { g.ball([0, 0, H], r, c, [id, T_L, 130, 0], { lv: 3 }); g.tube([[0, 0, -.03], [0, 0, H - r * .72], [0, 0, H - r * .4]], r * .62, { c, m: [id, T_L, 130, 0], seg: 16, sub: 6, rf: u => u < .5 ? 1.0 + 1.1 * Math.pow(1 - u * 2, 2) : 1 }); if (coat) (two ? Parts.cage2 : Parts.cage).call(Parts, g, [0, 0, H], r * (two ? 1.16 : 1.22), coat, id, r * (two ? .11 : .075)); }); return add(p, mul(n, H)); };
/* Гепатоцит · органеллы обоих разделов и правила прохода через мембраны.
   Ядерная оболочка — две мембраны, переходящие друг в друга в порах; наружная продолжается в грЭПР. Крупные молекулы входят в ядро и выходят из него только через поры. */
/* поры на срезе ядра: углы; через них проведены пути в ядро и из ядра */
const NPH = [1.66, 2.27, 2.65, 3.02, 3.4, 3.8, 4.4, 5.0], NTW = Math.acos(.2), NRM = 2 - .085 - .0375;
const NPORE = NPH.map(a => { const n = [Math.cos(a), Math.sin(a), 0]; return { n, p: [1.4 + NRM * Math.sin(NTW) * n[0], -.1 + NRM * Math.sin(NTW) * n[1], -.75 + NRM * Math.cos(NTW)] }; });
/* путь между цитоплазмой и ядром: пора, при которой он короче; n — вдоль пути */
const inNuc = p => Math.hypot(p[0] - 1.4, p[1] + .1) < 1.75, nucGate = (A, Z) => { if (inNuc(A) === inNuc(Z)) return null; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), w = q => d(A, q.p) + d(q.p, Z), g = NPORE.reduce((a, b) => w(b) < w(a) ? b : a); return { p: g.p, n: mul(g.n, inNuc(Z) ? -1 : 1) }; };
const thruNuc = (A, Z) => { const g = nucGate(A, Z); return g ? [A, sub(g.p, mul(g.n, .3)), add(g.p, mul(g.n, .3)), Z] : [A, Z]; };
function hepNucleus(g, R) {
  g.at(mat([1.4, -.1, -.75]), () => {
    Org.envelope(g, { a: 2, t: .085, gp: .075, nd: [0, 0, 1], tw: NTW, N: 62, edge: NPH, s: .74, seg: [120, 58], bask: false, pale: .55, fl: .45, id: B.nuc, pid: B.nuc, er: { ph: 5.53, L: 1.0, dt: .5 }, erS: { co: '#7FB2D9', ci: '#C3DEEF', id: B.nuc, rb: f => { for (let k = 0; k < 34; k++) { const q = f(R(), .06 + R() * .75); if (q) Parts.ribosome(g, q.p, q.n, B.nuc, .72); } } } });
    [[-.85, .6, -.8], [-.7, -.8, -.75], [.8, -.75, -.8], [.95, .45, -.9], [0, .1, -1.25]].forEach((c, k) => { let p = c.slice(), d = norm([R() - .5, R() - .5, R() - .5]); const P = [p]; for (let i = 0; i < 74; i++) { d = norm(add(mul(d, .75), [R() - .5, R() - .5, R() - .5])); let q = add(p, mul(norm(add(d, mul(sub(c, p), .3))), .19)); if (len(q) > 1.55 || q[2] > -.2) { d = norm(sub(c, p)); q = add(p, mul(d, .18)); } P.push(q); p = q; } g.tube(P, .05, { c: PAL.chr[k], m: [B.chr, T_CHR, 90, 0], seg: 7, sub: 3 }); });
    g.ball([.72, .74, -.4], .4, '#8FA0CE', P0(B.nol, 70), { lv: 3, amp: .09, fr: 2.6 }); });
}
/* цистерны грЭПР справа от ядра: замкнутая мембрана вокруг просвета, рибосомы — со стороны цитоплазмы */
function hepRer(g, R) {
  const NC_ = [1.4, -.1, -.75], erf = (Rr, a0, a1, b0, b1, ph) => (u, v, w) => { const a = mix(a0, a1, u), b = mix(b0, b1, v) + .05 * Math.sin(u * 9 + ph) * v, r = Rr + w * .085 + .05 * Math.sin(a * 6 + b * 3 + ph); return add(NC_, [r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b)]); };
  [[2.42, -.08, .92, -1.15, .5, 0], [2.74, -.36, .88, -1.1, .42, 2], [3.06, -.3, .84, -1.05, .36, 4]].forEach((s, i) => { const f = erf(...s); Org.cisterna(g, 46, 26, f, { co: ['#7FB2D9', '#8FC0E2', '#86B9DE'][i], ci: '#CFE4F2', id: B.rer, tm: .055, lip: 80, rimc: '#5F97C4' }); for (let k = 0; k < 130; k++) { const u = R(), v = .04 + .9 * Math.pow(R(), .7), w = R() < .5 ? 1 : -1; Parts.ribosome(g, f(u, v, w), sub(f(u, v, w * 1.4), f(u, v, w)), B.rer, .72); } });
}
/* аппарат Гольджи: выпуклая цис-сторона обращена к ЭПР и ядру, транс-сторона — к мембране. COP-II (зелёная решётка) подходят к цис-стороне, COP-I (малиновая) отходят от краёв цистерн назад, к ЭПР */
const GR_ = [1.1, 1.2, 1.2, 1.1, .95], GB_ = (() => { const z = norm([-.66, .6, .42]), y = norm(sub([.3, .8, -.4], mul(z, dot([.3, .8, -.4], z)))); return [cross(y, z), y, z]; })();
/* точка на краю цистерны Гольджи i под углом a — здесь лежит мембранный груз */
const golRim = (i, a, k = 1) => { const r = GR_[i] * k; return Geo.prototype.pt([r * Math.cos(a), r * Math.sin(a) * 1.12, -.7 + i * .34 + .3 * Math.pow(r / 1.2, 2)], mat(W3(162, 214, .1), GB_, .42)); };
function hepGolgi(g) {
  const RR = GR_, zz = i => -.7 + i * .34;
  g.at(mat(W3(162, 214, .1), GB_, .42), () => {
    for (let i = 0; i < 5; i++) { const Rr = RR[i]; g.grid(46, 22, (u, v) => { const a = u * TAU, t = v * Math.PI, q = Math.pow(Math.sin(t), .62), rr = Rr * q * (1 + .06 * Math.sin(3 * a + i) + .03 * Math.sin(5 * a - i * 2)); return [rr * Math.cos(a), rr * Math.sin(a) * 1.12, zz(i) + .07 * Math.cos(t) * (1 + 1.5 * Math.pow(q, 8)) + .3 * Math.pow(rr / 1.2, 2)]; }, { c: PAL.gol[i], m: [B.gol, T_L, 100, 0], wrap: true, flip: true }); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, q = (r, h, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r * 1.12, h]; g.tube([q(.36, zz(0) + .02, 0), q(.46, zz(0) - .2, .1), q(.56, zz(0) - .24, .5), q(.64, zz(0) - .2, .85), q(.7, zz(0) + .08, 1)], .06, { c: '#F4D88F', m: [B.gol, T_L, 110, 0], seg: 8, sub: 5 }); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, p = [Math.cos(a) * .5, Math.sin(a) * .6, zz(4) + .14]; g.tube([p, add(p, [Math.cos(a + 1) * .3, Math.sin(a + 1) * .3, .22]), add(p, [Math.cos(a + 1.6) * .55, Math.sin(a + 1.6) * .45, .18])], .065, { c: '#D07A3A', m: [B.gol, T_L, 110, 0], seg: 9, sub: 5 }); }
    const rim = (i, a, k) => { const r = RR[i] * k; return [r * Math.cos(a), r * Math.sin(a) * 1.12, zz(i) + .3 * Math.pow(r / 1.2, 2)]; };
    [[0, -1.2], [1, -.3], [2, 2.4], [3, .6]].forEach(([i, a]) => { const p = rim(i, a, .97); Org.bud(g, p, norm(sub(rim(i, a, 1.2), p)), .115, PAL.gol[i], B.gol, { h: .5, coat: '#C2477F' }); });
    [[1.55, -.9, -.75], [.7, -1.75, -.55]].forEach(p => { Parts.vesicle(g, p, .125, PAL.gol[0], B.gol, '#C2477F'); }); [[.35, .5, -1.35], [-.55, -.55, -1.3]].forEach(p => { Parts.vesicle(g, p, .14, '#9CC8E4', B.gol, '#3F9A6B'); });
    [[-.2, .2, 1.35], [.5, -.45, 1.5]].forEach((p, i) => Parts.vesicle(g, p, .15 - .02 * i, '#D07A3A', B.gol)); });
}
/* ---------- увеличенная митохондрия ---------- */
/* точка мембраны на срезе: c — центр [x, y] на рисунке, r — полуоси, x — место, s = 1 — верх; a — наклон белка, стоящего поперёк мембраны */
const memAt = (c, r, x, s, { n = 2.5, zc = .3 } = {}) => { const k = Math.pow(Math.abs(zc / r[2]), n), y = r[1] * Math.pow(Math.max(0, 1 - k - Math.pow(Math.abs(x / r[0]), n)), 1 / n), nx = Math.sign(x) * Math.pow(Math.abs(x / r[0]), n - 1) / r[0], ny = s * Math.pow(y / r[1], n - 1) / r[1], l = Math.hypot(nx, ny); return { x: c[0] + x * 50, y: c[1] - s * y * 50, nx: nx / l, ny: ny / l, a: Math.atan2(-nx / l, ny / l), out: d => [c[0] + x * 50 + nx / l * d, c[1] - s * y * 50 - ny / l * d] }; };
/* порин наружной мембраны (VDAC): бочонок, открытый с обеих сторон; ось — y */
const barrel = (g, id, R = .11, h = .2) => { for (let k = 0; k < 13; k++) { const a = k / 13 * TAU; g.tube([[Math.cos(a) * R, -h / 2, Math.sin(a) * R], [Math.cos(a + .35) * R, h / 2, Math.sin(a + .35) * R]], .03, { c: k % 2 ? BASE : mixc(BASE, '#FFFFFF', .2), m: P0(id), seg: 6, sub: 2 }); } };
/* тело слоя поперёк мембраны: M — точка memAt, z — глубина */
const across = (M, fn) => (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, M.a)), () => fn(g, id));
/* внутренняя мембрана одним листом: складки-кристы переходят в неё через узкие шейки, просвет криста открыт в межмембранное пространство */
function innerMem(g, id, r, O, { co = PAL.mitoI, ci = '#F8E2D7', rim = PAL.cri, cell = .045, ny = .06 } = {}) {
  const m = Org.mitoMap(r, null, O), { q, f, zc, h } = m, w = h + .06, lo = [-q[0] - w, -q[1] - w, -q[2] - w], hi = [q[0] + w, q[1] + w, zc], N = [cell, ny, ny * 1.15].map((c, i) => Math.round((hi[i] - lo[i]) / c));
  Org.net(g, f, lo, hi, N, h, { c: ci, m: [id, T_L, 130, 0], sg: 1 }); Org.net(g, f, lo, hi, N, -h, { c: co, m: [id, T_L, 130, 0], sg: -1 });
  Org.contour(f, lo, hi, Math.round((hi[0] - lo[0]) / .022), Math.round((hi[1] - lo[1]) / .026), zc).forEach(l => Org.ribbon(g, l.P, l.N, 2 * h, { c: rim, id })); return m;
}
/* ---------- мембрана гепатоцита ---------- */
/* точка середины плазматической мембраны на срезе: px — место по рисунку, s = 1 — верхняя сторона, -1 — нижняя; n — наружу, a — наклон белка, стоящего поперёк мембраны */
const pmAt = (px, s, z = 1.2) => { const X = X3(px), q = x => { let y = CR[1]; for (let i = 0; i < 8; i++) y = CR[1] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / side(y) / CR[0]), 6) - Math.pow(Math.abs(z / CR[2]), 6)), 1 / 6); return y; }, y = q(X), d = (q(X + .02) - q(X - .02)) / .04, n = norm([-d, 1, 0]), N = [n[0], s * n[1], 0]; return { p: [X - N[0] * .13, s * y - N[1] * .13, z], n: N, a: Math.atan2(-N[0], N[1]) }; };
/* путь через белок плазматической мембраны: от A к Z вдоль его оси */
const thruPm = (A, m, Z) => { const k = dot(sub(Z, m.p), m.n) > 0 ? 1 : -1, P = [A, add(m.p, mul(m.n, -.34 * k)), add(m.p, mul(m.n, .34 * k)), Z]; return P; };
/* Гепатоцит раздела I: общая клетка всех механизмов. Координаты — те же, что у плоского рисунка страницы (860 × 560). */
const X3 = x => (x - 430) / 50, Y3 = y => (280 - y) / 50, W3 = (x, y, z = 1.3) => [X3(x), Y3(y), z];
const B = { pm: 1, end: 3, nb: 4, can: 5, tj: 6, nuc: 7, chr: 8, nol: 9, rer: 10, ser: 11, mit: 12, gly: 13, lys: 14, gol: 15, crowd: 17, rbc: 19, mitC: 18, mitL: 2, lysL: 16, mitT: 20, mitU: 21 };
const NAMES = { 1: 'мембрана гепатоцита', 3: 'эндотелий синусоида', 4: 'соседний гепатоцит', 5: 'желчный каналец', 6: 'плотный контакт', 7: 'ядерная оболочка', 8: 'хроматин', 9: 'ядрышко', 10: 'шероховатый ЭПР', 11: 'гладкий ЭПР', 12: 'митохондрия', 18: 'митохондрия', 2: 'митохондрия', 20: 'митохондрия', 21: 'митохондрия', 16: 'лизосома', 13: 'гликоген', 14: 'лизосома', 15: 'Гольджи', 19: 'эритроцит' };
const CR = [7.4, 3.8, 3.5], CUT = 1.35, NC = [1.4, -.1, -.75], NR = 2;
const side = y => 1 - .19 * Math.pow(Math.min(1, Math.abs(y) / CR[1]), 1.35);
/* окно оболочки по плоскости z = zc: ровный срез, виден бислой */
const flatCut = (r, n, zc) => ph => { const c = Math.abs(Math.cos(ph) / r[0]), s = Math.abs(Math.sin(ph) / r[1]); return Math.atan2(Math.pow(1 - Math.pow(Math.abs(zc / r[2]), n), 1 / n) / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n), zc); };
function buildHep() {
  const g = new Geo(), R = rng(99), body = '#C9A777', bodyI = '#F0E0C4', warp = p => [p[0] * side(p[1]), p[1], p[2]];
  g.shell({ r: CR, n: 6, dir: [0, 0, 1], th: flatCut(CR, 6, CUT), t: .26, co: body, ci: bodyI, id: B.pm, lip: 104, seg: [190, 60], rimc: '#D3B283', warp });
  /* микроворсинки синусоидальных поверхностей */
  for (let i = 0; i < 1150; i++) { const s = R() < .5 ? 1 : -1, x = (R() * 2 - 1) * 5.75, z = -3.3 + R() * 4.6, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / 6), 6) - Math.pow(Math.abs(z / CR[2]), 6)), 1 / 6); if (e < .55) continue; const y = s * CR[1] * e, h = .24 + R() * .14; g.tube([[x, y - s * .05, z], [x + (R() - .5) * .07, y + s * h * .5, z + (R() - .5) * .06], [x + (R() - .5) * .12, y + s * h, z]], .042, { c: '#D9BC8C', m: [B.pm, T_L, 150, 0], seg: 6, sub: 3, rf: u => 1 - .3 * u }); }
  /* синусоиды: эндотелий с окнами, ядра эндотелиоцитов */
  for (const s of [1, -1]) { g.grid(110, 26, (u, v) => { const x = mix(-19, 19, u), z = mix(-6, CUT + .1, v); return [x, s * (4.5 + .06 * Math.sin(x * .8 + s) + .05 * Math.sin(z * 1.6)), z]; }, { c: '#D98A86', m: [B.end, T_FEN, 0, 0], uv: (u, v) => [u * 95, v * 20] }); for (const x of [-11.5, 3.9 * s + .8, 12]) g.at(mat([x, s * 4.68, -1.9], rotB(0, .2, 0)), () => g.shell({ r: [1.3, .3, .9], n: 2.2, co: '#C97874', id: B.end, lip: 100, seg: [36, 20] })); }
  /* соседние гепатоциты прилежат к боковым сторонам */
  for (const s of [-1, 1]) { const nw = p => { const k = sstep(7.4, 0, s * p[0] + 7.4); return [p[0] + s * 14.98 - s * 1.42 * Math.pow(Math.min(1, Math.abs(p[1]) / CR[1]), 1.35) * k, p[1], p[2]]; }; g.shell({ r: CR, n: 6, dir: [0, 0, 1], th: flatCut(CR, 6, CUT), t: .26, co: '#CDB48C', ci: '#EFE4CF', id: B.nb, lip: 104, seg: [130, 40], rimc: '#D3BE97', warp: nw });
    for (const [x, y, a] of [[8.9, 2.1, .4], [9.8, -.4, 1.2], [8.7, -2.4, -.3]]) Parts.mito(g, mat([s * x, y, -.4], rotB(0, 0, a * s), .4), B.nb, { open: false }); }
  /* желчный каналец — щель между двумя соседними гепатоцитами: по половине стенки от каждой клетки, края держат плотные контакты */
  for (const [mx, my] of [[82.7, 186], [777.3, 374]]) { const c = [X3(mx), Y3(my), 0], s = Math.sign(c[0]), a = s * Math.sign(c[1]) * -.33; g.at(mat(c, rotB(0, 0, -a)), () => { g.grid(32, 6, (u, v) => { const q = u * TAU; return [Math.cos(q) * .4 * v, Math.sin(q) * .46 * v, CUT + .07]; }, { c: (u, v) => v < .7 ? '#EDF5DA' : '#DDEBBF', m: P0(B.can), wrap: true }); for (const o of [1, -1]) g.sheet(44, 26, (u, v, w) => { const q = (o * s < 0 ? 0 : Math.PI) + mix(-1.5, 1.5, u), k = Math.pow(Math.max(0, 1 - Math.pow(v, 6)), 1 / 3); return [Math.cos(q) * (.41 + w * .055) * k, Math.sin(q) * (.47 + w * .055) * k, CUT + .22 - v * 3.1]; }, { co: o > 0 ? '#8DB56E' : '#C3B677', id: B.can, th: .11, lip: 110, rimc: o > 0 ? '#A6C987' : '#D8CB93' });
      for (let i = 0; i < 44; i++) { const q = R() * TAU, z = CUT + .08 + R() * .1, d = [Math.cos(q) * .35, Math.sin(q) * .41]; g.tube([[d[0], d[1], z], [d[0] * .6, d[1] * .6, z + .03]], .022, { c: '#A9CB88', m: P0(B.can), seg: 5, sub: 2 }); }
      for (const q of [-.6, .6]) for (let k = 0; k < 9; k++) g.ball([.045 * (k % 2 ? 1 : -1), q + .03 * Math.sin(k * 2), CUT + .1 - k * .24], .085, '#41516A', P0(B.tj, 120), { lv: 1 }); }); }
  /* ядро с порами, грЭПР */
  hepNucleus(g, R); hepRer(g, R);
  /* гладкий ЭПР: сеть трубочек слева снизу */
  const nd = []; for (let i = 0; i < 4000 && nd.length < 62; i++) { const q = [-5.3 + R() * 3.5, -2.75 + R() * 2.5, -1.7 + R() * 1.4]; if (nd.every(p => len(sub(p, q)) > .5)) nd.push(q); }
  const ed = {}; nd.forEach((p, i) => { g.ball(p, .085, '#A9D2E4', [B.ser, T_L, 130, 0], { lv: 2 }); nd.map((q, j) => [len(sub(p, q)), j]).filter(x => x[1] !== i && x[0] < .95).sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, j]) => { const k = Math.min(i, j) + '_' + Math.max(i, j); if (ed[k]) return; ed[k] = 1; g.tube([p, add(lerp3(p, nd[j], .5), [.04 * Math.sin(i), .05, .05]), nd[j]], .055, { c: '#A9D2E4', m: [B.ser, T_L, 130, 0], seg: 8, sub: 5 }); }); });
  /* митохондрии: места и наклоны плоского рисунка; [5] — у контакта с ЭПР */
  [[190, 140, -25], [232, 402, 15], [330, 432, -8], [612, 136, 20], [688, 368, 45], [590, 446, 5], [160, 300, 75], [470, 452, -15], [640, 300, 80]].forEach(([x, y, a], i) => { if (i === 8) return; const id = [B.mitT, B.mit, B.mit, B.mitU, B.mit, B.mit, B.mitL, B.mit][i]; Parts.mito(g, mat(W3(x, y, -.05 + .12 * Math.sin(i * 2)), rotB(0, .12 * Math.sin(i), -a * Math.PI / 180), .43), id, { open: i % 3 !== 1, sid: id, q: .6 }); });
  Parts.mito(g, mat(W3(700, 214, .1), rotB(0, 0, 60 * Math.PI / 180), .43), B.mitC, { open: true, q: .6 });
  /* гликоген, лизосомы, Гольджи */
  [[222, 250], [262, 332], [206, 360], [642, 424], [566, 122]].forEach(([mx, my]) => { const c0 = W3(mx, my, .35); for (let i = 0; i < 9; i++) { const c = add(c0, [(R() - .5) * .5, (R() - .5) * .42, (R() - .5) * .4]); for (let j = 0; j < 9; j++) g.ball(add(c, mul(fib(9, j), .062)), .044, j % 2 ? '#E4C06A' : '#D2A848', P0(B.gly), { lv: 1 }); } });
  [[178, 262, .2, B.lys], [252, 188, .17, B.lysL], [716, 300, .17, B.lys]].forEach(([x, y, r, id]) => g.at(mat(W3(x, y, .4)), () => { g.shell({ r: [r, r, r], dir: norm([.1, .3, 1]), th: 1, t: .045, co: PAL.lys, ci: '#F1BDB8', id, lip: 130, seg: [34, 20], noise: .03 }); for (let i = 0; i < 9; i++) g.ball(mul(fib(9, i), r * .5), .03, PAL.enz, P0(id), { lv: 1 }); }));
  hepGolgi(g);
  /* растворимые белки цитозоля: вне органелл */
  const free = Org.occ(g, [-7.4, -4, -3.4], [7.4, 4, 1.4], .15); for (let i = 0, t = 0; i < 330 && t < 4000; t++) { const p = [(R() * 2 - 1) * 6.6, (R() * 2 - 1) * 3.4, mix(-2.8, .1, R())]; if (len(sub(p, NC)) < 2.35 || Math.abs(p[0]) > 7 * side(p[1]) || !free(p)) continue; i++; g.ball(p, .028 + R() * .035, ['#E6D6C6', '#D9DEE8', '#C9E0D8'][i % 3], P0(B.crowd, 140), { lv: 1, amp: .2, fr: 2, seed: i }); }
  return g;
}
/* эритроциты в синусоидах: [x, y, z, r, цвет, id, тип, 0] */
const RBC = Array.from({ length: 12 }, (_, i) => ({ s: i % 2 ? 1 : -1, x0: i * 3.3, z: -3.2 + (i * 1.7) % 3.4, y: 5.55 + (i * .37) % .62, sp: .4 + (i % 3) * .06 })), rbc = t => RBC.map(c => [((c.x0 + t * c.sp) % 38) - 19, c.s * c.y, c.z, .56, '#C9453C', B.rbc, 0, 0]);
/* Слои механизмов · основа: белки как самостоятельные тела (место, размер и цвет задаёт состояние модели),
   ионы и метаболиты — частицы, РНК — подвижные нити, стрелки и подписи — поверх сцены.
   Слой рисует ровно то, что рисует плоская схема страницы при тех же уровнях 0–3. */
const LAY = {}, BASE = '#D3DAE3', ID0 = 22;
const Pr = {
  /* глобула с бугристой поверхностью; n — число долей */
  blob(g, id, r = .24, o = {}) { const n = o.n || 1, c = o.c || BASE; if (n === 1) return g.ball([0, 0, 0], r, c, P0(id, 100), { lv: 3, amp: .13, fr: 2.4, seed: id * 1.7 + (o.seed || 0), s: o.s || null }); for (let i = 0; i < n; i++) { const d = fib(n, i); g.ball(mul(d, r * .5), r * (.62 + .1 * Math.sin(i * 2.3 + id)), i % 2 ? c : mixc(c, '#FFFFFF', .16), P0(id, 100), { lv: 3, amp: .14, fr: 2.3, seed: i + id }); } },
  /* киназа: малая и большая доли, между ними щель */
  kin(g, id, r = .26) { g.ball([-.05 * r / .26, r * .52, 0], r * .66, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .13, fr: 2.4, seed: id }); g.ball([.03, -r * .36, 0], r * .86, BASE, P0(id, 110), { lv: 3, amp: .13, fr: 2.4, seed: id + 3 }); g.ball([r * .62, r * .1, .05], r * .34, BASE, P0(id, 110), { lv: 2, amp: .1, fr: 2, seed: id }); },
  /* спирали через мембрану: y вверх — наружу */
  helices(g, id, L, r = .06, h = .56) { L.forEach(([x, z, t = 0], i) => g.tube([[x, -h / 2, z], [x + t * .5, 0, z + .02], [x + t, h / 2, z]], r, { c: i % 2 ? BASE : mixc(BASE, '#FFFFFF', .2), m: [id, T_ROPE, 110, 0], seg: 10, sub: 5 })); },
  gpcr(g, id) { this.helices(g, id, Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return [Math.cos(a) * .15, Math.sin(a) * .13, .05 * Math.sin(i * 2)]; }), .062, .62); g.ball([0, -.38, 0], .13, BASE, P0(id, 110), { lv: 2, amp: .15, fr: 2 }); g.ball([-.08, .36, .03], .09, BASE, P0(id, 110), { lv: 2, amp: .15, fr: 2 }); },
  /* рецепторная тирозинкиназа: пара цепей */
  rtk(g, id, w = .13) { for (const s of [-1, 1]) { this.helices(g, id, [[s * w * .8, 0, 0]], .062, .54); g.ball([s * w * 1.1, .34, 0], .125, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s }); g.ball([s * w * 1.75, .5, 0], .105, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s * 3 }); g.ball([s * w * 1.15, -.38, .02], .14, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s * 5 }); g.ball([s * w * 1.3, -.57, 0], .11, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s * 7 }); } },
  /* канал: кольцо спиралей с порой */
  pore(g, id, n = 6, R = .16, r = .06, h = .5) { this.helices(g, id, Array.from({ length: n }, (_, i) => { const a = i / n * TAU + .3; return [Math.cos(a) * R, Math.sin(a) * R, 0]; }), r, h); },
  /* отрезок ДНК между точками, концы плавно сходят на нет */
  dna(g, id, a, b, o = {}) { return Parts.dna(g, o.P || [a, lerp3(a, b, .5), b], id, Object.assign({ r: .068, w: .02, pitch: .42, sub: 12, cA: '#3D4C66', cB: '#8593AB' }, o)); },
  /* нуклеосома: октамер гистонов и 1,65 витка ДНК; ось — вдоль z */
  nucleosome(g, id, s = 1, cc = ['#8F8BE8', '#A7A4F0', '#7C78DA', '#B8B5F5'], o = {}) { g.at(mat([0, 0, 0], rotB(.32, .5, 0), s), () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.ball([Math.cos(a) * .105, Math.sin(a) * .105, (i % 2 ? 1 : -1) * .06], .1, cc[(i >> 1) % 4], P0(id, 130), { lv: 2, amp: .1, fr: 2.4, seed: i }); }
    if (!o.bare) { const P = Array.from({ length: 27 }, (_, i) => { const t = i / 26, a = Math.PI * 1.1 - t * 1.65 * TAU; return [Math.cos(a) * .27, Math.sin(a) * .27, (t - .5) * .25]; }); Parts.dna(g, P, id, { r: .058, w: .018, pitch: .4, sub: 3, cA: '#3D4C66', cB: '#8593AB' }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05, d = [Math.cos(a), Math.sin(a), (i % 2 ? .5 : -.5)]; g.tube([mul(d, .18), mul(d, .36), add(mul(d, .46), [.05 * Math.sin(i * 3), .05 * Math.cos(i * 2), .03])], .012, { c: cc[i % 4], m: P0(id), seg: 5, sub: 4 }); } }); },
  pol(g, id, r = .3) { [[-.3, .24, -.1, .62], [.3, .34, -.16, .62], [.5, -.05, -.2, .5], [-.36, -.28, -.1, .58], [.18, -.42, -.12, .6], [0, .05, -.45, .75]].forEach(([x, y, z, q], i) => g.ball([x * r * 1.5, y * r * 1.5, z * r * 1.5], r * q, i % 2 ? BASE : mixc(BASE, '#FFFFFF', .18), P0(id, 100), { lv: 3, amp: .14, fr: 2.4, seed: i })); }
};
/* слой = набор тел со своими номерами; функция draw заполняет цель (место, размер, цвет) по состоянию */
class Layer {
  constructor(def) { this.def = def; const q = def.tf; /* tf: механизм целиком переносится и уменьшается, чтобы не заходить на соседние мембраны; c и to — точки рисунка; raw: 1 у тела, потока, стрелки или подписи — место в общей клетке, без переноса */ this.k = q ? q.s || 1 : 1; this.T = q ? p => { const c = W3(q.c[0], q.c[1], .66), t = W3(q.to[0], q.to[1], .66); return p.map((v, i) => t[i] + this.k * (v - c[i])); } : p => p; this.g = new Geo(); this.K = {}; this.L = []; def.build.call(def, this); this.def.n = this.L.length; }
  body(key, at, fn, o = {}) { const id = ID0 + this.L.length; if (id > 63) throw new Error('много тел: ' + key); fn(this.g, id); const b = Object.assign({ key, id, at: o && o.raw ? at : this.T(at), ph: null, tip: null }, o); this.K[key] = b; this.L.push(b); return b; }
  view(ph, c) { const v = this.def.view(ph, c), q = this.def.tf; return q ? v.map((x, i) => q.to[i % 2] + this.k * (x - q.c[i % 2])) : v; }
  state(s, cond, ph) { const o = new Out(this); this.def.draw.call(this.def, s, cond, o, ph); return o; }
}
class Out {
  constructor(l) { this.l = l; this.b = {}; this.dots = {}; this.rna = {}; this.ar = []; this.tags = []; this.hide = {}; l.L.forEach(b => { this.b[b.id] = { p: b.at, s: b.raw ? 1 : l.k, c: '#94A3B8', a: 0, h: 0 }; }); }
  /* тело: место, цвет c с силой a, h = 1 — скрыто */
  p(key, o = {}) { const b = this.l.K[key]; if (!b) throw new Error('нет тела ' + key); const t = this.b[b.id]; if (o.at) t.p = this.l.T(o.at); if (o.s != null) t.s = o.s * this.l.k; if (o.c) { t.c = o.c; t.a = o.a == null ? .85 : o.a; } if (o.h != null) t.h = o.h ? 1 : 0; return t.p; }
  off(...keys) { keys.forEach(k => this.p(k, { h: 1 })); }
  /* частицы: видны первые n точек; j — дрожание, f — [откуда, куда, скорость] поток */
  d(key, P, o) { const T = this.l.T; if (this.l.def.tf && !(o && o.raw)) { P = P.map(T); if (o.f) o = Object.assign({}, o, { f: typeof o.f[0][0] === 'number' ? o.f.map(T) : o.f.map(q => q.map(T)) }); } this.dots[key] = Object.assign({ P, n: P.length, r: .07, c: '#EA580C', j: .04, e: 0 }, o); }
  phos(key, P, r = .072) { this.d(key, P, { r, c: '#E11D48', j: .012 }); }
  /* нить РНК: P — опорные точки, w — толщина */
  r(key, P, o = {}) { this.rna[key] = Object.assign({ P: P.map(this.l.T), w: .032, c: '#DC2626', on: 1 }, o); }
  /* стрелка: kind — cat | act | inf | mv | inh | ca; b — прогиб (dx, dy) в единицах сцены */
  /* переход «mv» между цитоплазмой и ядром идёт через пору; po: 1 — то же для других стрелок, po: 0 — отключить */
  a(kind, A, Z, o = {}) { if (!o.raw) { if (typeof A !== 'string') A = this.l.T(A); if (typeof Z !== 'string') Z = this.l.T(Z); } const q = v => typeof v === 'string' ? this.b[this.l.K[v].id].p : v; this.ar.push(Object.assign({ kind, A, Z, b: [0, 0] }, o)); if (o.po || kind === 'mv' && o.po !== 0) this.ar[this.ar.length - 1].v = nucGate(q(A), q(Z)); }
  /* подпись: d — сдвиг в точках экрана; k: '' | 'in' (внутри тела) | 'sm'; m — важная (видна и на телефоне) */
  t(t, p, o = {}) { if (typeof p !== 'string' && !o.raw) p = this.l.T(p); this.tags.push(Object.assign({ t, p, dx: 0, dy: 0, k: '', c: null, ph: null, m: 0, nl: 0, ic: 0 }, o)); }
}
const lvl = (a, v) => a[Math.max(0, Math.min(3, v))];
/* Слои S01, S02, S04, S06: приём сигнала на мембране, киназы, выход в ядро */
const PH_ = '#E11D48', RNA_ = '#DC2626';
/* волнистая нить от точки рисунка: n — длина в точках рисунка */
const wav = (x, y, z = 1.3, n = 30, a = .07, dy = 0) => Array.from({ length: 7 }, (_, i) => W3(x + n * i / 6, y + dy * i / 6, z)).map((p, i) => [p[0], p[1] + (i % 2 ? a : -a), p[2] + .05 * Math.sin(i * 1.7)]);
/* новая РНК, отходящая от гена вверх и вбок; k — номер нити */
const nas = (x, y, z, k, l = 1) => { const p = W3(x, y, z); return [[0, 0, 0], [.03, .13, .05], [.11, .22, .1], [.07, .35, .13], [.16, .46, .15], [.12, .6, .16]].map(q => add(p, [q[0] * l + .13 * k * Math.min(1, q[1] * 3), q[1] * l * (1 - .1 * k), q[2] + .06 * k])); };
const gene = (l, key, x, y, w, z, ph, tip) => l.body(key, W3(x, y, z), (g, id) => { Pr.dna(g, id, [-w / 2, 0, 0], [w / 2, 0, 0], { P: [[-w / 2 - .22, .1, -.2], [-w / 2, 0, 0], [0, .02, .03], [w / 2, 0, 0], [w / 2 + .22, -.1, -.2]] }); }, { ph, tip, r: w / 2 });
const lig3 = (y0 = 30) => [[40, 30], [256, 34], [420, 26], [214, 22], [350, 22]].map(([x, y]) => W3(x, y + (y0 - 30), .9));
const NZ = .05;

LAY.S01 = {
  hide: [B.mitT],
  build(l) {
    l.body('egfr', W3(242, 92, 1.44), (g, id) => Pr.rtk(g, id, .13), { ph: 1, tip: 'рецептор EGF', r: .4 });
    l.body('grb2', W3(264, 125), (g, id) => Pr.blob(g, id, .13), { ph: 2, tip: 'GRB2', r: .15 });
    l.body('sos1', W3(292, 130), (g, id) => Pr.blob(g, id, .27, { n: 4 }), { ph: 2, tip: 'SOS1', r: .3 });
    l.body('ras', W3(334, 106, 1.4), (g, id) => { Pr.blob(g, id, .22, { n: 3 }); g.tube([[0, .15, 0], [.03, .27, 0], [-.02, .4, -.02]], .03, { c: '#E0A24A', m: P0(id), seg: 6, sub: 5 }); }, { ph: 2, tip: 'RAS', r: .27 });
    l.body('raf', W3(422, 134), (g, id) => Pr.kin(g, id, .27), { ph: 3, tip: 'RAF', r: .32 });
    l.body('mek', W3(404, 198), (g, id) => Pr.kin(g, id, .27), { ph: 3, tip: 'MEK', r: .32 });
    l.body('erk', W3(344, 238), (g, id) => Pr.kin(g, id, .28), { ph: 3, tip: 'ERK', r: .33 });
    l.body('erkN', W3(428, 262, NZ + .1), (g, id) => Pr.kin(g, id, .17), { ph: 3, tip: 'ERK в ядре', r: .2 });
    for (let i = 0; i < 3; i++) l.body('dusp' + i, W3([318, 302, 328][i], [272, 288, 296][i]), (g, id) => Pr.blob(g, id, .12, { n: 2 }), { ph: 7, tip: 'фосфатаза DUSP', r: .16 });
    l.body('inhb', W3(376, 212, 1.62), (g, id) => { g.ball([0, 0, 0], .1, '#475569', P0(id), { lv: 2 }); g.ball([.12, .05, .02], .07, '#64748B', P0(id), { lv: 2 }); g.ball([-.11, -.04, 0], .07, '#64748B', P0(id), { lv: 2 }); }, { tip: 'ингибитор MEK', r: .16 });
    gene(l, 'cfos', 452, 300, .72, NZ, 3, 'ген c-fos'); gene(l, 'ap1', 505, 350, 1.0, NZ, 6, 'ген-мишень AP-1');
    [[494, 322], [512, 312], [530, 322], [548, 310], [562, 326]].forEach(([x, y], i) => l.body('fos' + i, W3(x, y, NZ + .2 + .06 * (i % 2)), (g, id) => Pr.blob(g, id, .135, { n: 2 }), { ph: 5, tip: 'белок c-Fos', r: .17 }));
    l.body('fosA', W3(491, 343, NZ + .12), (g, id) => { Pr.blob(g, id, .13, { n: 2 }); g.tube([[.02, .1, 0], [.09, .26, .02], [.13, .42, 0]], .045, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 8, sub: 5 }); }, { ph: 6, tip: 'AP-1: c-Fos', r: .17 });
    l.body('jun', W3(508, 343, NZ + .12), (g, id) => { Pr.blob(g, id, .13, { n: 2 }); g.tube([[-.02, .1, 0], [-.07, .26, .05], [-.11, .42, .06]], .045, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 8, sub: 5 }); }, { ph: 6, tip: 'AP-1: Jun', r: .17 });
  },
  view: ph => [[196, 40, 580, 380], [196, 26, 430, 200], [212, 40, 450, 220], [214, 60, 520, 362], [214, 60, 520, 362], [270, 200, 600, 424], [380, 200, 616, 390], [214, 70, 600, 390]][ph],
  draw(s, cond, o) {
    const on = s.egf > 0, BL = '#1D4ED8', EG = '#B45309', IN = '#B91C1C', FO = '#0F766E', g = '#94A3B8';
    if (on) { o.d('egf', [[352, 46], [470, 44], [560, 50], [700, 44], [208, 44]].map(([x, y]) => W3(x, y, 1)), { r: .1, c: EG, j: .1 }); o.d('egfb', [W3(224, 69, 1.5), W3(260, 69, 1.5)], { r: .09, c: EG, j: .01 }); /* по одной молекуле на каждую цепь, снаружи димера */ o.t('EGF', W3(352, 46, 1), { c: EG, dy: -18, m: 1 }); o.phos('pR', [W3(229, 118, 1.55), W3(256, 118, 1.55)]); }
    o.p('egfr', { c: on ? BL : g, a: on ? .85 : .25 }); o.t('EGFR', W3(242, 98, 1.5), { c: on ? BL : g, dx: -34, ph: 1, m: 1 });
    const so = W3(on ? 294 : 306, on ? 130 : 186); o.p('sos1', { at: so, c: '#7C3AED', a: on ? .62 : .12 }); o.p('grb2', { at: add(so, [-.52, .1, .05]), c: '#7C3AED', a: on ? .85 : .15 }); o.t('SOS1', 'sos1', { k: 'in', c: '#7C3AED', on, ph: 2 }); if (on) o.t('GRB2', add(so, [-.52, .1, .05]), { c: '#6D28D9', dy: 24, dx: -8 }); if (s.fb >= 2 && on) o.phos('pS', [add(so, [.28, .2, .2])]);
    if (on) o.a('act', 'sos1', 'ras');
    const rl = s.rasgtp; o.p('ras', { c: '#15803D', a: lvl([.1, .4, .7, .95], rl) }); o.t('RAS', 'ras', { k: 'in', c: '#15803D', on: rl > 0, ph: 2 }); if (cond === 'ras61') o.d('mut', [W3(327, 112, 1.68)], { r: .07, c: IN, j: 0 }); const gt = rl >= 2; o.d('nuc', [W3(341, 101, 1.62)].concat(gt ? [W3(345, 98, 1.62)] : []), { r: .05, c: gt ? '#F59E0B' : '#CBD5E1', j: .005 }); o.t(gt ? 'GTP' : 'GDP', W3(342, 100, 1.6), { c: gt ? '#15803D' : g, dx: 34, dy: -4 });
    const raf = (s.raf === undefined ? rl : s.raf) >= 2, eo = s.perk >= 2, rp = rl >= 2 ? W3(374, 119, 1.32) : W3(422, 146); /* RAS·GTP удерживает RAF у мембраны */
    if (rl >= 2 && !raf) { o.p('raf', { at: rp, c: '#0E7490', a: .28 }); o.t('RAF', 'raf', { k: 'in', c: '#0E7490', on: 0, ph: 3 }); } else { o.p('raf', { at: rp, c: '#0E7490', a: raf ? .88 : .06 }); o.t('RAF', 'raf', { k: 'in', c: '#0E7490', on: raf, ph: 3 }); }
    o.p('mek', { c: '#0369A1', a: raf ? .88 : .06 }); o.t('MEK', 'mek', { k: 'in', c: '#0369A1', on: raf, ph: 3 }); if (raf) o.phos('pM', [W3(418, 208, 1.55), W3(393, 185, 1.6)]);
    o.p('erk', { c: BL, a: lvl([.05, .35, .65, .9], s.perk) }); o.t('ERK', 'erk', { k: 'in', c: BL, on: s.perk > 0, ph: 3 }); const pe = []; if (eo) pe.push(W3(330, 224, 1.55), W3(360, 250, 1.55)); o.phos('pE', pe); if (s.fb >= 2) o.phos('pF', [add(rp, [.3, .2, .2])]);
    if (rl >= 2) o.a('act', 'ras', 'raf'); if (raf) o.a('cat', 'raf', 'mek'); if (raf && s.perk >= 1) o.a('cat', 'mek', 'erk');
    if (cond === 'mek' && on && rl >= 2 && s.perk <= 1) o.t('ингибитор', 'inhb', { c: '#334155', dy: 22, m: 1 }); else o.off('inhb');
    if (eo) { o.p('erkN', { c: BL, a: .88 }); o.a('mv', 'erk', 'erkN', { b: [0, -.3] }); } else o.p('erkN', { at: W3(370, 252), h: 1 });
    if (s.fb >= 1) { const op = lvl([0, .45, .75, 1], s.fb); o.a('inh', 'erk', 'sos1', { b: [-.6, 0], op }); o.a('inh', 'erk', 'raf', { b: [.5, -.1], op }); o.t('торможение', W3(450, 168), { c: IN, dx: 30, ph: 4 }); }
    for (let i = 0; i < 3; i++) o.p('dusp' + i, i < s.dusp ? { c: '#EA580C', a: .9 } : { h: 1 }); if (s.dusp > 0) { o.t('DUSP', 'dusp1' in o.l.K && s.dusp > 1 ? 'dusp1' : 'dusp0', { c: '#EA580C', dx: -40, ph: 7 }); if (s.dusp >= 2) o.a('inh', W3(320, 266, 1.4), 'erk'); }
    const act = s.perk >= 2 || (s.perk >= 1 && s.fosm >= 3); o.p('cfos', { c: '#1F2937', a: .15 }); o.t('c-fos', W3(452, 306, NZ), { dy: 20, it: 1, ph: 3 }); [0, 1].forEach(i => o.r('nf' + i, nas(462, 298, NZ + .1, i), { on: act ? 1 : 0 }));
    const mp = [[300, 338], [336, 348], [298, 368], [344, 380], [310, 400], [380, 350]], nm = lvl([0, 2, 4, 6], s.fosm); mp.forEach(([x, y], i) => o.r('m' + i, wav(x, y), { on: i < nm ? 1 : 0, cap: 1 })); if (nm) o.t('мРНК c-fos', W3(318, 346), { c: RNA_, dx: -56, dy: -14 });
    const nf = lvl([0, 1, 3, 5], s.fosp), pp = []; for (let i = 0; i < 5; i++) { if (i >= nf) { o.p('fos' + i, { at: W3(330 + i * 12, 390, 1), h: 1 }); continue; } o.p('fos' + i, { c: FO, a: s.fosp === 1 ? .45 : .9 }); const b = l3(o, 'fos' + i); if (s.fosp >= 2) pp.push(add(b, [.13, .12, .08])); if (s.pfos >= 2) pp.push(add(b, [-.13, .12, .08])); if (cond === 'def') o.d('def' + i, [add(b, [-.13, .1, .1])], { r: .05, c: IN, j: 0 }); } o.phos('pFos', pp, .055); if (nf) o.t('c-Fos', W3(548, 306, NZ + .2), { c: FO, dy: -20, dx: 14, ph: 5, m: 1 });
    o.p('ap1', { c: '#1F2937', a: .15 }); o.t('мишень AP-1', W3(505, 356, NZ), { dy: 22, ph: 6 }); if (s.ap1 > 0) { o.p('fosA', { c: FO, a: .9 }); o.p('jun', { c: '#64748B', a: .85 }); o.t('Jun', W3(511, 340, NZ + .15), { k: 'sm', dx: 24 }); } else { o.off('fosA', 'jun'); } for (let i = 0; i < 3; i++) o.r('na' + i, nas(528, 350, NZ + .1, i), { on: i < s.ap1 ? 1 : 0 });
  }
};
const l3 = (o, k) => o.b[o.l.K[k].id].p;

/* инсулиновый рецептор: Λ-образная пара цепей */
const insr = (g, id) => { for (const s of [-1, 1]) { Pr.helices(g, id, [[s * .16, 0, -s * .06]], .065, .56); g.ball([s * .2, .32, 0], .13, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s }); g.ball([s * .13, .5, 0], .13, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s * 2 }); g.ball([s * .2, -.4, 0], .15, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s * 4 }); g.ball([s * .17, -.6, .02], .11, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s * 6 }); } };
const NUC_ = [[483, 312], [455, 302], [530, 300], [470, 255], [540, 318], [505, 342], [560, 300], [448, 328], [452, 268], [570, 256]], CYT_ = [[272, 170], [430, 150], [284, 222], [256, 290], [300, 330], [340, 262], [352, 372], [408, 396], [392, 240], [330, 300], [282, 392], [398, 346]];
LAY.S02 = {
  build(l) {
    l.body('ir', W3(300, 92, 1.44), insr, { ph: 1, tip: 'рецептор инсулина', r: .4 });
    l.body('irs', W3(306, 133), (g, id) => Pr.blob(g, id, .17, { n: 3, s: [1.4, .8, 1] }), { ph: 2, tip: 'IRS: субстрат рецептора инсулина', r: .22 });
    l.body('pi3k', W3(336, 123, 1.34), (g, id) => Pr.blob(g, id, .22, { n: 4 }), { ph: 2, tip: 'PI3K', r: .26 });
    l.body('akt', W3(384, 154), (g, id) => Pr.kin(g, id, .26), { ph: 2, tip: 'AKT', r: .31 });
    for (let i = 0; i < 12; i++) l.body('fx' + i, W3(...NUC_[i % 10], NZ), (g, id) => Pr.blob(g, id, .15, { n: 3 }), { ph: 3, tip: 'FOXO1', r: .19 });
    for (let i = 0; i < 12; i++) l.body('y' + i, W3(...CYT_[i]), (g, id) => { for (const s of [-1, 1]) g.tube([[s * .03, -.17, .02], [s * .17, -.13, .04], [s * .25, 0, .06]], .06, { c: '#E3B341', m: [id, T_ROPE, 90, 0], seg: 8, sub: 5 }); }, { ph: 3, tip: '14-3-3', r: .2 });
    l.body('dna', W3(500, 333, NZ), (g, id) => Pr.dna(g, id, [], [], { P: [[-1.22, .4, -.5], [-1.08, .1, -.1], [-.55, 0, 0], [0, .02, .02], [.6, 0, 0], [1.08, .1, -.1], [1.22, .4, -.5]] }), { ph: 4, tip: 'промотор G6PC', r: .4 });
    for (const [k, x] of [['ire', 474], ['mfa', 494]]) l.body(k, W3(x, 333, NZ), (g, id) => Parts.dna(g, [[-.17, 0, .005], [0, .005, .01], [.17, 0, .015]], id, { r: .083, w: .024, pitch: .42, sub: 8, cA: k === 'ire' ? '#7C3AED' : '#0F766E', cB: k === 'ire' ? '#C4B5FD' : '#5EEAD4' }), { ph: 4, tip: k === 'ire' ? 'участок IRE' : 'мотив FoxA', r: .2 });
    for (const [k, x, y] of [['nA', 448, 326], ['nB', 556, 326]]) l.body(k, W3(x, y, NZ - .12), (g, id) => Pr.nucleosome(g, id, .8), { tip: 'нуклеосома', r: .3 });
    l.body('foxa', W3(494, 322, NZ + .12), (g, id) => Pr.blob(g, id, .15, { n: 3 }), { ph: 4, tip: 'FoxA', r: .19 });
    l.body('pol', W3(522, 326, NZ + .12), (g, id) => Pr.pol(g, id, .25), { ph: 5, tip: 'РНК-полимераза II', r: .32 });
  },
  view: ph => [[384, 190, 616, 400], [200, 24, 440, 190], [226, 40, 460, 200], [226, 70, 610, 410], [410, 230, 590, 370], [410, 230, 590, 370], [410, 230, 720, 470], [200, 40, 610, 410], [384, 190, 616, 400]][ph],
  draw(s, cond, o) {
    const on = s.ins > 0, g = '#94A3B8', BL = '#1D4ED8', IN = '#B45309', FX = '#7C3AED', FA = '#0F766E', rc = on ? BL : g;
    if (on) { o.d('ins', lig3(), { r: .11, c: IN, j: .1 }); o.d('insb', [W3(300, 66, 1.55)], { r: .11, c: IN }); o.t('инсулин', W3(214, 26, .9), { c: IN, dx: -44, m: 1 }); o.phos('pR', [W3(286, 116, 1.6), W3(314, 116, 1.6)]); }
    o.p('ir', { c: rc, a: on ? .85 : .25 }); o.t('рецептор инсулина', W3(294, 92, 1.5), { c: rc, dx: -84, ph: 1, m: 1 });
    o.p('irs', { at: W3(on ? 306 : 296, on ? 133 : 156), c: '#0E7490', a: on ? .7 : .1 }); o.t('IRS', 'irs', { c: on ? '#0E7490' : '#64748B', dx: -30, dy: 22, ph: 2 }); if (on) o.phos('pi', [W3(311, 124, 1.56)]); if (s.pip3 > 0) { o.p('pi3k', { c: '#3B82F6', a: .75 }); o.t('PI3K', 'pi3k', { k: 'in', c: BL, on: 1 }); } else o.p('pi3k', { at: W3(338, 160), h: 1 });
    const pi = s.pip3 >= 2; o.d('pip', Array.from({ length: 22 }, (_, i) => W3(322 + (i >> 1) * 8, 101.5, 1.46 - (i % 2) * .16)), { r: .062, c: pi ? '#15803D' : '#CBD5E1', j: .012 }); o.t('PIP₃', W3(404, 101.5, 1.46), { c: pi ? '#15803D' : g, dx: 32, ph: 2 }); if (pi) o.a('cat', 'pi3k', W3(358, 105, 1.4));
    const ak = s.akt >= 2, ap = W3(384, ak ? 120 : 154); o.p('akt', { at: ap, c: BL, a: ak ? .85 : .06 }); o.t('AKT', 'akt', { k: 'in', c: BL, on: ak, ph: 2 }); if (ak) o.phos('pA', [add(ap, [.3, .16, .1]), add(ap, [.3, -.16, .1])]);
    const nn = lvl([1, 3, 7, 10], s.nuc), nP = s.pfoxo >= 2 ? 12 : s.pfoxo === 1 ? 5 : 0, pp = []; for (let i = 0; i < 12; i++) { const inN = i < nn, [x, y] = inN ? NUC_[i] : CYT_[i], lo = inN && i === 0, at = lo ? W3(474, 321, NZ + .12) : W3(x, y, inN ? NZ + .1 + .08 * (i % 3) : 1.3), ph = !inN && nP > 0; o.p('fx' + i, lo && s.occF < 2 ? { at, h: 1 } : { at, c: FX, a: .85 }); if (ph) pp.push(add(at, [.15, .13, .08])); o.p('y' + i, ph ? { at: add(at, [0, -.03, .02]), c: '#CA8A04', a: .5 } : { at, h: 1 }); } o.phos('pX', pp, .062);
    o.t('FOXO1', 'fx' + (nn > 6 ? 1 : nn), { c: FX, dy: -24, ph: 3, m: 1 }); if (nn && nn <= 6) o.t('FOXO1', 'fx' + (nn > 1 ? 1 : 0), { c: FX, dy: -24, ph: 3 }); if (s.pfoxo >= 2 && s.nuc <= 1) o.t('14-3-3', 'y5', { c: '#CA8A04', dy: 24, dx: -10 });
    if (ak && s.pfoxo >= 2) o.a('cat', 'akt', W3(388, 226, 1.3)); if (s.nuc <= 2 && s.pfoxo >= 1) o.a('mv', W3(450, 262, .9), W3(382, 252, 1.3), { b: [-.1, -.1] }); if (s.nuc >= 2 && s.pfoxo <= 1 && !on && s.akt <= 1) o.a('mv', W3(380, 250, 1.3), W3(450, 262, .9), { b: [-.1, -.1] });
    o.p('foxa', s.occA ? { c: FA, a: lvl([0, .3, .6, .9], s.occA), s: lvl([0, .72, .9, 1], s.occA) } : { h: 1 }); if (s.occA >= 2) o.t('FoxA', 'foxa', { c: FA, dy: -26 }); o.p('pol', s.pol ? { c: '#374151', a: lvl([0, .2, .5, .72], s.pol), s: lvl([0, .72, .9, 1], s.pol) } : { h: 1 }); if (s.pol >= 2) o.t('Pol II', 'pol', { c: '#374151', dy: -30, dx: 16 });
    o.d('ac', s.pol >= 2 ? [W3(446, 313, NZ + .2), W3(556, 313, NZ + .2)] : [], { r: .06, c: '#16A34A', j: .01 }); if (s.occF && s.occF < 2) o.d('f1', [W3(474, 322, NZ + .16)], { r: .06, c: FX, j: .06 });
    o.t('G6PC', W3(516, 336, NZ), { dy: 24, ph: 4, it: 1, m: 1 }); for (let i = 0; i < 3; i++) o.r('n' + i, nas(530, 328, NZ + .22, i), { on: i < s.nrna ? 1 : 0 });
    const mp = [[600, 392], [640, 388], [612, 364], [560, 402], [572, 376], [660, 300]], nm = lvl([0, 2, 4, 6], s.mrna); mp.forEach(([x, y], i) => o.r('m' + i, wav(x, y, 1.1), { on: i < nm ? 1 : 0, cap: 1 })); if (nm) o.t('мРНК G6PC', W3(640, 388, 1.1), { c: RNA_, dy: 26 });
  }
};

const CAMP_ = [[340, 150], [366, 140], [312, 172], [388, 166], [346, 184], [406, 150], [380, 132], [356, 124], [398, 190], [332, 196], [410, 172], [364, 206]];
const GLU_ = 210;
LAY.S04 = {
  build(l) {
    l.body('gr', W3(301, 92, 1.44), (g, id) => Pr.gpcr(g, id), { ph: 1, tip: 'рецептор глюкагона', r: .38 });
    l.body('b2', W3(386, 92, 1.42), (g, id) => Pr.gpcr(g, id), { ph: 1, tip: 'β2-адренорецептор: окно в другую клетку', r: .38 });
    l.body('gs', W3(315, 113, 1.4), (g, id) => { Pr.blob(g, id, .17, { n: 3 }); g.tube([[-.04, .12, 0], [-.05, .24, .01], [-.02, .36, 0]], .026, { c: '#E0A24A', m: P0(id), seg: 6, sub: 4 }); }, { ph: 2, tip: 'Gαs·GTP', r: .24 });
    l.body('ac', W3(334, 92, 1.42), (g, id) => { Pr.pore(g, id, 8, .16, .05, .5); g.ball([-.09, -.36, 0], .15, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3 }); g.ball([.11, -.36, .02], .15, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: 3 }); }, { ph: 2, tip: 'аденилатциклаза', r: .36 });
    l.body('pkaR', W3(264, 312), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .11, .04, 0], .13, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s }); g.tube([[s * .1, -.04, 0], [s * .07, -.16, .02], [s * .035, -.3, .02]], .04, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 8, sub: 5 }); } }, { ph: 4, tip: 'PKA: димер регуляторных субъединиц (R)', r: .26 });
    for (const k of ['c1', 'c2']) l.body(k, W3(k === 'c1' ? 252 : 276, 304), (g, id) => Pr.kin(g, id, .18), { ph: 4, tip: 'PKA: каталитическая субъединица C', r: .22 });
    l.body('akap', W3(264, 328, 1.3), (g, id) => { g.tube([[.05, .1, .05], [0, -.02, .06], [-.14, -.08, .04], [-.3, -.02, 0], [-.44, -.12, -.03], [-.52, -.34, -.08]], .055, { c: BASE, m: [id, T_ROPE, 90, 0], seg: 9, sub: 7 }); g.ball([-.53, -.38, -.09], .1, BASE, P0(id, 110), { lv: 2, amp: .14, fr: 2.2 }); }, { ph: 4, tip: 'AKAP держит PKA за регуляторные субъединицы', r: .3 });
    l.body('phk', W3(246, 257, 1.36), (g, id) => Pr.blob(g, id, .2, { n: 4 }), { ph: 5, tip: 'киназа фосфорилазы', r: .25 }); l.body('cN', W3(426, 288, NZ + .2), (g, id) => Pr.kin(g, id, .15), { ph: 5, tip: 'PKA: субъединица C в ядре', r: .19 });
    l.body('phos', W3(203, 246), (g, id) => { for (const s of [-1, 1]) g.ball([s * .13, 0, 0], .18, s > 0 ? BASE : mixc(BASE, '#FFFFFF', .2), P0(id, 100), { lv: 3, amp: .15, fr: 2.3, seed: s }); }, { ph: 5, tip: 'гликогенфосфорилаза', r: .3 });
    l.body('creb', W3(458, 312, NZ + .1), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .1, .1, 0], .11, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s }); g.tube([[s * .08, .04, 0], [s * .05, -.1, s * .04], [s * .1, -.24, s * .03]], .042, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 8, sub: 5 }); } }, { ph: 5, tip: 'CREB', r: .24 });
    gene(l, 'cre', 460, 328, .8, NZ, 5, 'участок ДНК');
    { const m = pmAt(GLU_, -1); l.body('glt', m.p, (g, id) => Parts.carrier(g, mat([0, 0, 0], rotB(0, 0, m.a), .8), id), { ph: 6, tip: 'переносчик глюкозы', r: .3 }); }
  },
  view: ph => [[196, 40, 500, 350], [196, 22, 440, 190], [240, 40, 440, 200], [230, 50, 450, 230], [180, 220, 330, 350], [150, 200, 500, 540], [180, 50, 450, 340], [150, 40, 500, 540]][ph],
  draw(s, cond, o) {
    const on = s.glu > 0, g = '#94A3B8', BL = '#1D4ED8', GL = '#B45309', CA = '#0891B2', PK = '#2563EB', GC = '#CA8A04', act = s.ract >= 2, rc = act ? BL : on ? '#64748B' : g;
    if (on) { o.d('glu', [[124, 38], [178, 26], [222, 44], [296, 30], [356, 42]].map(([x, y]) => W3(x, y, .9)), { r: .11, c: GL, j: .1 }); o.d('glub', [W3(301, 66, 1.56)], { r: .1, c: GL }); o.t('глюкагон', W3(222, 44, .9), { c: GL, dx: -46, m: 1 }); }
    o.p('gr', { c: rc, a: act ? .85 : on ? .5 : .25 }); o.t('рецептор глюкагона', W3(296, 94, 1.5), { c: rc, dx: -80, ph: 1, m: 1 }); o.p('b2', { c: '#B9A5C9', a: .6 }); o.t('β2-АР (окно)', W3(390, 94, 1.5), { c: '#8B7CA6', dx: 60, ph: 1 });
    const ac = s.ac > 0; if (act) { o.p('gs', { c: '#3B82F6', a: .75 }); o.t('Gαs·GTP', 'gs', { c: BL, dy: 32, dx: -30 }); } else o.p('gs', { at: W3(304, 113, 1.4), h: 1 });
    o.p('ac', { c: BL, a: ac ? .72 : .12 }); o.t('АЦ', W3(334, 82, 1.45), { c: ac ? BL : g, dy: -26, ph: 2, m: 1 });
    o.d('camp', CAMP_.slice(0, lvl([0, 3, 7, 12], s.camp)).map(([x, y], i) => W3(x, y, 1.2 + .3 * Math.sin(i * 2.1))), { r: .075, c: CA, j: .11 }); if (s.camp > 0) o.t('cAMP', W3(312, 172), { c: CA, dy: 26, dx: -26, ph: 3, m: 1 }); if (ac && s.camp >= 1) o.a('cat', W3(337, 108, 1.4), W3(350, 142, 1.35), { c: CA, np: 1 });
    /* cAMP у мишени — отдельный уровень */
    o.d('campN', [[222, 288], [248, 326], [284, 284], [292, 318], [268, 272]].slice(0, lvl([0, 1, 3, 5], s.campN)).map(([x, y]) => W3(x, y, 1.55)), { r: .065, c: CA, j: .08 });
    const pk = s.pka >= 2; o.p('pkaR', { c: pk ? '#0E7490' : PK, a: pk ? .55 : .06 }); o.p('c1', { at: pk ? W3(250, 288, 1.42) : W3(252, 304, 1.42), c: PK, a: pk ? .85 : .1 }); o.p('c2', { at: pk ? W3(296, 296, 1.42) : W3(276, 304, 1.42), c: PK, a: pk ? .85 : .1 }); if (pk) { o.t('C', 'c1', { k: 'in', c: PK, on: 1 }); o.t('C', 'c2', { k: 'in', c: PK, on: 1 }); o.d('camR', [[-.17, .1], [-.05, .13], [.05, .13], [.17, .1]].map(([x, y]) => add(W3(264, 312), [x, y, .15])), { r: .045, c: CA, j: .004 }); o.t('R₂·cAMP', 'pkaR', { c: '#0E7490', dx: 50, dy: 14, ph: 4 }); } else o.t('R₂C₂', W3(264, 312), { c: '#64748B', dx: 40, dy: 12 }); o.t('PKA', pk ? 'c2' : W3(276, 304), { c: pk ? PK : '#64748B', dx: 44, dy: -10, ph: 4, m: 1 });
    if (s.akap >= 2) { o.p('akap', { c: '#0F766E', a: .85 }); o.t('AKAP', W3(244, 332, 1.3), { c: '#0F766E', dx: -30, dy: 24 }); } else o.off('akap');
    const pa = s.phos > 0; o.p('phos', { c: GL, a: pa ? lvl([0, .55, .75, .9], s.phos) : .05 }); if (pa) o.phos('pP', [W3(214, 236, 1.6)]); o.t(pa ? 'фосфорилаза a' : 'фосфорилаза b', W3(203, 239), { c: pa ? '#92400E' : '#64748B', dy: -24, ph: 5, m: 1 }); const kp = s.phk >= 2, kw = pk && s.phk === 1; if (cond === 'gsd') o.off('phk'); else o.p('phk', { c: '#0F766E', a: kp ? .85 : kw ? .4 : .06 }); if (cond !== 'gsd') o.t('киназа фосфорилазы', 'phk', { c: s.phk > 0 ? '#0F766E' : '#64748B', dx: 66, dy: -20, ph: 5 }); if (kp) o.phos('pK', [W3(257, 247, 1.58)]); if (pk && s.phk >= 1) { o.a('cat', 'c1', 'phk', { op: kp ? 1 : .4 }); if (pa) o.a('cat', 'phk', 'phos', { op: kp ? 1 : .4 }); }
    o.d('glc', Array.from({ length: lvl([0, 1, 2, 3], s.phos) }, (_, i) => W3(192 + i * 9, 270 + (i % 2) * 5, 1.4)), { r: .055, c: GC, j: .05 });
    const cr = s.pcreb > 0, cs = s.pcreb >= 2; o.p('creb', { c: '#7C3AED', a: cs ? .9 : cr ? .5 : .25 }); o.p('cre', { c: '#1F2937', a: .15 }); o.t('CREB', 'creb', { c: cr ? '#7C3AED' : g, dy: -26, ph: 5 }); if (cr) o.phos('pC', [W3(470, 305, NZ + .25)].concat(cs ? [W3(446, 305, NZ + .25)] : [])); if (pk && cr) { o.p('cN', { c: PK, a: cs ? .85 : .35 }); o.t('C', 'cN', { k: 'in', c: PK, on: cs }); o.a('mv', 'c2', 'cN', { b: [0, .5], op: cs ? 1 : .4 }); o.a('cat', 'cN', 'creb', { op: cs ? 1 : .4 }); } else o.p('cN', { at: W3(390, 290, .6), h: 1 }); /* без AKAP фосфорилирована часть CREB */
    if (s.gluc > 0) { const n = lvl([0, 1, 2, 3], s.gluc); o.d('glcX', Array.from({ length: n * 3 }, () => W3(180, 440, 1.2)), { r: .075, c: GC, f: [thruPm(W3(196, 418, 1.2), pmAt(GLU_, -1), W3(222, 532, 1))], sp: .16 }); { const m = pmAt(GLU_, -1); o.a('inf', W3(196, 420, 1.2), W3(222, 530, 1), { c: GC, th: 1, v: m }); } o.p('glt', { c: '#7C6BC4', a: 0 }); o.t('глюкоза', W3(220, 522, 1), { c: GC, dx: 42, m: 1 }); }
  }
};

LAY.S06 = {
  build(l) {
    l.body('ir', W3(300, 92, 1.44), insr, { ph: 1, tip: 'рецептор инсулина', r: .4 });
    l.body('irs', W3(334, 136), (g, id) => Pr.blob(g, id, .22, { n: 4, s: [1.3, .8, 1] }), { ph: 6, tip: 'IRS1', r: .27 });
    l.body('akt', W3(388, 166), (g, id) => Pr.kin(g, id, .26), { ph: 1, tip: 'AKT', r: .31 });
    l.body('lys', W3(250, 304, .95), (g, id) => { g.shell({ r: [.68, .68, .68], dir: norm([.05, .1, 1]), th: .98, t: .085, co: '#F0B95A', ci: '#FBE7B8', id, lip: 120, seg: [64, 36], noise: .02 }); for (let i = 0; i < 26; i++) { const d = fib(26, i); if (d[2] < .35) g.ball(mul(d, .42), .06, i % 2 ? '#C9732E' : '#E09A55', P0(id, 120), { lv: 1, amp: .2, fr: 2, seed: i }); } }, { ph: 3, tip: 'лизосома', r: .7 });
    l.body('rheb', W3(273, 279, 1.5), (g, id) => Pr.blob(g, id, .14, { n: 2 }), { ph: 2, tip: 'RHEB', r: .17 });
    l.body('tsc', W3(224, 281, 1.5), (g, id) => Pr.blob(g, id, .2, { n: 4, s: [1.4, .8, 1] }), { ph: 2, tip: 'TSC2', r: .24 });
    l.body('rag', W3(221, 322, 1.5), (g, id) => { for (const s of [-1, 1]) g.ball([s * .08, 0, 0], .11, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: s }); }, { ph: 3, tip: 'Rag', r: .18 });
    l.body('mt', W3(376, 306), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .2, .02, 0], .22, s > 0 ? BASE : mixc(BASE, '#FFFFFF', .2), P0(id, 100), { lv: 3, amp: .14, fr: 2.3, seed: s }); g.ball([s * .34, -.13, .04], .13, BASE, P0(id, 110), { lv: 2, amp: .14, fr: 2.3, seed: s * 3 }); } g.ball([0, .14, -.04], .14, BASE, P0(id, 110), { lv: 2, amp: .14, fr: 2 }); }, { ph: 3, tip: 'mTORC1', r: .4 });
    l.body('ampk', W3(140, 344), (g, id) => Pr.blob(g, id, .26, { n: 3 }), { ph: 6, tip: 'AMPK', r: .32 });
    l.body('s6k', W3(372, 238), (g, id) => Pr.kin(g, id, .24), { ph: 4, tip: 'S6K', r: .29 });
    l.body('bp', W3(352, 268, 1.35), (g, id) => Pr.blob(g, id, .1, { n: 2 }), { ph: 4, tip: '4E-BP1', r: .13 }); l.body('e4', W3(361, 270, 1.35), (g, id) => Pr.blob(g, id, .13, { n: 2 }), { ph: 4, tip: 'eIF4E: фактор инициации трансляции', r: .15 });
  },
  hide: [B.mitL],
  view: ph => [[90, 40, 460, 410], [180, 22, 460, 260], [150, 110, 440, 370], [100, 200, 440, 400], [150, 190, 450, 400], [180, 220, 450, 420], [180, 60, 460, 360], [90, 40, 460, 410]][ph],
  draw(s, cond, o) {
    const on = s.ins > 0, g = '#94A3B8', BL = '#1D4ED8', IN = '#B45309', MT = '#0E7490', AM = '#9333EA', RH = '#CA8A04', S6 = '#0F766E', rc = on ? BL : g, FX = '#7C3AED';
    if (on) { o.d('ins', [[120, 30], [256, 34], [420, 26], [600, 32], [752, 28]].map(([x, y]) => W3(x, y, .9)), { r: .11, c: IN, j: .1 }); o.d('insb', [W3(300, 66, 1.55)], { r: .11, c: IN }); o.t('инсулин', W3(256, 34, .9), { c: IN, dx: -44, m: 1 }); o.phos('pR', [W3(286, 116, 1.6), W3(314, 116, 1.6)]); }
    o.p('ir', { c: rc, a: on ? .85 : .25 }); o.t('рецептор', W3(294, 92, 1.5), { c: rc, dx: -58, ph: 1 });
    const irs = s.irs >= 2; o.p('irs', { c: irs ? '#3B82F6' : '#D97706', a: irs ? .6 : .7 }); o.t('IRS1', 'irs', { k: 'in', c: irs ? BL : IN, on: 1, ph: 6 }); if (s.irs <= 1) o.phos('pI', [W3(350, 126, 1.55)]);
    const ak = s.akt >= 2; o.p('akt', { c: BL, a: ak ? .85 : .06 }); o.t('AKT', 'akt', { k: 'in', c: BL, on: ak, ph: 1 }); if (ak) o.phos('pA', [W3(404, 157, 1.5)]); o.t('p-AKT: ' + ['нет', 'низк.', 'сред.', 'выс.'][s.akt], 'akt', { c: ak ? BL : '#64748B', dx: 62, m: 1 }); if (irs && on) o.a('inf', 'irs', 'akt');
    if (s.irs <= 1) { o.a('inh', 's6k', 'irs', { b: [-.2, .1], c: S6 }); o.t('S6K ⊣ IRS1', W3(346, 188), { c: S6, dx: -44 }); }
    o.p('lys', { a: 0 }); o.t('лизосома', W3(250, 316, 1.4), { c: '#D97706', ph: 3, k: 'pl' }); o.t('pH ≈ 4,5–5', W3(250, 338, 1.2), { c: '#D97706', dy: 26 });
    const ro = s.rheb >= 2; o.p('rheb', { c: RH, a: ro ? .9 : .12 }); o.t('RHEB', 'rheb', { c: ro ? RH : '#64748B', dx: 40, dy: 2 }); o.t(ro ? 'GTP' : 'GDP', W3(273, 279, 1.6), { c: RH, k: 'sm', dy: -20, dx: 12 });
    if (cond === 'tsc') o.off('tsc'); else if (s.akt <= 1) { o.p('tsc', { c: '#64748B', a: .6 }); o.t('TSC2', 'tsc', { c: '#334155', dx: -38 }); o.t('GAP активен', W3(224, 274, 1.5), { c: '#334155', dy: -26 }); o.a('inh', 'tsc', 'rheb', { b: [0, .25], c: '#64748B' }); } else { const q = W3(201, 231, 1.3); o.p('tsc', { at: q, c: g, a: .3 }); o.phos('pT', [add(q, [.24, .14, .12])]); o.t('TSC2', q, { c: '#64748B', dx: -36 }); o.t('ушёл', q, { c: '#64748B', dy: -24 }); o.a('cat', 'akt', 'tsc'); }
    const rec = s.loc >= 3; o.p('rag', { c: MT, a: rec ? .8 : .15 }); o.t('Rag', 'rag', { c: MT, dy: 24, dx: -14 }); o.d('aa', Array.from({ length: rec ? 8 : 3 }, () => W3(150, 330)), { r: .055, c: MT, f: [W3(146, 318, 1.4), W3(210, 322, 1.45)], sp: rec ? .22 : .05 }); o.t('аминокислоты', W3(152, 318, 1.4), { c: rec ? MT : '#64748B', dy: -20 }); o.a('inf', W3(150, 324, 1.4), 'rag', { c: MT, op: rec ? 1 : .35 });
    const mo = s.mtor >= 2, mp = rec ? W3(247, 270, 1.62) : W3(376, 306); o.p('mt', { at: mp, c: MT, a: mo ? .88 : .1 }); o.t('mTORC1', 'mt', { k: 'in', c: MT, on: mo, ph: 3, m: 1 }); if (!rec) o.t('не на лизосоме', mp, { c: MT, dy: 28 });
    const am = s.ampk >= 3; o.p('ampk', { c: AM, a: am ? .8 : .08 }); o.t('AMPK', 'ampk', { k: 'in', c: AM, on: am, ph: 6 }); o.t(am ? 'дефицит энергии' : 'покой', 'ampk', { c: am ? AM : '#64748B', dy: 30 }); if (am) o.a('inh', 'ampk', W3(218, 300, 1.5), { b: [0, .4], c: AM });
    const so = s.s6k >= 2; if (mo) o.a('inf', 'mt', 's6k', { c: MT }); o.p('s6k', { c: S6, a: so ? .82 : .06 }); o.t('S6K', 's6k', { k: 'in', c: S6, on: so, ph: 4 }); if (so) o.phos('pS', [W3(388, 228, 1.5)]); o.t('→ синтез белка', 's6k', { c: so ? S6 : '#64748B', dx: 72, m: 1 }); const bq = W3(so ? 340 : 352, so ? 276 : 266, 1.35), e4 = W3(so ? 372 : 361, so ? 266 : 270, 1.35); o.p('bp', { at: bq, c: so ? g : '#B91C1C', a: so ? .3 : .75 }); if (so) o.phos('pB', [add(bq, [-.12, .1, .1])]); o.p('e4', { at: e4, c: S6, a: so ? .85 : .2 }); o.t(so ? '4E-BP1 отпустил eIF4E' : '4E-BP1 держит eIF4E', so ? 'e4' : 'bp', { c: so ? S6 : '#B91C1C', dx: so ? 60 : -10, dy: 26, ph: 4 });
    const sr = s.srebp >= 2; if (mo) o.a('inf', 'mt', W3(316, 356, 1.3), { c: MT, b: [.95, .42] }); o.r('sr', wav(296, 368, 1.35, 42), { on: 1, op: sr ? 1 : .35, w: sr ? .036 : .024, c: sr ? RNA_ : g, cap: 1 }); o.t('мРНК SREBP-1c → липогенез', W3(320, 372, 1.35), { c: sr ? RNA_ : g, dy: 24, ph: 5, m: 1 });
    o.a('mv', W3(402, 176, 1.3), W3(430, 250, .9), { b: [.45, 0], op: .8 }); o.t('ветвь FOXO1 → глюконеогенез (механизм 8)', W3(424, 224, 1), { c: FX, dx: 40, w: 230 }); o.t('мРНК PEPCK ' + (s.pepck <= 1 ? 'подавлена' : 'не подавлена'), W3(436, 268, NZ), { c: FX, dy: 34, dx: 30 });
  }
};
/* Слои S03, S05, S09, S10: депо Ca²⁺, доставка груза, контакт органелл, стресс-гранулы */
const CA_ = '#EA580C', S09F = [.52, -.05, -.62];
LAY.S03 = {
  build(l) {
    l.body('gr', W3(382, 90, 1.44), (g, id) => Pr.gpcr(g, id), { ph: 1, tip: 'рецептор вазопрессина / α1', r: .38 });
    l.body('gq', W3(374, 114, 1.4), (g, id) => Pr.blob(g, id, .15, { n: 3 }), { ph: 1, tip: 'Gq', r: .19 });
    l.body('plc', W3(396, 116, 1.4), (g, id) => Pr.blob(g, id, .21, { n: 4 }), { ph: 2, tip: 'PLCβ', r: .25 });
    /* цистерна ЭПР у плазматической мембраны */
    l.body('er', W3(246, 160, 1.1), (g, id) => { const f = (u, v, w) => [mix(-1.55, 1.55, u), w * (.17 + .05 * Math.pow(Math.abs(2 * u - 1), 6)) + .03 * Math.sin(u * 9) * v, mix(-1.7, .3, v) + .03 * Math.sin(u * 12)]; g.sheet(70, 30, f, { co: '#8FC0E2', id, th: .34, lip: 110 }); }, { ph: 4, tip: 'ЭПР у плазматической мембраны', r: .3 });
    for (let i = 0; i < 3; i++) { const st = (g, id, h) => { for (const s of [-1, 1]) { g.tube([[s * .035, -.18, 0], [s * .04, 0, 0], [s * .05, h * .5, .02], [s * .03, h, 0]], .034, { c: BASE, m: [id, T_ROPE, 110, 0], seg: 8, sub: 6 }); g.ball([s * .05, -.24, 0], .062, mixc(BASE, '#FFFFFF', .2), P0(id, 130), { lv: 2, amp: .12, fr: 2 }); } };
      l.body('st' + i, W3([190, 236, 286][i], 152, 1.43), (g, id) => { st(g, id, .34); g.ball([0, .38, 0], .085, BASE, P0(id, 120), { lv: 2, amp: .15, fr: 2 }); }, { ph: 4, tip: 'STIM1: SOAR/CAD закрыт', r: .25 });
      l.body('sc' + i, W3([220, 236, 252][i], 152, 1.43), (g, id) => { const q = [.2, 0, -.2][i]; for (const s of [-1, 1]) { g.tube([[s * .035, -.18, 0], [s * .04, 0, 0], [s * .05 + q * .3, .42, .02], [s * .045 + q, .86, .02]], .034, { c: BASE, m: [id, T_ROPE, 110, 0], seg: 8, sub: 6 }); g.ball([s * .05, -.24, 0], .062, mixc(BASE, '#FFFFFF', .2), P0(id, 130), { lv: 2, amp: .12, fr: 2 }); g.ball([s * .06 + q, .92, .02], .065, BASE, P0(id, 120), { lv: 2, amp: .15, fr: 2, seed: s }); } }, { ph: 4, tip: 'STIM1: SOAR/CAD свободен и связан с Orai1', r: .4 }); }
    l.body('orai', W3(236, 91, 1.42), (g, id) => { Pr.pore(g, id, 6, .15, .055, .46); }, { ph: 5, tip: 'Orai1', r: .3 });
    l.body('ip3r', W3(592, 182, .95), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, .75)), () => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; g.tube([[Math.cos(a) * .07, -.15, Math.sin(a) * .07], [Math.cos(a) * .08, .12, Math.sin(a) * .08]], .045, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 8, sub: 4 }); g.ball([Math.cos(a) * .13, .22, Math.sin(a) * .13], .12, i % 2 ? BASE : mixc(BASE, '#FFFFFF', .2), P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i }); } }), { ph: 3, tip: 'IP₃-рецептор', r: .25 });
    l.body('can', W3(322, 300), (g, id) => { Pr.blob(g, id, .24, { n: 4, s: 1 }); g.ball([.26, .05, .02], .12, mixc(BASE, '#FFFFFF', .2), P0(id, 120), { lv: 2, amp: .14, fr: 2 }); }, { ph: 6, tip: 'кальциневрин', r: .32 });
    for (let i = 0; i < 5; i++) l.body('nf' + i, W3(380, 350), (g, id) => Pr.blob(g, id, .17, { n: 3 }), { ph: 6, tip: 'NFAT', r: .21 });
  },
  hide: [B.mitT],
  view: ph => [[150, 40, 640, 420], [200, 20, 500, 200], [330, 60, 660, 250], [480, 100, 690, 270], [150, 60, 340, 200], [150, 40, 360, 210], [270, 190, 610, 420], [150, 40, 640, 420]][ph],
  draw(s, cond, o) {
    const on = s.ag > 0, g = '#94A3B8', BL = '#1D4ED8', IN = '#B45309', IP = '#C026D3', ST = '#0F766E', NF = '#7C3AED', CN = '#9333EA', cl = s.stim >= 2, op = s.orai >= 2, has = s.erca >= 2, rc = on ? BL : g;
    if (on) { o.d('ag', [[40, 30], [120, 24], [250, 30], [330, 24], [440, 34]].map(([x, y]) => W3(x, y, .9)), { r: .1, c: IN, j: .1 }); o.d('agb', [W3(382, 68, 1.56)], { r: .095, c: IN }); o.t('вазопрессин (V1a) / α1', W3(330, 24, .9), { c: IN, dx: -30, dy: 24, m: 1 }); o.p('gq', { c: '#6366F1', a: .7 }); o.t('Gq', 'gq', { k: 'sm', dx: 28 }); } else o.p('gq', { h: 1 });
    o.p('gr', { c: rc, a: on ? .85 : .25 }); o.t('рецептор (V1a / α1)', W3(390, 92, 1.5), { c: rc, dx: 80, ph: 1, m: 1 });
    if (s.plc > 0) { o.p('plc', { c: '#8B5CF6', a: .7 }); o.t('PLCβ', 'plc', { c: NF, dx: 10, dy: 34, ph: 2 }); o.d('dag', [412, 420, 428, 436, 444].slice(0, 1 + s.ip3).map((x, i) => W3(x, 99.5, 1.44 - .1 * (i % 2))), { r: .07, c: '#9F1239', j: .012 }); o.t('DAG', W3(436, 99.5, 1.44), { c: '#9F1239', dx: 34, dy: -14, ph: 2 }); if (s.ip3 >= 2) { const n = s.ip3 * 4; o.d('ip3', Array.from({ length: n }, () => W3(404, 122)), { r: .062, c: IP, f: [W3(404, 122, 1.36), W3(590, 170, 1.15)], bend: [0, -.35], sp: .2 }); o.t('IP₃', W3(476, 164, 1.24), { c: IP, dy: 20, m: 1 }); } } else o.p('plc', { h: 1 });
    const io = s.ip3 >= 2 && s.erca < 3; o.p('ip3r', { c: io ? IP : g, a: io ? .8 : .2 }); o.t('IP₃R', 'ip3r', { dx: 6, dy: -28, ph: 3 });
    const lum = [[604, 196], [611, 206], [616, 218], [621, 232], [625, 246], [600, 190], [627, 260], [628, 274]]; o.d('sto', lum.slice(0, lvl([0, 2, 5, 8], s.erca)).map(([x, y]) => W3(x, y, .72)), { r: .065, c: CA_, j: .03 }); o.t('депо ЭПР', W3(624, 210, .8), { dx: 44, ph: 3, m: 1 });
    if (io && s.cyca > 0) o.d('rel', Array.from({ length: 6 }, () => W3(596, 186)), { r: .06, c: CA_, f: [W3(602, 194, .9), W3(560, 148, 1.3)], sp: .35 });
    o.p('orai', { c: op ? BL : g, a: op ? .85 : .25 }); o.t('Orai1', W3(236, 80, 1.45), { c: op ? BL : '#64748B', dy: -30, ph: 5, m: 1 }); if (op && s.entry > 0) { o.d('ent', Array.from({ length: s.entry * 3 }, () => W3(236, 70)), { r: .062, c: CA_, f: [[W3(236, 62, 1.42), W3(236, 104, 1.42), W3(250, 116, 1.72), W3(264, 138, 1.5)]], sp: .4 }); o.a('ca', W3(236, 60, 1.6), W3(266, 136, 1.6), { c: CA_, v: { p: W3(236, 91, 1.6), n: [0, -1, 0] } }); }
    for (let i = 0; i < 3; i++) { o.p('st' + i, { c: ST, a: .85, h: cl ? 1 : 0, at: W3(cl ? [220, 236, 252][i] : [190, 236, 286][i], 152, 1.43) }); o.p('sc' + i, { c: ST, a: .9, h: cl ? 0 : 1, at: W3(cl ? [220, 236, 252][i] : [190, 236, 286][i], 152, 1.43) }); }
    o.d('stca', has ? (cl ? [220, 236, 252] : [190, 236, 286]).map(x => W3(x, 165, 1.51)) : [], { r: .042, c: CA_, j: .006 }); const el = [[182, 160], [204, 158], [214, 162], [258, 161], [270, 158], [302, 160], [310, 162]]; o.d('erl', el.slice(0, lvl([0, 2, 5, 7], s.erca)).map(([x, y]) => W3(x, y, 1.42)), { r: .045, c: CA_, j: .02 });
    if (cl) { o.t('STIM1 (кластер)', W3(222, 116, 1.4), { c: ST, dx: -78, dy: -8, ph: 4, m: 1 }); o.t('SOAR/CAD свободен', W3(222, 122, 1.4), { c: ST, dx: -84, dy: 14 }); o.t('зазор 10–25 нм', W3(262, 120, 1.4), { dx: 66 }); } else o.t('STIM1 (димеры, SOAR/CAD закрыт)', W3(236, 160, 1.4), { c: ST, dy: 30, ph: 4, m: 1 }); o.t('ЭПР', W3(318, 160, 1.4), { k: 'sm', dx: 26 });
    const cy = [[300, 190], [336, 172], [290, 226], [344, 206], [318, 246], [360, 240], [300, 262], [378, 200], [270, 206], [330, 270], [388, 262], [260, 240], [356, 186], [308, 214]]; o.d('cy', cy.slice(0, lvl([0, 4, 8, 14], s.cyca)).map(([x, y], i) => W3(x, y, 1 + .4 * Math.sin(i * 2))), { r: .055, c: CA_, j: .13 }); if (s.cyca >= 1) o.t('Ca²⁺', W3(344, 206, .89), { c: CA_, dy: -20, m: 1 });
    const cn = s.can >= 2; o.p('can', { c: CN, a: cn ? .75 : .06 }); o.t('кальциневрин', 'can', { c: cn ? CN : '#64748B', dy: 30, dx: -20, ph: 6 }); if (cn) { o.d('cam', [[308, 290], [318, 286], [330, 287], [338, 293]].map(([x, y]) => W3(x, y, 1.56)), { r: .045, c: CA_, j: .02 }); o.t('Ca²⁺–кальмодулин', 'can', { c: CN, dy: -30, dx: -20 }); o.a('inf', 'can', W3(372, 336), { c: CN }); }
    const N = [[482, 252], [462, 300], [534, 300], [500, 336], [536, 262]], C_ = [[380, 350], [352, 328], [372, 392], [408, 404], [342, 372]], nn = s.nnfat >= 3 ? 5 : s.nnfat >= 2 ? 3 : 0, pp = []; for (let i = 0; i < 5; i++) { const inN = i < nn, at = inN ? W3(...N[i], NZ + .1) : W3(...C_[i], 1.3); o.p('nf' + i, { at, c: NF, a: .85 }); if (!inN && s.pnfat >= 2) pp.push(add(at, [.17, .15, .1])); } o.phos('pN', pp, .065);
    if (nn) o.a('mv', ...(cn ? [W3(398, 352, 1.3), W3(456, 318, .9)] : [W3(456, 316, .9), W3(396, 346, 1.3)]), { b: [0, .15] }); o.t('NFAT', nn >= 5 ? 'nf3' : nn ? 'nf3' : 'nf2', { c: NF, dy: 26, dx: nn >= 5 ? 0 : 36, ph: 6, m: 1 });
  }
};

/* груз сидит на пузырьке: точки вокруг центра */
const apx = a => { const q = (a + 19) * Math.PI / 180; return W3(82.7 + 20.5 * Math.cos(q), 186 + 23.5 * Math.sin(q), 1.6); };
/* белок-груз встроен в мембрану: точки по краю среза пузырька или эндосомы; r — середина мембраны, th и dir — как у самой полости */
const load = (c, n, r, th, dir) => { const d = norm(dir), u = norm(cross([0, 1, 0], d)), w = cross(d, u); return Array.from({ length: n }, (_, i) => { const a = .7 + i / n * TAU; return add(c, add(mul(d, r * Math.cos(th)), add(mul(u, r * Math.sin(th) * Math.cos(a)), mul(w, r * Math.sin(th) * Math.sin(a))))); }); };
LAY.S05 = {
  build(l) {
    const tr = [[[112, 190], [300, 102]], [[114, 196], [320, 146]], [[112, 202], [262, 112]]]; tr.forEach(([a, b], i) => { const A = W3(...a, 1.0 + .1 * i), Z = W3(...b, 1.05 + .1 * i), at = lerp3(A, Z, .5); l.body('mt' + i, at, (g, id) => g.tube([sub(A, at), add(sub(lerp3(A, Z, .5), at), [0, .06, 0]), sub(Z, at)], .05, { c: '#7B95AB', m: [id, T_MT, 0, 0], seg: 14, sub: 14 }), { ph: 2, tip: 'микротрубочка', r: .1 });
      l.body('mx' + i, at, (g, id) => [[0, .2], [.42, .55], [.8, 1]].forEach(([u, v]) => g.tube([sub(lerp3(A, Z, u), at), sub(lerp3(A, Z, v), at)], .045, { c: '#C3CEDA', m: [id, T_MT, 0, 0], seg: 12, sub: 6 })), { ph: 2, tip: 'микротрубочка разобрана', r: .1 }); });
    l.body('ves', W3(242, 147), (g, id) => { const r = .2; g.shell({ r: [r, r, r], dir: norm([.1, .2, 1]), th: .85, t: .045, co: '#F1CF7E', ci: '#FBEFC8', id, lip: 140, seg: [40, 24] }); }, { ph: 2, tip: 'пузырёк с грузом', r: .22 });
    l.body('ee', W3(344, 152), (g, id) => { g.shell({ r: [.35, .33, .34], dir: norm([.05, .1, 1]), th: .95, t: .06, co: '#B9D98A', ci: '#EEF8D6', id, lip: 120, seg: [50, 28], noise: .03 }); g.tube([[.3, .08, 0], [.46, .14, -.05], [.6, .1, -.1]], .06, { c: '#B9D98A', m: [id, T_L, 130, 0], seg: 10, sub: 6 }); }, { ph: 3, tip: 'ранняя эндосома', r: .36 });
    l.body('sac', W3(130, 150), (g, id) => { g.shell({ r: [.31, .3, .3], dir: norm([.05, .1, 1]), th: .95, t: .055, co: '#EDB565', ci: '#FBEBC4', id, lip: 120, seg: [46, 26], noise: .03 }); for (const s of [-1, 1]) g.tube([[s * .22, -.18, -.05], [s * .34, -.32, -.1], [s * .3, -.48, -.12]], .055, { c: '#EDB565', m: [id, T_L, 130, 0], seg: 10, sub: 6 }); }, { ph: 4, tip: 'субапикальный Rab11-компартмент', r: .33 });
  },
  hide: [B.mitT],
  view: ph => [[56, 40, 420, 270], [56, 60, 420, 270], [120, 50, 420, 240], [100, 60, 420, 220], [64, 100, 300, 240], [62, 120, 230, 240], [62, 120, 230, 240]][ph],
  draw(s, cond, o) {
    const CG = '#1D4ED8', LP = '#15803D', RB = '#B45309', g = '#94A3B8', mt = s.mt > 0, dn = v => lvl([0, 1, 2, 4], v);
    for (let i = 0; i < 3; i++) { o.p('mt' + i, { h: mt ? 0 : 1 }); o.p('mx' + i, { h: mt ? 1 : 0 }); } o.t(mt ? 'микротрубочки' : 'микротрубочки разобраны', W3(292, 153, 1.12), { c: mt ? '#64748B' : g, dy: 24, ph: 2 });
    const pi = s.pi45 > 0; o.d('pi45', [262, 270, 290, 298, 318, 326, 346].map((x, i) => W3(x, 101.5, 1.44 - .1 * (i % 2))), { r: .062, c: pi ? LP : '#CBD5E1', j: .01 }); o.t('PI(4,5)P₂', W3(346, 101.5, 1.44), { c: LP, dx: 44, dy: -4, ph: 0, m: 1 });
    o.d('gol', [[3, 2.6], [4, 3.6], [2, 2.1], [3, 4.4]].slice(0, dn(s.golgi)).map(([i, a]) => golRim(i, a)), { r: .07, c: CG, j: .006 }); o.t(s.golgi > 0 ? 'груз в Гольджи' : 'Гольджи', W3(178, 214, .8), { c: CG, dy: 40, dx: 20, ph: 1, m: 1 });
    if (s.vbaso > 0 && mt) { o.p('ves', { at: W3(242, 147, 1.4) }); o.d('vc', load(W3(242, 147, 1.4), Math.min(dn(s.vbaso), 2) * 2, .178, .85, [.1, .2, 1]), { r: .055, c: CG, j: .004 }); o.a('mv', W3(176, 184, 1.35), 'ves', { b: [.05, -.08] }); o.a('mv', 'ves', W3(298, 110, 1.45), { b: [.05, -.08] }); } else o.p('ves', { at: W3(158, 190, 1.1), h: 1 });
    o.d('bas', [278, 306, 334, 362].slice(0, dn(s.baso)).map(x => W3(x, 90, 1.5)), { r: .085, c: CG, j: .008 });
    const p3 = s.pi3p > 0; o.d('pi3', p3 ? [[329, 141], [344, 134], [360, 142]].map(([x, y]) => W3(x, y, 1.5)) : [], { r: .06, c: LP, j: .008 }); o.p('ee', { c: p3 ? '#A3C76D' : '#CBD5E1', a: p3 ? .15 : .7 }); o.d('eec', load(W3(344, 152), Math.min(dn(s.ee), 4), .31, .95, [.05, .1, 1]), { r: .062, c: CG, j: .004 }); o.t('ранняя эндосома · PI3P', W3(352, 156, 1.4), { c: p3 ? LP : g, dy: 32, dx: 40, ph: 3, m: 1 });
    const rb = s.rab11 > 0; o.d('rab', rb ? [[117, 139], [130, 133], [142, 140]].map(([x, y]) => W3(x, y, 1.5)) : [], { r: .06, c: RB, j: .008 }); o.p('sac', { c: '#CBD5E1', a: rb ? 0 : .7 }); o.d('sacc', load(W3(130, 150), Math.min(dn(s.sac), 4), .275, .95, [.05, .1, 1]), { r: .058, c: CG, j: .004 }); o.t('Rab11-компартмент', W3(130, 142, 1.4), { c: rb ? RB : g, dy: -32, dx: 24, ph: 4, m: 1 });
    if (s.sac > 0 || s.apic > 0) o.a('mv', W3(122, 165, 1.45), W3(106, 180, 1.55), { b: [.1, 0] });
    o.d('api', [-20, 20, -58, 58].slice(0, dn(s.apic)).map(apx), { r: .088, c: CG, j: 0 }); o.d('dom', [0, -39, 39, -76].slice(0, lvl([0, 1, 3, 4], s.domain)).map(apx), { r: .066, c: '#0F766E', j: 0 }); if (s.apic >= 2) o.t('новый белок в мембране канальца', apx(20), { c: CG, dx: 96, dy: 40, ph: 5, m: 1 });
  }
};

/* ---------- контакт ЭПР–митохондрия, увеличенный блок ---------- */
const KC = W3(655, 214, 1.15), KS = .62;
LAY.S09 = {
  build(l) {
    l.body('gr', W3(452, 92, 1.44), (g, id) => Pr.gpcr(g, id), { ph: 1, tip: 'рецептор вазопрессина', r: .38 });
    l.body('gq', W3(443, 114, 1.4), (g, id) => Pr.blob(g, id, .15, { n: 3 }), { ph: 1, tip: 'Gq', r: .19 }); l.body('plc', W3(466, 116, 1.4), (g, id) => Pr.blob(g, id, .2, { n: 4 }), { ph: 1, tip: 'фосфолипаза C', r: .24 });
    const Y = v => mix(-1.3, 1.3, v), wv = (y, z) => .04 * Math.sin(y * 2.1) + .03 * Math.cos(z * 2.4), pl = (x0, b) => (u, v, w) => { const y = Y(u), z = mix(-1.4, .5, v) + .04 * Math.sin(u * 7); return [x0 + w * .065 + b * y * y * .16 + wv(y, z) * .6, y, z]; }, lay = (g, id, x0, b, c) => g.sheet(44, 24, pl(x0, b), { co: c, id, th: .13, lip: 130, kind: 0 }), K = fn => (g, id) => g.at(mat([0, 0, 0], undefined, KS), () => fn(g, id));
    /* kE — обычный контакт; k1 — контакт только посередине: зазор прежний, площадь меньше */
    for (const [key, b, xr] of [['kE', -.45, -.5], ['k1', -3.3, -1.36]]) l.body(key, KC, K((g, id) => { lay(g, id, -1.7, .35, '#7FB2D9'); lay(g, id, -.42, b, '#7FB2D9'); for (const s of [-1, 1]) g.sheet(16, 24, (u, v, w) => { const x = mix(-1.62, xr, u); return [x, s * (1.36 + .05 * Math.sin(u * 5)) + w * .065, mix(-1.4, .5, v)]; }, { co: '#7FB2D9', id, th: .13, lip: 130, kind: 0 }); /* задняя стенка: просвет цистерны замкнут */ g.sheet(20, 24, (u, v, w) => { const y = mix(-1.38, 1.38, v), x = mix(-1.7 + .056 * y * y, -.42 + .16 * b * y * y, u); return [x, y, -1.02 - w * .065]; }, { co: '#7FB2D9', id, th: .13, lip: 130, kind: 0 }); }), { ph: 2, tip: 'ЭПР (депо Ca²⁺)', r: .5 });
    l.body('kM', KC, K((g, id) => { lay(g, id, .38, .45, PAL.mito); /* внутренняя мембрана и её складки-кристы — один лист; вход в складку — узкая шейка, просвет открыт в межмембранное пространство */
      const h = .055, a = .115, nw = .085, CL = [[.95, 1.2], [.3, 1.4], [-.42, 1.35], [-1.02, 1.15]].map(([y, L]) => ({ y, L, x: .78 + .072 * y * y })), yc = (c, x) => c.y + .05 * Math.sin(x * 4 + c.y), f = p => { const [x, y, z] = p; let d = x - (.78 + .072 * y * y + .6 * wv(y, z)); for (const c of CL) { const dy = Math.abs(y - yc(c, x)); if (dy > .4) continue; const b = Math.hypot(dy, Math.max(x - (c.x + c.L - a), 0, c.x + .3 - x)) - a, k = Math.max(Math.hypot(Math.max(dy - .015, 0), Math.max(Math.abs(z - .4) - .1, 0)) - nw, x - c.x - .3); d = smin(d, smin(b, k, .05), .06); } return d; }, lo = [.5, -1.3, -1.35], hi = [2.5, 1.3, .45], N = [48, 62, 26];
      Org.net(g, f, lo, hi, N, h, { c: '#F8E2D7', m: [id, T_L, 130, 0], sg: 1 }); Org.net(g, f, lo, hi, N, -h, { c: PAL.mitoI, m: [id, T_L, 130, 0], sg: -1 }); Org.contour(f, lo, hi, 100, 120, .45).forEach(l => Org.ribbon(g, l.P, l.N, 2 * h, { c: PAL.cri, id, closed: len(sub(l.P[0], l.P[l.P.length - 1])) < .1 }));
      CL.forEach(c => { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = .36 - i * .18, x = c.x + c.L - a, n = norm([.75, s, 0]); Parts.atpsyn(g, add([x, yc(c, x), z], mul(n, a + h)), n, id, .8); } }); }), { ph: 5, tip: 'митохондрия', r: .6 });
    const S_ = [[.52, .3], [-.05, .38], [-.62, .28]];
    for (const [key, b] of [['ip3r', .072], ['ip31', .528]]) l.body(key, KC, K((g, id) => S_.forEach(([y, z]) => g.at(mat([-.42 - b * y * y, y, z], frameZ([1, 0, 0])), () => { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; g.ball([Math.cos(a) * .11, Math.sin(a) * .11, .13], .115, k % 2 ? BASE : mixc(BASE, '#FFFFFF', .2), P0(id, 130), { lv: 2, amp: .14, fr: 2, seed: k }); g.tube([[Math.cos(a) * .075, Math.sin(a) * .075, -.12], [Math.cos(a) * .075, Math.sin(a) * .075, .08]], .05, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 7, sub: 3 }); } }))), { ph: 2, tip: 'IP₃-рецептор (IP₃R)', r: .3 });
    l.body('vdac', KC, K((g, id) => S_.forEach(([y, z]) => g.at(mat([.38 + .072 * y * y, y, z], frameZ([1, 0, 0])), () => { for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; g.tube([[Math.cos(a) * .12, Math.sin(a) * .12, -.12], [Math.cos(a + .35) * .12, Math.sin(a + .35) * .12, .12]], .03, { c: '#2F6BD0', m: P0(id), seg: 6, sub: 2 }); } }))), { ph: 4, tip: 'VDAC', r: .3 });
    l.body('mcu', KC, K((g, id) => S_.forEach(([y, z]) => { const xi = .78 + .072 * y * y; g.at(mat([xi, y, z], frameZ([1, 0, 0])), () => { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; g.tube([[Math.cos(a) * .085, Math.sin(a) * .085, -.12], [Math.cos(a) * .06, Math.sin(a) * .06, .16]], .055, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 7, sub: 3 }); } }); })), { ph: 4, tip: 'MCU', r: .3 });
    for (const [key, d, dx, r] of [['miC', .042, .19, .085], ['miO', .15, .13, .072]]) l.body(key, KC, K((g, id) => S_.forEach(([y, z]) => { for (const s of [-1, 1]) g.ball([.78 + .072 * y * y - dx, y + s * d, z + .05], r, BASE, P0(id, 150), { lv: 2, amp: .15 }); })), { ph: 4, tip: key === 'miC' ? 'MICU1 закрывает канал' : 'MICU1 отошёл', r: .3 });
    for (let i = 0; i < 3; i++) { const [y, z] = [[.24, .36], [-.34, .36], [.82, .3]][i]; l.body('grp' + i, KC, K((g, id) => { const e = -.42 - .072 * y * y; [.18, .33, .48, .62].forEach((x, k) => g.ball([e + x, y + .05 * Math.sin(k * 2), z], .082, k % 2 ? '#8FA5BD' : '#A9BBCE', P0(id, 150), { lv: 2, amp: .2, s: [1.35, .9, .9] })); }), { ph: 3, tip: 'GRP75', r: .3 }); }
    const at = W3(346, 166, 1.15); l.body('net', at, (g, id) => [[-.72, .12, .1, .24], [.12, .2, -.2, .22], [.8, -.02, .35, .22], [-.14, -.32, .05, .23]].forEach(([x, y, a, s]) => Parts.mito(g, mat([x, y, 0], rotB(0, 0, a), s), id, { open: false })), { tip: 'митохондрии обычной длины: короткие и отдельные', r: .5 });
    l.body('frg', at, (g, id) => [[-.8, .2, .3], [-.25, -.06, -.4], [.32, .22, .2], [.85, -.06, -.3], [.1, -.4, .5]].forEach(([x, y, a]) => Parts.mito(g, mat([x, y, 0], rotB(0, 0, a), .125), id, { open: false })), { tip: 'митохондрии: мелкие фрагменты', r: .5 });
  },
  hide: [B.mitC, B.mitU],
  view: ph => [[290, 50, 760, 330], [370, 10, 560, 170], [570, 140, 742, 280], [592, 164, 736, 266], [592, 164, 736, 266], [592, 164, 736, 266], [290, 50, 760, 330]][ph],
  draw(s, cond, o, ph) {
    const on = s.vp > 0, g = '#94A3B8', BL = '#1D4ED8', IN = '#B45309', rc = on ? BL : g, kp = (x, y, z) => add(KC, mul([x, y, z], KS));
    if (on) { o.d('vp', [[446, 26], [482, 20], [516, 30], [418, 34]].map(([x, y]) => W3(x, y, 1)), { r: .1, c: IN, j: .1 }); o.d('vpb', [W3(452, 68, 1.56)], { r: .095, c: IN }); o.t('вазопрессин', W3(516, 30, 1), { c: IN, dx: 50, m: 1 }); o.p('plc', { c: '#3B82F6', a: .75 }); o.t('PLC', 'plc', { k: 'in', c: BL, on: 1 }); o.p('gq', { c: '#6366F1', a: .75 }); o.t('Gq', 'gq', { k: 'sm', c: '#4F46E5', dy: 24, dx: -14 }); } else o.off('plc', 'gq');
    o.p('gr', { c: rc, a: on ? .85 : .25 }); o.t('рецептор вазопрессина', W3(446, 94, 1.5), { c: rc, dx: -92, ph: 1, m: 1 });
    const ip = s.ip3 >= 2, xe = cond === 'xest', op = ip && !xe, few = s.contacts <= 1; /* IP₃ идёт по цитозолю в зазор: участок связывания рецептора обращён в цитозоль */
    if (on && ip) { const G = kp(0, 1.5, .6); o.d('ip3', Array.from({ length: 9 }, () => W3(470, 122)), { r: .06, c: '#1D4ED8', f: [W3(470, 122, 1.4), G], bend: [.1, .35], sp: .16 }); o.d('ip3b', Array.from({ length: 6 }, () => G), { r: .048, c: '#1D4ED8', f: S09F.map(y => [G, kp(-.2, y, .52)]), sp: .22 }); o.a('inf', 'plc', G, { b: [.15, .4], c: BL }); if (ph >= 2 && ph <= 5) o.t('IP₃', kp(0, 1.42, .62), { c: BL, dx: -40, dy: -14, m: 1 }); else o.t('IP₃', W3(548, 158, 1.4), { c: BL, dy: -18, m: 1 }); }
    o.p('kE', { h: few ? 1 : 0 }); o.p('k1', { h: few ? 0 : 1 }); for (const k of ['ip3r', 'ip31']) o.p(k, { c: op ? BL : g, a: op ? .82 : .3, h: (k === 'ip31') === few ? 0 : 1 }); if (xe) { o.d('xes', S09F.map(y => kp(-.2, y, .52)), { r: .062, c: '#334155', j: .006 }); if (ph >= 2 && ph <= 5) o.t('блокатор', kp(-.2, S09F[0], .5), { c: '#334155', dx: 50, dy: -30, m: 1 }); }
    const mu = s.dpsi > 0 && cond !== 'mcu', mo = s.mdca >= 1; o.p('mcu', { c: mu ? BL : g, a: mu ? (mo ? .82 : .4) : .3 }); o.p('miC', { c: '#B45309', a: .7, h: mo ? 1 : 0 }); o.p('miO', { c: '#B45309', a: .7, h: mo ? 0 : 1 }); if (cond === 'mcu') o.d('ru', S09F.map(y => kp(.62 + .072 * y * y, y, .46)), { r: .06, c: '#334155', j: .006 });
    const ct = lvl([0, 1, 2, 3], s.contacts); for (let i = 0; i < 3; i++) o.p('grp' + i, { h: i < ct ? 0 : 1 }); const mx = 0;
    const cl = (n, f) => Array.from({ length: n }, (_, i) => f(fib(n, i), i));
    o.d('sto', cl(lvl([0, 6, 14, 24], s.erca), a => few ? kp(-1.06 - .24 * a[1] * a[1] + a[0] * (.4 - .28 * a[1] * a[1]), a[1], -.1 + a[2] * .42) : kp(-1.07 + a[0] * .38, a[1] * 1.02, -.1 + a[2] * .42)), { r: .046, c: CA_, j: .04 });
    o.d('gap', cl(lvl([0, 4, 10, 20], s.mdca), a => kp(.0 + a[0] * .2, -.05 + a[1] * .74, .4 + a[2] * .2)), { r: .046, c: CA_, j: .035 }); if (s.mdca >= 1 && op) o.d('out', cl(12, () => KC), { r: .044, c: CA_, f: S09F.map(y => [kp(-.95, y, .36), kp(.15, y, .4)]), sp: .4 });
    const mm = s.mca >= 1 && s.dpsi > 0; if (mm) o.d('inn', cl(3 + s.mca * 3, () => KC), { r: .044, c: CA_, f: S09F.map(y => [kp(.2 + mx, y, .4), kp(1.3 + mx, y, .4)]), sp: .34 }); o.d('mat', cl(lvl([0, 4, 10, 20], s.mca), a => kp(1.5 + mx + a[0] * .5, a[1] * .95, .5 + a[2] * .14)), { r: .046, c: CA_, j: .04 });
    o.d('ndh', s.ndh >= 2 ? cl(lvl([0, 0, 7, 13], s.ndh), a => kp(1.55 + mx + a[0] * .5, .06 + a[1] * .9, .56)) : [], { r: .06, c: '#E0B020', j: .03, e: 1 }); if (s.ndh >= 2) o.t('NAD(P)H ↑', kp(1.7 + mx, .9, .5), { c: '#CA8A04', dy: -26, m: 1 });
    o.d('cyt', cl(lvl([0, 2, 6, 10], s.cyca), (a, i) => W3(...[[540, 150], [694, 282], [500, 140], [676, 312], [560, 176], [470, 180], [704, 326], [520, 168], [474, 158], [618, 380]][i], 1.2)), { r: .046, c: CA_, j: .12 });
    o.t('контакт', kp(0, 1.2, .5), { dy: -26, ph: 3, m: 1 }); o.t('ЭПР', kp(-1.2, 1.2, .5), { dy: -20, dx: -20, ph: 2, m: 1 }); if (ph >= 2 && ph <= 5) { o.t('IP₃R', kp(-.42, -.62, .5), { c: op ? BL : '#64748B', dx: -44, dy: 22, ph: 2 }); o.t('VDAC', kp(.4 + mx, -.62, .5), { c: BL, dx: -8, dy: 34, ph: 4 }); o.t(cond === 'mcu' ? 'MCU подавлен' : !mu || mo ? 'MCU + MICU1' : 'MCU закрыт MICU1', kp(.8 + mx, -.62, .5), { c: mu ? BL : '#64748B', dx: 56, dy: 30, ph: 4 }); } o.t('митохондрия', kp(1.6 + mx, -1.2, .4), { dy: 24, dx: 24, m: 1 }); if (ph === 3) o.t('GRP75', kp(0, .26, .6), { c: '#64748B', dy: -26, dx: 0 }); if (s.dpsi <= 0) o.t('Δψ снят', kp(1.5 + mx, .9, .5), { c: '#B91C1C', dy: -24, m: 1 }); else if (ph === 4) o.t('Δψ: матрикс −', kp(1.6 + mx, .9, .5), { c: BL, dy: -26 });
    const fr = s.netw <= 1; o.p('net', { h: fr ? 1 : 0 }); o.p('frg', { h: fr ? 0 : 1 }); o.t(fr ? 'митохондрии: мелкие фрагменты' : 'митохондрии: короткие, отдельные', W3(346, 160, 1.2), { c: '#A05A42', dy: -30 });
  }
};


LAY.S10 = {
  build(l) {
    /* полисома свободна в цитозоле: далеко от мембран */
    [262, 290, 318].forEach((x, i) => { l.body('rb' + i, W3(x, 184, 1.4), (g, id) => { g.ball([0, -.1, .02], .16, '#B98080', P0(id, 100), { lv: 3, amp: .16, fr: 2.4, seed: i, s: [1.15, .72, .9] }); g.ball([0, .11, 0], .19, '#CF9C98', P0(id, 100), { lv: 3, amp: .15, fr: 2.4, seed: i + 4 }); }, { ph: 2, tip: 'рибосома', r: .24 }); });
    l.body('eif', W3(242, 186, 1.45), (g, id) => Pr.blob(g, id, .12, { n: 2 }), { ph: 1, tip: 'eIF2α', r: .15 });
  },
  hide: [B.lysL],
  view: ph => [[130, 50, 420, 400], [200, 60, 430, 246], [210, 110, 450, 290], [210, 150, 450, 400], [226, 262, 386, 414], [210, 80, 450, 400], [130, 50, 420, 400]][ph],
  draw(s, cond, o) {
    const on = s.stress > 0, IN = '#B45309', G3 = '#7C3AED', RB = '#8A4B43';
    if (on) { o.d('as', [[112, 30], [290, 24], [350, 44], [560, 26], [230, 40]].map(([x, y]) => W3(x, y, .9)), { r: .085, c: IN, j: .1 }); o.t('окислительный стресс', W3(290, 24, .9), { c: IN, dx: 20, dy: 24, m: 1 }); }
    o.r('mr', Array.from({ length: 9 }, (_, i) => W3(238 + i * 13.5, 188 - 8 * Math.sin(i / 8 * Math.PI) + (i % 2) * 2, 1.42)), { c: '#C0564A', w: .036, on: 1, cap: 1 }); for (let i = 0; i < 3; i++) o.p('rb' + i, i < s.polys ? { at: W3([262, 290, 318][i], [183, 180, 183][i], 1.4) } : { at: W3([262, 290, 318][i], 206, 1.1), h: 1 });
    for (let i = 0; i < 3; i++) o.r('pp' + i, [[0, 0, 0], [.05, .09, .03], [-.05, .17, .05], [.06, .25, .04], [-.02, .33, .06]].map(q => add(W3([262, 290, 318][i], [171, 168, 171][i], 1.45), q)), { on: i < s.synth && i < s.polys ? 1 : 0, c: IN, w: .042 });
    o.t(s.polys ? 'рибосомы / полисомы' : 'мРНК без рибосом', W3(290, 194, 1.4), { c: RB, dy: 28, ph: 2, m: 1 });
    const pe = s.peif2a >= 2; o.p('eif', { c: '#94A3B8', a: .4 }); if (pe) { o.phos('pe', [W3(238, 177, 1.6)]); o.t('eIF2α-P (фактор инициации)', W3(240, 178, 1.5), { c: PH_, dy: -30, dx: -10, m: 1, ph: 1 }); }
    const mp = [[350, 196], [368, 216], [340, 238], [366, 172], [352, 260]], fg = [], g3 = s.g3bpT > 0; mp.forEach(([x, y], i) => { o.r('fm' + i, wav(x, y, 1.3, 24, .06), { on: i < s.freemrnp ? 1 : 0, cap: 1 }); if (i < s.freemrnp && g3) fg.push(W3(x + 25, y - 2, 1.36), W3(x + 12, y + 4, 1.36)); }); o.d('fg', fg, { r: .062, c: G3, j: .02 }); if (s.freemrnp > 0) o.t('свободные мРНП', W3(368, 216, 1.3), { c: RNA_, dx: 20, dy: 30, m: 1 });
    const D = [[214, 176], [232, 214], [204, 170], [250, 262], [196, 292], [214, 332], [262, 300], [158, 360], [240, 370], [286, 230], [320, 180], [206, 198], [340, 300], [300, 270], [128, 300], [350, 350], [280, 200], [330, 390], [226, 300], [276, 384], [384, 404], [172, 380], [360, 280], [246, 240]], nd = lvl([0, 8, 16, 24], s.g3bpC); o.d('dif', D.slice(0, nd).map(([x, y], i) => W3(x, y, 1 + .5 * Math.sin(i * 1.9))), { r: .06, c: G3, j: .13 }); if (nd) o.t('G3BP1 (диффузный)', W3(240, 370, 1), { c: G3, dy: 30, dx: -30, m: 1 });
    /* гранула: белок G3BP1 и мРНК; плотность — обогащение, обмен — потоки, твёрдоподобность — неподвижная сеть */
    const r = lvl([0, .2, .32, .44], s.gran), c = W3(306, 338, 1.35); if (r > 0) { const liq = s.exch >= 2, hard = s.mature >= 2, n = lvl([0, 26, 52, 84], s.enrich), P = Array.from({ length: n }, (_, i) => add(c, mul(fib(n, i), r * Math.pow((i * .618034 + .13) % 1, .38)))); o.d('gr', P, { r: .07, c: hard ? '#4C1D95' : G3, j: hard ? .002 : liq ? .05 : .015, hop: liq ? 1 : 0 });
      for (let i = 0; i < 4; i++) o.r('gm' + i, Array.from({ length: 7 }, (_, k) => add(c, mul(fib(28, (i * 9 + k * 5) % 28), r * 1.02))), { on: i < s.gran + 1 ? 1 : 0, w: .026 });
      if (hard) o.d('net', Array.from({ length: 60 }, (_, i) => { const a = i % 4, u = (i >> 2) / 14 * 2 - 1, d = [[1, 0], [0, 1], [.7, .7], [.7, -.7]][a]; return add(c, [d[0] * u * r, d[1] * u * r, r * .95 * Math.sqrt(Math.max(0, 1 - u * u)) + .05]); }), { r: .03, c: '#2E1065', j: 0 });
      if (liq) { o.d('ex', Array.from({ length: 24 }, () => c), { r: .055, c: '#0F766E', f: Array.from({ length: 24 }, (_, k) => { const d = fib(24, k), A = add(c, mul(d, r * .8)), Z = add(c, mul(d, r + .5 + .4 * (k * .618 % 1))); return k % 2 ? [A, Z] : [Z, A]; }), sp: .25 }); [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2 + .9, d = [Math.cos(a), Math.sin(a), .2]; o.a('ex', add(c, mul(d, r + .08)), add(c, mul(d, r + .5)), { c: '#0F766E' }); }); o.t('обмен с окружением', add(c, [r + .3, 0, 0]), { c: '#0F766E', dx: 74, m: 1 }); }
      o.t(hard ? 'твёрдоподобный фокус' : 'стресс-гранула', add(c, [0, -r, 0]), { c: hard ? '#4C1D95' : G3, dy: 28, ph: 3, m: 1 }); } else { o.d('gr', [], { r: .07, c: G3 }); }
  }
};
/* Слои S07, S11, S08: участок ДНК в ядре — доступность, метилирование, метки гистонов */
const DNP = (x0, x1, y) => [[X3(x0) - .04, Y3(y) + .4, NZ - .5], [X3(x0) + .1, Y3(y) + .08, NZ - .08], [X3(x0 + (x1 - x0) * .3), Y3(y), NZ], [X3(x0 + (x1 - x0) * .6), Y3(y), NZ + .02], [X3(x1) - .1, Y3(y) + .08, NZ - .08], [X3(x1) + .04, Y3(y) + .4, NZ - .5]];
const line = (l, key, x0, x1, y, ph, tip) => l.body(key, [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: DNP(x0, x1, y), r: .075, w: .022 }), { ph, tip, r: .2 });
const mark = (l, key, x, y, w, ca, cb, ph, tip) => l.body(key, W3(x, y, NZ + .01), (g, id) => Parts.dna(g, [[-w / 2, 0, 0], [0, 0, .005], [w / 2, 0, .01]], id, { r: .092, w: .028, pitch: .42, sub: 9, cA: ca, cB: cb }), { ph, tip, r: w / 2 });

LAY.S07 = {
  build(l) {
    line(l, 'dna', 427, 571, 322, 0, 'ДНК энхансера'); mark(l, 'mA', 443, 322, .38, '#0F766E', '#5EEAD4', 1, 'мотив A в линкере');
    /* мотив B — участок ДНК на своём месте: сначала он обёрнут вокруг нуклеосомы (mB), после её сдвига открыт (mL) */
    mark(l, 'mL', 484, 322, .38, '#0F766E', '#5EEAD4', 2, 'мотив B в открытой ДНК');
    l.body('nB', W3(484, 322, NZ), (g, id) => Pr.nucleosome(g, id, 1.12), { ph: 3, tip: 'нуклеосома', r: .34 });
    l.body('mB', W3(484, 322, NZ), (g, id) => g.at(mat([0, 0, 0], rotB(.32, .5, 0), 1.12), () => { const P = Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (.36 + i / 5 * .3); return [Math.cos(a) * .27, Math.sin(a) * .27, .08]; }); Parts.dna(g, P, id, { r: .07, w: .024, pitch: .4, sub: 4, cA: '#0F766E', cB: '#5EEAD4' }); }), { ph: 2, tip: 'мотив B на нуклеосоме', r: .2 });
    l.body('h1', W3(463, 320, NZ + .28), (g, id) => Pr.blob(g, id, .12, { n: 2 }), { ph: 2, tip: 'линкерный гистон H1', r: .15 });
    for (const k of ['fA', 'fB']) l.body(k, W3(k === 'fA' ? 443 : 484, 306, NZ + .1), (g, id) => Pr.blob(g, id, .18, { n: 4 }), { ph: k === 'fA' ? 1 : 2, tip: 'FoxA', r: .22 });
    l.body('swi', W3(506, 284, NZ + .02), (g, id) => { Pr.blob(g, id, .24, { n: 6 }); g.ball([.24, -.18, .05], .13, BASE, P0(id, 110), { lv: 2, amp: .14, fr: 2 }); g.ball([-.24, -.16, .05], .12, BASE, P0(id, 110), { lv: 2, amp: .14, fr: 2 }); }, { ph: 3, tip: 'ремоделер SWI/SNF', r: .32 });
    l.body('brd', W3(530, 296, NZ + .24), (g, id) => Pr.blob(g, id, .16, { n: 3 }), { ph: 4, tip: 'белок с бромодоменом', r: .2 });
    l.body('p300', W3(546, 346, NZ + .2), (g, id) => Pr.blob(g, id, .2, { n: 5 }), { ph: 4, tip: 'ацетилтрансфераза p300/CBP', r: .25 });
    /* H2A.Z — часть октамера: заменяет обычный H2A в обеих парах с H2B */
    l.body('h2', W3(484, 322, NZ), (g, id) => g.at(mat([0, 0, 0], rotB(.32, .5, 0), 1.12), () => { for (const i of [1, 5]) { const a = i / 8 * TAU; g.ball([Math.cos(a) * .115, Math.sin(a) * .115, .085], .118, BASE, P0(id, 130), { lv: 2, amp: .1, fr: 2.4, seed: i }); } }), { ph: 5, tip: 'вариант гистона H2A.Z в октамере', r: .16 });
    mark(l, 'gen', 556, 322, .32, '#1F2937', '#64748B', 6, 'ген-мишень'); l.body('pol', W3(557, 309, NZ + .1), (g, id) => Pr.pol(g, id, .2), { ph: 6, tip: 'РНК-полимераза II', r: .28 });
  },
  view: ph => [[400, 240, 602, 388], [408, 260, 560, 370], [420, 260, 556, 366], [414, 240, 598, 372], [414, 240, 602, 376], [420, 250, 602, 376], [420, 230, 620, 376], [400, 240, 602, 388]][ph],
  draw(s, cond, o, ph) {
    const FA = '#0F766E', RM = '#BE185D', AC = '#16A34A', BR = '#7C3AED', ZZ = '#0891B2', PL = '#374151', P3 = '#B45309', g = '#94A3B8', sh = s.shiftB >= 2, nx = 484 + (sh ? 34 : 0), nb = W3(nx, 322, NZ), alt = cond === 'motifB';
    o.t('энхансер печёночного гена', W3(446, 268, NZ), { c: FA, dy: -26, m: 1 }); o.t('мотив A · линкер', W3(443, 324, NZ), { dy: 34, dx: -10, ph: 1, m: 1 });
    if (sh) { o.t('мотив B открыт', W3(484, 324, NZ), { dy: 34, c: FA, ph: 2, m: 1 }); o.t('нуклеосома сдвинута', W3(nx - 3, 336, NZ), { dy: 62, dx: -30, ph: 3, m: 1 }); } else o.t(alt ? 'мотив B изменён · нуклеосома' : 'мотив B · нуклеосома', W3(484, 338, NZ), { dy: 48, ph: 3, m: 1 });
    o.p('nB', { at: nb }); o.p('mB', { h: sh || alt ? 1 : 0 }); o.p('mL', { h: sh && !alt ? 0 : 1 });
    if (s.h1 >= 2) { o.p('h1', { c: '#B45309', a: .9 }); o.t('H1', 'h1', { k: 'in', c: '#B45309', on: 1 }); } else o.p('h1', { at: W3(456, 360, NZ + .2), h: 1 });
    if (s.foxaA >= 1) { o.p('fA', { c: FA, a: .9 }); o.t('FoxA', 'fA', { k: 'in', c: FA, on: 1, ph: 1, m: 1 }); } else o.p('fA', { at: W3(424, 262, NZ + .3), h: 1 });
    if (s.foxaB >= 1) { o.p('fB', { at: W3(484, sh ? 306 : 303, NZ + (sh ? .1 : .16)), c: FA, a: s.foxaB >= 3 ? .92 : .62 }); o.t('FoxA', 'fB', { k: 'in', c: FA, on: 1, ph: 2 }); } else o.p('fB', { at: W3(486, 250, NZ + .3), h: 1 });
    const ri = cond === 'remodeli' && s.foxaB >= 3; if ((s.shiftB >= 1 && cond !== 'remodeli') || ri) { const sp = W3(ri ? 502 : 508, 284, NZ + .02); o.p('swi', { at: sp, c: ri ? g : RM, a: ri ? .25 : .6 }); if (ri) o.d('ri', [add(sp, [.04, -.06, .3])], { r: .085, c: '#334155', j: .006 }); else { o.phos('atp', [add(sp, [.2, .2, .22])]); if (ph <= 4) o.a('mv', W3(484, 347, NZ + .2), W3(516, 347, NZ + .2), { c: RM, ob: 1 }); } o.t(ri ? 'SWI/SNF · ингибитор' : 'SWI/SNF', add(sp, [0, .16, .1]), { c: ri ? '#475569' : RM, dy: -34, ph: 3, m: 1 }); } else o.p('swi', { at: W3(470, 250, NZ), h: 1 });
    const A = [[16, 312], [19, 326], [12, 337]].slice(0, s.k27ac).map(([x, y]) => W3(nx + x, y, NZ + .2)), pi = cond === 'p300i' && sh && ph >= 3 && ph <= 6; o.d('ac', A, { r: .062, c: AC, j: .012 }); if (A.length) o.t('ac', W3(nx + 19, 326, NZ + .2), { c: AC, dx: 18, r: .062, dy: 4, k: 'sm', ph: 4 });
    if ((s.k27ac >= 1 && s.foxaTot > 0) || pi) { o.p('p300', { at: W3(538, 349, NZ + .12), c: pi ? g : P3, a: pi ? .25 : .75 }); o.t(pi ? 'p300 · ингибитор' : 'p300/CBP', 'p300', { c: pi ? '#475569' : P3, dy: 32, dx: 34, ph: 4 }); if (pi) o.d('pi', [W3(536, 346, NZ + .4)], { r: .075, c: '#334155', j: .006 }); else o.a('inf', 'p300', W3(nx + 17, 325, NZ + .24), { c: P3 }); } else o.p('p300', { at: W3(556, 340, NZ), h: 1 });
    if (s.brd >= 2) { o.p('brd', { at: W3(nx + 6, 297, NZ + .24), c: BR, a: .6 }); o.t('BRD', 'brd', { k: 'in', c: BR, on: 1 }); } else o.p('brd', { at: W3(nx + 20, 268, NZ + .2), h: 1 });
    if (s.h2az >= 1) { o.p('h2', { at: nb, c: ZZ, a: .92 }); o.t('H2A.Z', add(nb, [.1, .06, .3]), { c: ZZ, dy: 46, dx: sh ? -52 : 40, ph: 5, m: 1 }); } else o.p('h2', { at: nb, h: 1 });
    o.t('ген', W3(556, 324, NZ), { dy: 24, dx: 26, ph: 6, it: 0, m: 1 }); if (s.pol >= 1) { o.p('pol', { c: PL, a: lvl([0, .35, .55, .72], s.pol), s: lvl([0, .85, .95, 1], s.pol) }); o.t('Pol II', 'pol', { c: PL, dx: 40, dy: -12 }); o.a('inf', s.brd >= 2 ? 'brd' : W3(nx, 298, NZ + .3), W3(552, 293, NZ + .3), { c: PL, b: [0, .3] }); } else o.p('pol', { at: W3(578, 270, NZ), h: 1 });
    for (let i = 0; i < 3; i++) o.r('n' + i, nas(562, 302, NZ + .3, i), { on: i < s.nrna ? 1 : 0 }); if (s.nrna > 0) o.t('новая РНК', W3(568, 272, NZ + .4), { c: RNA_, dy: -18, dx: 20, m: 1 });
  }
};

/* цвета цепей: старая — тёмная, новая — голубая */
const OLD_ = '#3D4C66', OLD2 = '#8593AB', NEW_ = '#0EA5E9', D2 = 340;
LAY.S11 = {
  build(l) {
    /* энхансер и промотор на одной молекуле ДНК: в контакте петля сводит их, без контакта петля раскрыта */
    const E_ = W3(462, 316, NZ), P_ = W3(546, 316, NZ), PT = [[X3(428), Y3(296), NZ - .5], [X3(438), Y3(313), NZ - .1], E_, [X3(486), Y3(314), NZ - .02], [X3(494), Y3(298), NZ - .14], [X3(478), Y3(264), NZ - .42], [X3(500), Y3(236), NZ - .6], [X3(530), Y3(258), NZ - .46], [X3(520), Y3(298), NZ - .14], [X3(530), Y3(314), NZ - .02], P_, [X3(568), Y3(313), NZ - .1], [X3(577), Y3(296), NZ - .5]];
    l.body('d1', [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: PT, r: .075, w: .022 }), { tip: 'ДНК локуса', r: .2 });
    /* после репликации: две дочерние молекулы, в каждой одна старая цепь и одна новая */
    l.body('dA', [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: PT, r: .075, w: .022, cA: OLD_, cB: NEW_ }), { ph: 4, tip: 'первая дочерняя молекула: старая цепь и новая', r: .2 });
    l.body('dB', [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: [[X3(443), Y3(D2 + 1), NZ - .2], W3(462, D2, NZ), W3(503, D2 + 2, NZ), W3(540, D2, NZ), [X3(560), Y3(D2 + 1), NZ - .2]], r: .075, w: .022, cA: NEW_, cB: OLD2 }), { ph: 4, tip: 'вторая дочерняя молекула: новая цепь и старая', r: .2 });
    mark(l, 'enh', 462, 316, .66, '#D97706', '#FBBF24', 1, 'энхансер (мотив с CpG)'); mark(l, 'pro', 546, 316, .56, '#2563EB', '#93C5FD', 3, 'промотор мишени');
    l.body('fac', W3(462, 300, NZ + .12), (g, id) => Pr.blob(g, id, .2, { n: 4 }), { ph: 2, tip: 'фактор на мотиве', r: .24 });
    l.body('enz', W3(441, 276, NZ + .16), (g, id) => { Pr.blob(g, id, .23, { n: 5 }); g.ball([.22, -.1, .06], .13, mixc(BASE, '#FFFFFF', .2), P0(id, 110), { lv: 3, amp: .14, fr: 2 }); }, { tip: 'фермент метилирования', r: .32 });
    l.body('tdg', W3(541, 338, NZ + .2), (g, id) => Pr.blob(g, id, .13, { n: 3 }), { ph: 6, tip: 'ДНК-гликозилаза TDG', r: .17 });
  },
  view: ph => [[404, 220, 616, 372], [404, 230, 560, 360], [404, 240, 540, 360], [404, 240, 616, 372], [404, 240, 616, 390], [404, 240, 540, 360], [410, 246, 596, 376], [404, 220, 616, 372]][ph],
  draw(s, cond, o) {
    const EN = '#D97706', PR_ = '#2563EB', FC = '#9333EA', ME_ = '#166534', HM_ = '#EA580C', CN = '#334155', TD = '#0F766E', g = '#94A3B8', ez = (c, t, ph) => { o.p('enz', { c, a: .7 }); o.t(t, 'enz', { c, dy: -34, ph, m: 1 }); o.a('cat', 'enz', W3(456, 306, NZ + .2), { c, np: 1 }); };
    const hm = s.hemi >= 2, tt = s.tet >= 2; o.t('локус в ядре', W3(500, 250, NZ - .4), { dy: -26 }); o.p('enh', { c: g, a: lvl([.62, .4, .18, 0], s.eact), h: hm ? 1 : 0 }); o.p('pro', { h: hm ? 1 : 0 }); o.t('энхансер', W3(449, 317, NZ), { dx: -42, c: EN, ph: 1, m: 1 }); o.t('промотор', W3(550, 318, NZ), hm || tt ? { dx: 46, dy: 8, c: PR_, ph: 3, m: 1 } : { dy: 30, c: PR_, ph: 3, m: 1 });
    const ct = s.contact >= 2; if (ct) { o.a('con', 'fac', W3(546, 302, NZ + .1), { b: [0, .75], c: CN, op: s.contact === 2 ? .55 : 1 }); o.t('контакт', W3(508, 270, NZ + .1), { c: CN, dy: -4, m: 1 }); } else o.t('контакт потерян', W3(508, 290, NZ), { c: '#B91C1C', dy: -10, m: 1 });
    /* метка: ножка цвета своей цепи; закрашенная головка — метильная группа. После репликации метка только на старых цепях */
    const lol = (k, x, y, st, hd) => { o.d('st' + k, [6, 9.5].map(j => W3(x, y + j, NZ + .12)), { r: .028, c: st, j: 0 }); o.d('hd' + k, [W3(x, y + 14, NZ + .12)], { r: .072, c: hd, j: .004 }); };
    const both = s.me5 >= 2, ox = tt && s.me5 >= 1, W_ = '#FFFFFF'; if (hm) { lol('a', 455, 316, OLD_, tt ? HM_ : ME_); lol('b', 469, 316, NEW_, W_); if (!tt) { lol('c', 455, D2, NEW_, W_); lol('d', 469, D2, OLD2, ME_); } } else { lol('a', 455, 316, g, ox ? HM_ : both ? ME_ : W_); lol('b', 469, 316, g, both ? (tt ? HM_ : ME_) : W_); }
    o.p('fac', s.occ ? { c: FC, a: lvl([0, .32, .6, .88], s.occ), s: lvl([0, .78, .9, 1], s.occ) } : { h: 1 }); if (s.occ) o.t('фактор', 'fac', { k: 'in', c: FC, on: s.occ >= 2, ph: 2 });
    for (let i = 0; i < 3; i++) o.r('n' + i, nas(556, 310, NZ + .14, i), { on: i < s.nrna ? 1 : 0 }); if (s.nrna) o.t('РНК мишени', W3(563, 282, NZ + .3), { c: RNA_, dy: -18, dx: 26, m: 1 });
    if (s.dnmt3 >= 2) ez('#2563EB', 'DNMT3A/3B', 2); else if (s.dnmt1 >= 2) ez('#0F766E', 'UHRF1 → DNMT1', 5); else if (tt) ez(HM_, 'TET', 6); else o.p('enz', { at: W3(420, 250, NZ + .2), h: 1 });
    o.p('d1', { h: hm ? 1 : 0 }); o.p('dA', { h: hm ? 0 : 1 }); o.p('dB', { h: hm && !tt ? 0 : 1 });
    if (hm) { if (!tt) { o.t('старая цепь с меткой', W3(469, D2 + 14, NZ), { dy: 24, dx: -20, c: ME_, ph: 4, m: 1 }); o.t('новая цепь без метки', W3(520, D2 + 1, NZ), { dy: 30, dx: 30, c: '#0369A1', ph: 4, m: 1 }); } }
    /* путь удаления метки: три шага TET, затем TDG и репарация */
    const st = [['5mC', ME_], ['5hmC', HM_], ['5fC', '#D97706'], ['5caC', '#B45309'], ['C', W_]], py = 343, px = i => 450 + i * 25; o.off('tdg'); if (tt) { st.forEach(([t, c], i) => { o.d('w' + i, [W3(px(i), py, NZ + .24)], { r: .095, c, j: 0 }); o.t(t, W3(px(i), py, NZ + .24), { k: 'sm', dy: 24, c: i === 4 ? '#475569' : c, nl: 1, ph: 6 }); if (i) o.a('inf', W3(px(i - 1) + 6, py, NZ + .24), W3(px(i) - 6, py, NZ + .24), { c: i < 4 ? HM_ : TD }); });
      o.p('tdg', { at: W3(px(3) + 12, py - 14, NZ + .24), c: TD, a: .8, h: 0 }); o.t('TDG и репарация', 'tdg', { c: TD, dx: 64, dy: -4, ph: 6, m: 1 }); }
  }
};

LAY.S08 = {
  build(l) {
    line(l, 'dna', 424, 560, 262, 3, 'локус Cyp2B10'); for (let i = 0; i < 3; i++) l.body('n' + i, W3(450 + i * 34, 262, NZ), (g, id) => Pr.nucleosome(g, id, 1, [BASE, '#E4E9EF', '#C6CFDA', '#DCE2EA']), { ph: 3, tip: 'нуклеосома локуса Cyp2B10', r: .3 });
    l.body('car', W3(300, 180), (g, id) => Pr.blob(g, id, .25, { n: 4 }), { ph: 1, tip: 'рецептор CAR', r: .29 });
    l.body('enz', W3(484, 232, NZ + .1), (g, id) => { Pr.blob(g, id, .24, { n: 5 }); for (const s of [-1, 1]) g.ball([s * .3, -.06, 0], .19, mixc(BASE, '#FFFFFF', .15), P0(id, 100), { lv: 3, amp: .15, fr: 2.2, seed: s }); }, { ph: 2, tip: 'ASC-2 / JMJD2d', r: .42 });
  },
  view: ph => [[400, 190, 620, 340], [190, 14, 600, 330], [400, 190, 620, 340], [230, 170, 620, 440], [230, 150, 620, 440], [190, 14, 600, 330]][ph],
  draw(s, cond, o) {
    const on = s.lig > 0, LG = '#B45309', CR_ = '#1D4ED8', AC = '#16A34A', RP = '#475569', EZ = '#0F766E', act = s.k4 >= 2, rep = s.k9 >= 2;
    if (on) { o.d('lig', [[150, 30], [300, 34], [470, 26], [640, 32], [230, 26]].map(([x, y]) => W3(x, y, .9)), { r: .1, c: LG, j: .1 }); o.d('lic', [[250, 124], [320, 150], [214, 172]].map(([x, y]) => W3(x, y, 1.25)), { r: .085, c: LG, j: .12 }); o.t('лиганд CAR', W3(300, 34, .9), { c: LG, dx: -50, m: 1 }); }
    const co = s.car >= 2, cp = co ? W3(444, 238, NZ + .3) : W3(300, 180); o.p('car', { at: cp, c: CR_, a: co ? .8 : .1 }); o.t('CAR', cp, { k: 'in', c: CR_, on: co, ph: 1, m: 1 }); if (co) { o.d('cl', [add(cp, [.1, .16, .2])], { r: .08, c: LG, j: .008 }); o.a('mv', W3(340, 186, 1.3), W3(437, 236, .6), { b: [.05, .2] }); }
    for (let i = 0; i < 3; i++) o.p('n' + i, rep ? { c: '#64748B', a: .75 } : act ? { c: '#86EFAC', a: .4 } : { a: 0 }); const at = (dx, dy) => [0, 1, 2].map(i => W3(450 + i * 34 + dx, 262 + dy, NZ + .3)); o.d('k4', act ? at(11, -13) : [], { r: .075, c: AC, j: .01 }); o.d('k9', rep ? at(-11, -13) : [], { r: .075, c: RP, j: .01 });
    for (let i = 0; i < 3; i++) o.r('r' + i, nas(532, 256, NZ + .2, i, 1.1), { on: i < s.nrna ? 1 : 0 }); o.t('Cyp2B10', W3(484, 268, NZ), { dy: 34, it: 1, ph: 3, m: 1 }); if (act) o.t('H3K4me3', W3(529, 249, NZ + .3), { c: AC, k: 'sm', dy: -20, dx: 24 }); if (rep) o.t('H3K9me3', W3(439, 249, NZ + .3), { c: RP, k: 'sm', dy: -26 });
    if (s.enz > 0) { o.p('enz', { c: EZ, a: lvl([0, .4, .62, .85], s.enz) }); o.t('ASC-2 / JMJD2d', 'enz', { c: EZ, dy: -32, m: 1 }); } else o.p('enz', { at: W3(500, 206, NZ + .2), h: 1 });
    if (s.div > 0) o.t('клетки поделились', W3(500, 176, .6), { dy: -6, ph: 4, m: 1, nl: 1, ic: 1 });
    const mp = [[300, 360], [250, 370], [340, 382]], nm = lvl([0, 1, 2, 3], s.mrna); mp.forEach(([x, y], i) => o.r('m' + i, wav(x, y), { on: i < nm ? 1 : 0, cap: 1 })); if (nm) o.t('мРНК Cyp2B10', W3(300, 366), { c: RNA_, dy: 30, m: 1 });
  }
};
/* Интерактивная клетка раздела I · объёмная сцена на месте плоского рисунка. Режимы, этапы, условия, измерения, тексты и модель —
   код страницы; сцена после каждого выбора читает то же состояние (stateAt) и показывает его. Без WebGL 2 страница прежняя. */
const ROOT = document.documentElement, R = document.getElementById('c3');
if (!R || typeof ORDER === 'undefined' || typeof stateAt !== 'function' || typeof window.renderScene !== 'function') { ROOT.classList.remove('c3-try'); return; }
const q$ = s => R.querySelector(s), es = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const RM = matchMedia('(prefers-reduced-motion: reduce)'), DK = matchMedia('(prefers-color-scheme: dark)');
const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* хранилище закрыто */ } } };
const K_VIEW = 'mb-cell-view', still = () => RM.matches || window.__fixed;
let E, base = null, lays = {}, W = null, P = null, V = [], ac, raf = 0, on = false, vis = true, now = 0, last = 0, split = 0, theme = 'light', labels = new Map(), arrows = [], fly = null, poke = 0, calm = false, perf = 16, qual = 1, frames = 0, capped = false, ref = null, slowAt = 0, slowN = 0, full = false, warm = false, hover = 0, wait = null, turnNo = 0;
let drag = { on: false, p: {}, mv: 0, pan: false };
const cam = { t: [0, 0, 0], d: 40, yaw: 0, pitch: .1, ap: 0, fov: 32 * Math.PI / 180, ox: 0, oy: 0, e: [0, 0, 1] };

/* ---------- что показать: то же решение, что и у плоского рисунка ---------- */
function choose() {
  if (!X) return { k: 'over', key: 'over', cap: 'Гепатоцит · номера — места, где разбираются механизмы' };
  if (S.mode === 'find' && !solved()) return { k: 'hid', key: 'hid' + S.sc + S.task, sc: S.sc, cap: 'Найти причину · ' + X.TASKS[S.task].title };
  const find = S.mode === 'find', ph = find ? X.TASKS[S.task].phase : S.ph, c = find ? [trueCause()] : S.mode === 'vary' ? (S.showCtl ? ['ctl', S.iv] : [S.iv]) : ['ctl'];
  return { k: 'mech', sc: S.sc, ph, c, find, key: [S.sc, ph, c, find].join('|'), cap: `Этап ${ph} · ${X.PH[ph].short}` + (c.length < 2 && c[0] !== 'ctl' ? ` · ${X.IV[c[0]].short}` : ''), caps: c.length > 1 ? ['Контроль', X.IV[c[1]].short] : null };
}
function layer(id) { let l = lays[id]; if (!l) { l = lays[id] = new Layer(LAY[id]); l.mesh = E.mesh(l.g); l.g = null; l.world = { mesh: base.mesh, layer: l.mesh, R: 12, sway: .012 }; } l.used = ++turnNo; const L = Object.keys(lays).sort((a, b) => lays[a].used - lays[b].used); while (L.length > 4) { const k = L.shift(); E.free(lays[k].mesh); delete lays[k]; } return l; }
function sync() { if (!on) return; const N = choose(); if (P && N.key === P.key) return; const O = P, l = N.sc && N.k === 'mech' ? N.sc : ''; P = N; hover = 0; clearTimeout(wait); words();
  if (!O || still() || (O.l || '') === l) { P.l = l; set(O && !still() ? (O.k === N.k ? 1.25 : 1.6) : 0, !O || (O.l || '') !== l); return; }
  P.l = l; const c = q$('.c3-cv'); c.style.opacity = 0; q$('.c3-stage').dataset.tr = 1;
  wait = setTimeout(() => { if (!on) return; try { set(1.7, true); } catch (e) { console.error(e); stop3(); flat(false); return; } c.style.opacity = ''; delete q$('.c3-stage').dataset.tr; }, 180); }
/* T — время перелёта; snap — слой новый: тела сразу на своих местах */
let age = 0, dense = false;
function set(T, snap) {
  const l = P.k === 'mech' ? layer(P.sc) : null; W = l ? l.world : base.world; W.l = l; const n = P.c && P.c.length > 1 ? 2 : 1, old = split; tall(n > 1); const rc = q$('.c3-cv').getBoundingClientRect();
  let q = null; if (l) q = l.view(P.ph, P.c); split = 0; if (n > 1) { const w = q[2] - q[0], h = q[3] - q[1], [t, b] = edge(); split = Math.min(rc.width / 2 / w, (rc.height - t - b - 22) / h) >= Math.min(rc.width / w, (rc.height / 2 - t - 10) / h) ? 1 : 2; } q$('.c3-stage').dataset.split = split;
  for (let i = 0; i < 2; i++) { const v = V[i]; v.out = l ? l.state(stateAt(P.c[Math.min(i, n - 1)], P.ph), P.c[Math.min(i, n - 1)], P.ph) : null; v.dim = P.k === 'hid' ? .85 : l ? .42 : 0; v.l = l; if (snap || (i && !old)) settle(v); }
  age = 0; dense = false; setLabels(n); setArrows(n); view(T); wake(); loop(); }
/* на телефоне в сравнении сцена выше: каждой половине нужно место для подписей. Если сцена прилипла к верху экрана, текст под ней не сдвигается */
function tall(two) { const c = R.parentNode; if (c.classList.contains('c3-two') === two) return; const h = c.offsetHeight, top = c.getBoundingClientRect().top, y = scrollY; c.classList.toggle('c3-two', two); const d = c.offsetHeight - h; if (d && top <= 1 && y > 0) scrollTo({ top: y + d, behavior: 'instant' }); }
/* поля сверху и снизу: шапка и кнопки не заслоняют место этапа */
function edge() { const c = q$('.c3-cap'), z = q$('.c3-zoom'), h = q$('.c3-stage').clientHeight; return [c.offsetTop + c.offsetHeight + 4, h - z.offsetTop + 4]; }
/* камера: место этапа помещается в сцену целиком при любой ширине */
function frameOf() { const l = W.l; if (l) { const q = l.view(P.ph, P.c); return { c: W3((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 1.1), w: (q[2] - q[0]) / 50, h: (q[3] - q[1]) / 50, yaw: l.def.yaw == null ? .05 : l.def.yaw, pitch: l.def.pitch == null ? .11 : l.def.pitch }; } return { c: [0, 0, .6], w: 16.6, h: 10.2, yaw: 0, pitch: .1 }; }
function view(T) { const f = frameOf(), r = q$('.c3-cv').getBoundingClientRect(), hh = split === 2 ? r.height / 2 : r.height, ww = split === 1 ? r.width / 2 : r.width, [top, bt] = edge(), bot = split === 2 ? 10 : bt + (split ? 22 : 0), tn = Math.tan(cam.fov / 2), k = Math.max(.55, (hh - top - bot) / (hh || 1)), a = ww / (hh || 1); const d = Math.max(f.w / 2 / (tn * a * .96), f.h / 2 / (tn * k)) + .3, t = f.c.slice(); t[1] += d * tn * (top - bot) / (hh || 1); goto({ t, d, yaw: f.yaw, pitch: f.pitch }, T); }
function words() { const cp = q$('.c3-cap b'); cp.textContent = P.cap; q$('.c3-sc.a').textContent = P.caps ? P.caps[0] : ''; q$('.c3-sc.b').textContent = P.caps ? P.caps[1] : ''; q$('.c3-veil').hidden = P.k !== 'hid'; const st = P.k === 'mech' && !P.find; q$('.c3-pv').hidden = q$('.c3-nx').hidden = !st; if (st) { q$('.c3-pv').disabled = P.ph === 0; q$('.c3-nx').disabled = P.ph === X.PH.length - 1; }
  q$('.c3-cv').setAttribute('aria-label', `Объёмная клетка печени. ${P.cap}${P.caps ? '. Слева или сверху контроль, рядом — ' + P.caps[1] : ''}. Клавиша Shift со стрелками поворачивает клетку, плюс и минус меняют масштаб.`); }

/* ---------- камера ---------- */
function goto(o, T = 1.4) { const g = { t: o.t || cam.t.slice(), d: o.d || cam.d, yaw: o.yaw == null ? cam.yaw : o.yaw, pitch: o.pitch == null ? cam.pitch : o.pitch }; wake(); if (T === 0 || still()) { Object.assign(cam, g); fly = null; return; } const L = len(sub(g.t, cam.t)); fly = { a: { t: cam.t.slice(), d: cam.d, yaw: cam.yaw, pitch: cam.pitch }, g, k: 0, T: T * (1 + Math.min(.5, L / 20)), h: clamp(L / (cam.d + g.d) * 1.1 - .2, 0, .8) }; }
function stepCam(dt) { if (fly) { fly.k = Math.min(1, fly.k + dt / fly.T); const k = fly.k, e = k * k * k * (k * (k * 6 - 15) + 10), a = fly.a, g = fly.g; cam.t = lerp3(a.t, g.t, e); cam.d = Math.exp(mix(Math.log(a.d), Math.log(g.d), e)) * (1 + fly.h * Math.sin(Math.PI * e)); cam.yaw = mix(a.yaw, g.yaw, e); cam.pitch = mix(a.pitch, g.pitch, e); if (k >= 1) fly = null; }
  const y = cam.yaw + (still() || drag.on ? 0 : Math.sin(now * .22) * .03), p = cam.pitch; cam.e = add(cam.t, mul([Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], cam.d)); }
function zoom(k) { fly = null; wake(); cam.d = clamp(cam.d * k, 1.6, 60); }
function pan(dx, dy) { const k = cam.d * 2 * Math.tan(cam.fov / 2) / E.rc.height, x = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)]; cam.t = add(cam.t, add(mul(x, -dx * k), [0, dy * k, 0])); cam.t = [clamp(cam.t[0], -9, 9), clamp(cam.t[1], -6, 6), clamp(cam.t[2], -3, 4)]; }
function turn(dx, dy) { cam.yaw = clamp(cam.yaw + dx, -1.05, 1.05); cam.pitch = clamp(cam.pitch + dy, -.6, .95); }

/* ---------- состояние тел, частиц и нитей: плавный переход к уровням модели ---------- */
const TH = { light: { bg0: [.985, .988, .992], bg1: [.86, .895, .93], hi: [.93, .47, .02], dark: 0 }, dark: { bg0: [.105, .15, .2], bg1: [.035, .05, .07], hi: [1, .66, .22], dark: 1 } };
const RGB = {}, rgb = c => RGB[c] || (RGB[c] = hex(c).map(v => v / 255));
function readTheme() { const t = ROOT.getAttribute('data-theme'); theme = t === 'dark' || (t !== 'light' && DK.matches) ? 'dark' : 'light'; wake(); }
function newView() { const v = { fx: new Float32Array(256), st: { pos: new Float32Array(256), tn: new Float32Array(256) }, D: {}, N: {}, balls: [], discs: [], dim: 0, dm: 0, out: null, l: null }; for (let i = 0; i < 64; i++) v.st.pos[i * 4 + 3] = 1; return v; }
function settle(v) { v.D = {}; v.N = {}; v.fresh = true; }
function smooth(v, dt) {
  const f = v.fresh || still(), k = f ? 1 : 1 - Math.exp(-dt * 3.4), kh = f ? 1 : 1 - Math.exp(-dt * 5), { pos, tn } = v.st, fx = v.fx, hd = v.l && v.l.def.hide || [], o = v.out; v.fresh = false; v.dm += (v.dim - v.dm) * k;
  for (let i = 0; i < 64; i++) { const j = i * 4, b = o && o.b[i], h = b ? b.h : hd.includes(i) ? 1 : 0, l = hover === i && hover ? .7 : 0; fx[j] += (h - fx[j]) * kh; if (Math.abs(h - fx[j]) < .004) fx[j] = h; fx[j + 1] += (l - fx[j + 1]) * Math.min(1, kh * 2);
    if (!b) { if (i < ID0) { pos[j] = pos[j + 1] = pos[j + 2] = 0; pos[j + 3] = 1; tn[j + 3] = 0; } continue; } const c = rgb(b.c); for (let m = 0; m < 3; m++) { pos[j + m] += (b.p[m] - pos[j + m]) * k; tn[j + m] += (c[m] - tn[j + m]) * k; } pos[j + 3] += (b.s - pos[j + 3]) * k; tn[j + 3] += (b.a - tn[j + 3]) * k; }
  if (!o) { v.D = {}; v.N = {}; return; }
  for (const key in o.dots) { const t = o.dots[key], d = v.D[key] || (v.D[key] = { q: [], a: [] }); d.t = t; for (let i = 0; i < t.P.length; i++) { if (!d.q[i]) { d.q[i] = t.P[i].slice(); d.a[i] = f ? 1 : 0; } else for (let m = 0; m < 3; m++) d.q[i][m] += (t.P[i][m] - d.q[i][m]) * k; } }
  for (const key in v.D) { const d = v.D[key], t = o.dots[key], n = t ? t.P.length : 0; for (let i = 0; i < d.a.length; i++) { d.a[i] += ((i < n ? 1 : 0) - d.a[i]) * kh; if (i >= n && d.a[i] < .02) d.a[i] = 0; } while (d.a.length > n && d.a[d.a.length - 1] === 0) { d.a.pop(); d.q.pop(); } if (!d.a.length) delete v.D[key]; }
  for (const key in o.rna) { const t = o.rna[key], r = v.N[key]; if (!r) { v.N[key] = { t, P: t.P.map(p => p.slice()), a: f ? t.on : 0 }; continue; } r.t = t; t.P.forEach((p, i) => { for (let m = 0; m < 3; m++) r.P[i][m] += (p[m] - r.P[i][m]) * k; }); }
  for (const key in v.N) { const r = v.N[key], a = o.rna[key] ? o.rna[key].on : 0; r.a += (a - r.a) * (f ? 1 : k * .8); if (r.a < .01 && !a) r.a = 0; } }
/* точка ломаной на доле пути u */
function along(g, u) { let T = 0; const L = g.slice(1).map((p, i) => { const l = len(sub(p, g[i])); T += l; return l; }); let s = u * T, i = 0; while (i < L.length - 1 && s > L[i]) s -= L[i++]; return lerp3(g[i], g[i + 1], clamp(s / (L[i] || 1))); }
function particles(v, t) { const L = [], amp = still() ? 0 : 1;
  for (const key in v.D) { const d = v.D[key], o = d.t, n = d.a.length, ty = o.e ? T_E : T_P; for (let i = 0; i < n; i++) { const a = d.a[i]; if (a < .02) continue; let p, r = o.r * a;
      if (o.f) { const F = typeof o.f[0][0] === 'number' ? [o.f] : o.f, g = F[i % F.length], m = Math.ceil(n / F.length), u = (t * (o.sp || .2) + (i / F.length | 0) / m + (i % F.length) * .13 + .06) % 1; p = g.length > 2 ? along(g, u) : lerp3(g[0], g[1], u); if (o.bend) { const s = 4 * u * (1 - u); p = [p[0] + o.bend[0] * s, p[1] + o.bend[1] * s, p[2]]; } p = add(p, [.035 * Math.sin(i * 3.1 + t), .035 * Math.cos(i * 2.3 + t * .9), .03 * Math.sin(i)]); r *= sstep(0, .1, u) * (1 - sstep(.9, 1, u)); }
      else { const j = o.j, w = o.hop ? 1.5 : 1; p = d.q[i]; if (j) p = [p[0] + amp * j * Math.sin(t * w * (.9 + (i % 5) * .13) + i * 2.4), p[1] + amp * j * Math.sin(t * w * (.8 + (i % 7) * .1) + i * 1.7), p[2] + amp * j * .7 * Math.sin(t * w * (.7 + (i % 3) * .2) + i)]; }
      if (r > .004) L.push([p[0], p[1], p[2], r, o.c, 0, ty, 110]); } }
  for (const key in v.N) { const r = v.N[key]; if (r.a < .02) continue; const Q = spline(r.P, 5), w = r.t.w * (r.t.op ? .6 + .4 * r.t.op : 1); let m = 0, T = 0; for (let i = 1; i < Q.length; i++) T += len(sub(Q[i], Q[i - 1])); const stp = w * 1.25, end = T * r.a; let i = 1, acc = 0; for (let s = 0; s <= end && m < 90; s += stp, m++) { while (i < Q.length - 1 && acc + len(sub(Q[i], Q[i - 1])) < s) { acc += len(sub(Q[i], Q[i - 1])); i++; } const g = len(sub(Q[i], Q[i - 1])) || 1, p = lerp3(Q[i - 1], Q[i], clamp((s - acc) / g)), y = amp * .018 * Math.sin(t * 1.3 + s * 6 + key.length); L.push([p[0], p[1] + y, p[2] + y * .7, w, r.t.c, 0, T_P, 60]); } }
  return L; }
function resize() { const r = q$('.c3-cv').getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width < 700 ? 1.6 : 1.75) * qual; E.size(r.width * dpr, r.height * dpr); }
function wake() { poke = performance.now(); }
function loop() { if (on && !raf && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(ms) { raf = 0; if (!on || !vis || document.hidden) return; raf = requestAnimationFrame(frame); calm = !window.__fixed && !fly && !drag.on && ms - poke > 1500; if (calm && ms - last < 28) return; const dt = clamp((ms - last) / 1000 || .016, .001, .05); last = ms; now += RM.matches ? 0 : dt; draw(dt); }
function draw(dt) { if (!W) return; age += dt; resize(); stepCam(dt); const n = split ? 2 : 1, rb = rbc(now); for (let i = 0; i < n; i++) { const v = V[i]; smooth(v, dt); v.balls = particles(v, now); v.discs = rb; }
  E.render(W, cam, now, TH[theme], V.slice(0, n).map(v => ({ fx: v.fx, st: v.st, balls: v.balls, discs: v.discs, dim: v.dm })), split); place(); if (!frames++) q$('.c3-load').hidden = true;
  if (window.__fixed || calm) return; perf = perf * .92 + dt * 1000 * .08; if (frames % 24) return; const lo = Math.max(.55, .72 / Math.min(devicePixelRatio || 1, 1.75));
  if (perf > (capped ? 38 : 27)) { slowAt = now; if (!ref) ref = [qual, perf]; if (qual > lo) qual = Math.max(lo, qual - .12); else if (!capped && perf < 38 && perf > ref[1] * .9) { capped = true; qual = ref[0]; } else { E.lite = true; if (perf > 45 && ++slowN === 6) hint('Сцена идёт медленно? Есть плоский рисунок — кнопка внизу сцены.', 7000); } } else if (ref = null, perf < (capped ? 35 : 19) && now - slowAt > 6) { if (E.lite) E.lite = false; else if (qual < 1) qual = Math.min(1, qual + .06); slowAt = now - 4; } }

/* ---------- проекция ---------- */
const tnf = Math.tan(cam.fov / 2);
function proj(p, i) { const m = E.VP, r = E.rc; if (!m) return [0, 0, -1, 0]; const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], ww = split === 1 ? r.width / 2 : r.width, hh = split === 2 ? r.height / 2 : r.height; return [(x / w * .5 + .5) * ww + (split === 1 ? i * ww : 0), (.5 - y / w * .5) * hh + (split === 2 ? i * hh : 0), w, hh / 2 / (w * tnf)]; }
/* место тела сейчас, с учётом движения */
function spot(v, p) { if (typeof p !== 'string') return { p, r: 0 }; const b = v.l.K[p], j = b.id * 4, q = v.st.pos; return { p: [q[j], q[j + 1], q[j + 2]], r: (b.r || .2) * q[j + 3] }; }

/* ---------- стрелки: те же цвета и формы, что в условных обозначениях страницы ---------- */
const AK = { cat: ['#1D4ED8', 2.6, '', 'tri'], act: ['#475569', 2.4, '', 'tri'], inf: ['#475569', 2.4, '', 'tri'], inh: ['#B91C1C', 2.6, '7 5', 'bar'], mv: ['#7C3AED', 2.4, '7 5', 'tri'], ca: ['#EA580C', 2.6, '', 'tri'], con: ['#334155', 2, '5 4', ''], ex: ['#0F766E', 2, '', 'tri'] };
function setArrows(n) { arrows = []; const g = [q$('.c3-g0'), q$('.c3-g1')]; g.forEach(e => { e.innerHTML = ''; }); for (let i = 0; i < n; i++) { const o = V[i].out; if (!o) continue; o.ar.forEach(a => { const [c, w, d, h] = AK[a.kind], col = a.c || c, op = a.op == null ? 1 : a.op; const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.setAttribute('class', 'k-' + a.kind); e.innerHTML = `<path class="hl" stroke-width="${w + 4}"/><path class="ln" stroke="${col}" stroke-width="${w}"${d ? ` stroke-dasharray="${d}"` : ''}/>` + (h === 'tri' ? `<path class="hd" fill="${col}"/>` : h === 'bar' ? `<path class="br" stroke="${col}" stroke-width="${w + .8}"/>` : '') + (a.kind === 'cat' && !a.np ? '<circle class="pd" r="4.6" fill="#E11D48"/>' : ''); g[i].append(e); arrows.push({ a, i, e, op, tri: h, L: [...e.children] }); }); } }
/* стрелка через пору ядра: два плавных участка, в поре — вдоль её канала */
function gated(a, e, op, L, A, Z, p, z, i) { const f = v => v.toFixed(1), V0 = proj(a.v.p, i), V1 = proj(add(a.v.p, mul(a.v.n, .3)), i), l = Math.hypot(V1[0] - V0[0], V1[1] - V0[1]) || 1, t = [(V1[0] - V0[0]) / l, (V1[1] - V0[1]) / l], P = (q, k) => [V0[0] + t[0] * k, V0[1] + t[1] * k], d1 = Math.hypot(V0[0] - p[0], V0[1] - p[1]), d2 = Math.hypot(z[0] - V0[0], z[1] - V0[1]), c2 = P(0, -Math.min(d1 * .45, V0[3])), c3 = P(0, Math.min(d2 * .45, V0[3])), tr = (s, r, x, y) => { const m = Math.hypot(x - s[0], y - s[1]) || 1, k = Math.min(r, m * .42) / m; return [s[0] + (x - s[0]) * k, s[1] + (y - s[1]) * k]; };
  const s0 = tr(p, A.r * p[3] + (A.r ? 2 : 0), c2[0], c2[1]), s1 = tr(z, Z.r * z[3] + (Z.r ? 3 : 0), c3[0], c3[1]), m = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)], c1 = m(s0, c2, .4), c4 = m(s1, c3, .4), dl = Math.hypot(c4[0] - s1[0], c4[1] - s1[1]) || 1, ux = (s1[0] - c4[0]) / dl, uy = (s1[1] - c4[1]) / dl, en = [s1[0] - ux * 7, s1[1] - uy * 7], q = v => f(v[0]) + ',' + f(v[1]), dd = `M${q(s0)} C${q(c1)} ${q(c2)} ${q(V0)} C${q(c3)} ${q(c4)} ${q(en)}`;
  e.style.opacity = op; L[0].setAttribute('d', dd); L[1].setAttribute('d', dd); L[2].setAttribute('d', `M${f(s1[0])},${f(s1[1])} L${f(s1[0] - ux * 11 - uy * 5.2)},${f(s1[1] - uy * 11 + ux * 5.2)} L${f(s1[0] - ux * 11 + uy * 5.2)},${f(s1[1] - uy * 11 - ux * 5.2)} Z`); }
const OB = []; function drawArrows() { OB.length = 0; const f = v => v.toFixed(1), hide = fly && fly.k < .7;
  arrows.forEach(({ a, i, e, op, tri, L }) => { const v = V[i], A = spot(v, a.A), Z = spot(v, a.Z), p = proj(A.p, i), z = proj(Z.p, i); if (hide || p[2] <= 0 || z[2] <= 0) { e.style.opacity = 0; return; }
    if (a.v) { gated(a, e, op, L, A, Z, p, z, i, hide); return; }
    const md = add(lerp3(A.p, Z.p, .5), [a.b[0], a.b[1], 0]), c = proj(md, i), cx = 2 * c[0] - (p[0] + z[0]) / 2, cy = 2 * c[1] - (p[1] + z[1]) / 2, tr = (s, r, x, y) => { const l = Math.hypot(x - s[0], y - s[1]) || 1, k = Math.min(r, l * .42) / l; return [s[0] + (x - s[0]) * k, s[1] + (y - s[1]) * k]; };
    const s0 = tr(p, A.r * p[3] + (A.r ? 2 : 0), cx, cy), hd = tri === 'tri' ? 9 : tri === 'bar' ? 5 : 0, s1 = tr(z, Z.r * z[3] + (Z.r ? 3 : 0), cx, cy), dl = Math.hypot(cx - s1[0], cy - s1[1]) || 1, ux = (s1[0] - cx) / dl, uy = (s1[1] - cy) / dl, en = [s1[0] - ux * hd * .8, s1[1] - uy * hd * .8]; if (a.ob) OB.push(...[0, .5, 1].map(u => ({ x: mix(s0[0], en[0], u), y: mix(s0[1], en[1], u), w: Math.abs(en[0] - s0[0]) / 5 + 4, h: 7 })));
    const dd = `M${f(s0[0])},${f(s0[1])} Q${f(cx)},${f(cy)} ${f(en[0])},${f(en[1])}`; e.style.opacity = op; L[0].setAttribute('d', dd); L[1].setAttribute('d', dd); if (tri === 'tri') L[2].setAttribute('d', `M${f(s1[0])},${f(s1[1])} L${f(s1[0] - ux * 11 - uy * 5.2)},${f(s1[1] - uy * 11 + ux * 5.2)} L${f(s1[0] - ux * 11 + uy * 5.2)},${f(s1[1] - uy * 11 - ux * 5.2)} Z`); else if (tri === 'bar') L[2].setAttribute('d', `M${f(en[0] - uy * 8)},${f(en[1] + ux * 8)} L${f(en[0] + uy * 8)},${f(en[1] - ux * 8)}`);
    if (a.kind === 'cat' && !a.np) { const pd = L[L.length - 1], u = still() ? .5 : .3 + .4 * ((now * .45) % 1), w = 1 - u; pd.setAttribute('cx', w * w * s0[0] + 2 * w * u * cx + u * u * en[0]); pd.setAttribute('cy', w * w * s0[1] + 2 * w * u * cy + u * u * en[1]); } }); }

/* ---------- подписи ---------- */
const ANAT = [['синусоид (кровь)', W3(640, 14, .5)], ['эндотелий с окнами', W3(560, 58, 1.2)], ['желчный каналец', W3(82, 186, 1.5)], ['ядро', W3(500, 372, .4)], ['ЭПР', W3(640, 268, .6)], ['митохондрия', W3(232, 402, .5)], ['гликоген', W3(566, 122, .5)], ['Гольджи', W3(162, 214, .6)], ['соседний гепатоцит', W3(16, 300, 1.2)]];
function specs(n) { const L = []; if (P.k === 'over') { ORDER.forEach((id, i) => { const [x, y] = SC[id].marker; L.push({ t: String(i + 1), id: 'pin' + i, p: W3(x, y, 1.45), k: 'pin', dx: 0, dy: 0, tip: `${KIND(id)}: ${SC[id].title}`, act: () => openScenario(id), i: 0 }); }); ANAT.forEach(([t, p]) => L.push({ t, p, k: 'lo', dx: 0, dy: 20, i: 0 })); return L; }
  if (P.k !== 'mech') return L; for (let i = 0; i < n; i++) V[i].out.tags.forEach((t, j) => L.push(Object.assign({}, t, { i, j, act: t.ph != null && !P.find && t.ph !== P.ph ? () => setPh(t.ph) : null }))); if (n < 2) [['синусоид (кровь)', W3(640, 14, .5)], ['ядро', W3(500, 379, .4)], ['желчный каналец', W3(82, 186, 1.5)]].forEach(([t, p]) => L.push({ t, p, k: 'lo', dx: 0, dy: 20, i: 0 })); return L; }
function setLabels(n) { const b = q$('.c3-labs'), w = q$('.c3-wires'), nx = new Map(); q$('.c3-tip').hidden = true;
  specs(n).forEach(s => { let key = s.i + '|' + (s.id || s.t) + '|' + (s.k === 'in' ? 'in' : ''); while (nx.has(key)) key += '+'; let l = labels.get(key); labels.delete(key); const tag = s.act ? 'BUTTON' : 'SPAN'; if (l && l.el.tagName !== tag) { l.el.remove(); l.w.remove(); l = null; }
    if (!l) { const el = document.createElement(tag); if (tag === 'BUTTON') { el.type = 'button'; if (s.k !== 'pin') el.tabIndex = -1; } const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="2.8"/>'; b.append(el); w.append(g); l = { el, w: g }; el.style.opacity = 0; }
    l.s = s; l.sz = null; l.w1 = 0; l.ci = l.fp = l.no = null; l.el.className = 'c3-lb k-' + (s.k || 'ch') + (s.it ? ' it' : ''); l.el.style.setProperty('--c', s.c || 'var(--c3-soft2)'); l.el.innerHTML = s.k === 'pin' ? `<b>${es(s.t)}</b><span class="sr">${es(s.tip)}</span>` : (s.ic ? '<svg viewBox="0 0 26 14" aria-hidden="true"><g fill="#F6EBD6" stroke="#B08D57" stroke-width="1.5"><circle cx="7" cy="7" r="6"/><circle cx="19" cy="7" r="6"/></g><g fill="#6D80C0"><circle cx="7" cy="7" r="2.4"/><circle cx="19" cy="7" r="2.4"/></g></svg>' : '') + es(s.t).replace(/[^ ]*-[^ ]*/g, m => `<span class="nb">${m}</span>`); l.el.style.maxWidth = s.w ? (q$('.c3-cv').clientWidth > 560 ? s.w : Math.min(s.w, 164)) + 'px' : ''; l.el.onclick = s.act || null; if (s.k === 'pin') { l.el.onpointerenter = e => { if (e.pointerType !== 'touch') tip(s.tip, l.x, l.y - 34); }; l.el.onpointerleave = () => tip(); l.el.onfocus = () => tip(s.tip, l.x, l.y - 34); l.el.onblur = () => tip(); } nx.set(key, l); });
  labels.forEach(l => { l.el.remove(); l.w.remove(); }); labels = nx; }
function tip(t, x, y) { const e = q$('.c3-tip'); e.hidden = !t; if (!t) return; e.textContent = t; const r = E.rc; e.style.transform = `translate(${clamp(x - e.offsetWidth / 2, 6, Math.max(6, r.width - e.offsetWidth - 6)).toFixed(0)}px,${clamp(y - 10, 4, r.height - 32).toFixed(0)}px)`; }
/* рамка подписи в две строки — по ширине текста */
function snug(e) { if (e.offsetHeight > 30 && !e.style.width) { const r = document.createRange(); r.selectNodeContents(e); const L = []; for (const q of r.getClientRects()) { const m = (q.top + q.bottom) / 2, l = L.find(z => Math.abs(z.m - m) < 7); if (l) { l.a = Math.min(l.a, q.left); l.b = Math.max(l.b, q.right); } else L.push({ m, a: q.left, b: q.right }); } const w = Math.max(...L.map(l => l.b - l.a)), c = getComputedStyle(e); if (w > 20) e.style.width = Math.ceil(w + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth) + 2) + 'px'; } return [e.offsetWidth, e.offsetHeight]; }
function place() { const r = E.rc = q$('.c3-cv').getBoundingClientRect(), small = r.width < 560, hideAll = fly && fly.k < .72, B = [], F = []; drawArrows(); R.querySelectorAll('.c3-arr rect').forEach((e, i) => { const w = split === 1 ? r.width / 2 : r.width, h = split === 2 ? r.height / 2 : r.height, k = [split, w | 0, h | 0].join(); if (e.dataset.k === k) return; e.dataset.k = k; e.setAttribute('x', split === 1 ? i * w : 0); e.setAttribute('y', split === 2 ? i * h : 0); e.setAttribute('width', w); e.setAttribute('height', h); });
  const box = i => { const ww = split === 1 ? r.width / 2 : r.width, hh = split === 2 ? r.height / 2 : r.height; return [split === 1 ? i * ww : 0, split === 2 ? i * hh : 0, ww, hh]; }, bar = (s, up) => { const e = q$(s), w = e.offsetWidth / 2, h = e.offsetHeight / 2; return { x: e.offsetLeft + w, y: e.offsetTop + h, w: w + 3, h: h + 3, up }; }, Z = [bar('.c3-cap', -1), bar('.c3-zoom', 1)].concat(split ? ['.c3-sc.a', '.c3-sc.b'].map(s => { const b = bar(s, 1), hh = split === 2 ? r.height / 2 : r.height; b.up = b.y % hh > hh / 2 ? 1 : -1; return b; }) : []);
  labels.forEach(l => { const s = l.s, v = V[s.i], q0 = spot(v, s.p), q = proj(q0.p, s.i), bx = box(s.i); l.x = q[0]; l.y = q[1]; const pad = s.k === 'pin' ? 0 : 10; l.ok = q[2] > 0 && q[0] > bx[0] - pad && q[0] < bx[0] + bx[2] + pad && q[1] > bx[1] - pad && q[1] < bx[1] + bx[3] + pad; l.opt = !!(small || split) && !s.m && s.k !== 'pin' && s.k !== 'lo'; if (s.k === 'lo' && (small || split) && P.k !== 'over') l.ok = false; l.mode = '';
    if (s.k === 'in' && l.ok) { const R2 = q0.r * q[3] * 2; if (!l.w1) { l.el.classList.add('body'); l.el.style.width = ''; l.el.style.fontSize = '14px'; l.w1 = l.el.offsetWidth; } const fs = Math.min(R2 * .86 / l.w1 * 14, R2 * .42, 20), h = { l, x: q[0], y: q[1], w: l.w1 * fs / 28, h: fs * .62 }; if (fs >= 11.5 && !Z.some(z => Math.abs(z.x - h.x) < z.w + h.w && Math.abs(z.y - h.y) < z.h + h.h - 4) && q[0] - l.w1 * fs / 28 > bx[0] && q[0] + l.w1 * fs / 28 < bx[0] + bx[2] && q[1] - fs * .62 > bx[1] && q[1] + fs * .62 < bx[1] + bx[3]) { l.mode = 'body'; l.el.classList.add('body'); l.el.classList.toggle('off', !s.on); l.el.style.fontSize = fs.toFixed(1) + 'px'; F.push(h); return; } l.el.classList.remove('body', 'off'); l.el.style.fontSize = ''; l.dy = R2 / 2 + 6; }
    if (!l.ok) return; if (!l.sz || frames % 40 === 0) l.sz = s.k === 'pin' ? [36, 36] : snug(l.el); const w = l.sz[0] / 2 + 2, h = l.sz[1] / 2 + 2; if (s.k === 'pin') { B.push({ l, x: q[0], y: q[1], w, h, pin: 1 }); return; } if (s.k === 'pl' && !Z.some(z => Math.abs(z.x - q[0]) < z.w + w && Math.abs(z.y - q[1]) < z.h + h)) { l.mode = 'pl'; F.push({ l, x: q[0], y: q[1], w, h, fix: 1 }); return; }
    const k = small ? .8 : 1, dx = s.k === 'in' ? 0 : s.dx * k + (s.r ? Math.sign(s.dx) * s.r * q[3] : 0), dy = s.k === 'in' ? l.dy + h : s.dy * k, far = Math.abs(dx) > Math.abs(dy); B.push({ l, lo: s.k === 'lo', op: l.opt, x: q[0] + (far ? Math.sign(dx) * Math.max(Math.abs(dx), w + 4) : dx), y: q[1] + (!far && dy ? Math.sign(dy) * Math.max(Math.abs(dy), h + 4) : dy), w, h }); });
  const fit = b => { const bx = box(b.l.s.i), t = bx[1] + 4; b.x = clamp(b.x, bx[0] + b.w + 3, Math.max(bx[0] + b.w + 3, bx[0] + bx[2] - b.w - 3)); b.y = clamp(b.y, t + b.h, Math.max(t + b.h, bx[1] + bx[3] - b.h - 4)); }, hit = (a, b) => [a.w + b.w - Math.abs(a.x - b.x), a.h + b.h - Math.abs(a.y - b.y)];
  const A = B.filter(b => !b.lo && !b.op), O = F.concat(Z, OB), off = (a, x) => { const q = box(a.l.s.i); return x - a.w < q[0] + 2 || x + a.w > q[0] + q[2] - 2; }; A.forEach(fit);
  /* свободное место для подписи. Цена места: длина линии до предмета, закрытые предметы и чужие линии; предмет вне ядра не подписывается поверх ядра */
  const tight = split && small && (innerWidth <= 640 || dense), rest = !fly && age > 1.2, PT = B.map(b => b.l), clash = (p, L, m) => L.some(o => { const h = hit(p, o); return h[0] > m && h[1] > m; }), NU = [0, 1].map(i => proj([NC[0], NC[1], NC[2] + .4], i)), inN = (x, y, i) => Math.hypot(x - NU[i][0], y - NU[i][1]) < NR * NU[i][3];
  const cells = b => { if (b.C) return b.C; const { l, w, h } = b, i = l.s.i, q = box(i), T = PT.filter(t => t !== l && t.s.i === i), N = O.filter(o => o.x + o.w > q[0] && o.x - o.w < q[0] + q[2] && o.y + o.h > q[1] && o.y - o.h < q[1] + q[3]), out = !inN(l.x, l.y, i), C = b.C = [], sx = b.x, sy = b.y;
    for (let y = q[1] + h + 4; y <= q[1] + q[3] - h - 4; y += 6) for (let x = q[0] + w + 3; x <= q[0] + q[2] - w - 3; x += 7) { if (clash({ x, y, w, h }, N, 0)) continue; let d = Math.hypot(Math.max(0, Math.abs(l.x - x) - w), Math.max(0, Math.abs(l.y - y) - h)) * (l.s.nl ? 2.5 : 1); if (d < 1) d = 14; d += .12 * Math.hypot(x - sx, y - sy); if (out && inN(x, y, i)) d += 26; for (const t of T) if (Math.abs(t.x - x) < w + 5 && Math.abs(t.y - y) < h + 5) d += t.s.m ? 60 : 9; C.push([d, x, y]); }
    return C.sort((m, n) => m[0] - n[0]); };
  const line = (b, x, y) => { const l = b.l, ex = clamp(l.x, x - b.w, x + b.w), ey = clamp(l.y, y - b.h, y + b.h); return Math.hypot(ex - l.x, ey - l.y) > 14 ? [.2, .5, .8].map(u => [mix(l.x, ex, u), mix(l.y, ey, u)]) : []; };
  /* лучшее место подписи b при уже стоящих L: [цена, место] */
  const pick = (b, L) => { const { w, h } = b, W = L.flatMap(o => o.ln || []); let v = 1e9, best = null; for (const c of cells(b)) { if (c[0] >= v) break; const x = c[1], y = c[2]; if (clash({ x, y, w, h }, L, 0)) continue; let d = c[0]; for (const q of W) if (Math.abs(q[0] - x) < w && Math.abs(q[1] - y) < h) d += 9; if (d >= v) continue; for (const q of line(b, x, y)) for (const o of L) if (Math.abs(q[0] - o.x) < o.w && Math.abs(q[1] - o.y) < o.h) d += 12; if (d < v) { v = d; best = c; } } return best && [v, best]; };
  const stand = (b, r) => { b.v = r[0]; b.x = r[1][1]; b.y = r[1][2]; b.ln = line(b, b.x, b.y); }, own = b => !A.some(o => o.l.s.i !== b.l.s.i && o.l.s.t === b.l.s.t) && !F.some(o => o.l && o.l.s.i !== b.l.s.i && o.l.s.t === b.l.s.t), twin = (b, L) => L.find(o => o !== b && o.l.s.i !== b.l.s.i && o.l.s.t === b.l.s.t);
  const save = b => { b.l.fp = [b.x - b.l.x, b.y - b.l.y]; b.l.fr = rest; }, keep = b => { b.x = b.l.x + b.l.fp[0]; b.y = b.l.y + b.l.fp[1]; fit(b); };
  /* расстановка в одной половине: по очереди; кому не хватило места — раньше других; затем подписи сдвигаются и меняются местами, пока линии укорачиваются */
  const lay = (H, quick) => { const t0 = performance.now(), go = L => { const S = [], no = []; L.forEach(b => { const r = pick(b, S); if (r) { stand(b, r); S.push(b); } else no.push(b); }); return [S, no]; }, bill = N => N.reduce((n, b) => n + (b.own ? 3 : 1), 0); let L = H, R = go(L), P0 = R[0].map(b => [b, b.x, b.y, b.v, b.ln]), bad = R[1], no = R[1];
    for (let t = 0; t < 4 && no.length; t++) { L = no.concat(L.filter(b => !no.includes(b))); [R, no] = go(L); if (bill(no) < bill(bad)) { bad = no; P0 = R.map(b => [b, b.x, b.y, b.v, b.ln]); } } P0.forEach(([b, x, y, v, ln]) => { Object.assign(b, { x, y, v, ln }); }); const S = P0.map(z => z[0]); if (quick) return [S, bad];
    const worth = (b, L) => { const c = cells(b).find(c => c[1] === b.x && c[2] === b.y), W = L.flatMap(o => o.ln || []); let d = c ? c[0] : 1e4; for (const q of W) if (Math.abs(q[0] - b.x) < b.w && Math.abs(q[1] - b.y) < b.h) d += 9; for (const q of b.ln) for (const o of L) if (Math.abs(q[0] - o.x) < o.w && Math.abs(q[1] - o.y) < o.h) d += 12; return d; }, late = () => performance.now() - t0 > 14;
    for (let t = 0, mv = true; t < 5 && mv && !late(); t++) { mv = false; for (const b of S) { const L1 = S.filter(o => o !== b), v = worth(b, L1), r = pick(b, L1); if (r && r[0] < v - 1) { stand(b, r); mv = true; } }
      for (let i = 0; i < S.length && !late(); i++) for (let j = i + 1; j < S.length; j++) { const a = S[i], b = S[j], L2 = S.filter(o => o !== a && o !== b), was = [a, b].map(z => [z, z.x, z.y, z.v, z.ln]), v = worth(a, L2.concat(b)) + worth(b, L2); if (v < 24) continue; let top = v - 1, win = null; for (const [m, n] of [[a, b], [b, a]]) { const r = pick(m, L2); if (!r || r[0] >= top) continue; stand(m, r); const q = pick(n, L2.concat(m)); if (q && r[0] + q[0] < top) { top = r[0] + q[0]; win = [[m, r], [n, q]]; } } was.forEach(([z, x, y, v0, ln]) => { Object.assign(z, { x, y, v: v0, ln }); }); if (win) { win.forEach(([z, r]) => stand(z, r)); mv = true; } } }
    return [S, bad]; };
  /* сравнение на телефоне и в тесной сцене: каждая половина раскладывается отдельно, сначала подписи, которыми половины различаются. Общая подпись есть в обеих половинах или ни в одной, иначе она выглядела бы отличием */
  if (tight) { const key = [rest, cam.yaw.toFixed(1), cam.pitch.toFixed(1), cam.d.toFixed(1), r.width | 0, r.height | 0].join(), start = A.map(b => [b.x, b.y]), D = A.filter(b => b.l.no !== key); let ok = D.every(b => b.l.fp && (b.l.fr || !rest)); A.forEach(b => { b.own = own(b); });
    if (ok) { D.forEach(keep); ok = !D.some((b, i) => clash(b, O, 3) || D.some((o, j) => j > i && clash(b, [o], 3))); if (!ok) A.forEach((b, i) => { [b.x, b.y] = start[i]; }); }
    if (!ok) { const no = [], rank = b => (b.own ? 2 : 0) + (b.l.s.nl ? 1 : 0), Q = box(1), P1 = box(0); for (const i of [0, 1]) { const H = A.filter(b => b.l.s.i === i).sort((a, b) => rank(b) - rank(a)); if (i) H.forEach(b => { const o = twin(b, A); if (o && !no.includes(o)) { b.x = o.x - P1[0] + Q[0]; b.y = o.y - P1[1] + Q[1]; } }); no.push(...lay(H, !!fly || drag.on)[1]); }
      no.slice().forEach(b => { const o = twin(b, A); if (o && !no.includes(o)) no.push(o); }); A.forEach(b => { b.l.no = no.includes(b) ? key : null; if (!b.l.no) save(b); }); }
    A.forEach(b => { if (b.l.no === key) b.l.ok = false; }); A.splice(0, A.length, ...A.filter(b => b.l.ok)); }
  else for (let n = 0; n < 18; n++) { let mv = false; for (let i = 0; i < A.length; i++) { const a = A[i]; for (const b of O) { const [ox, oy] = hit(a, b); if (ox <= 0 || oy <= 0) continue; mv = true; if (b.up) a.y -= oy * b.up; else if (oy <= ox || off(a, a.x + (a.x < b.x ? -ox : ox))) a.y += (a.y < b.y ? -1 : 1) * oy; else a.x += (a.x < b.x ? -1 : 1) * ox; } for (let j = i + 1; j < A.length; j++) { const b = A[j], [ox, oy] = hit(a, b); if (ox <= 0 || oy <= 0) continue; mv = true; if (oy <= ox || off(a, a.x + (a.x < b.x ? -ox : ox) / 2) || off(b, b.x + (a.x < b.x ? ox : -ox) / 2)) { const s = a.y < b.y || a.y === b.y ? 1 : -1; a.y -= s * oy / 2; b.y += s * oy / 2; } else { const s = a.x < b.x ? 1 : -1; a.x -= s * ox / 2; b.x += s * ox / 2; } } } A.forEach(fit); if (!mv) break; }
  /* если раздвинуть не удалось, подпись переходит на ближайшее свободное место */
  if (!tight && P.k === 'mech') { const Q = O.slice(), bad = []; A.forEach(b => { if (b.l.fp || clash(b, Q, 1)) bad.push(b); else Q.push(b); }); bad.sort((a, b) => b.w * b.h - a.w * a.h).forEach(b => { const x0 = b.x, y0 = b.y; if (b.l.fp && (b.l.fr || !rest)) { keep(b); if (!clash(b, Q, 3)) { Q.push(b); return; } b.x = x0; b.y = y0; } b.l.fp = null; const L = Q.filter(o => !O.includes(o)), k = pick(b, L); if (k) { stand(b, k); save(b); } else if (split) dense = true; Q.push(b); }); }
  /* предмет закрыт шапкой или кнопками, а свободного места для подписи нет — подпись не показывается */
  for (let i = A.length - 1; i >= 0; i--) { const a = A[i], l = a.l; if (Z.some(z => Math.abs(z.x - l.x) < z.w && Math.abs(z.y - l.y) < z.h) && O.concat(A).some(b => { if (b === a) return false; const h = hit(a, b); return h[0] > 1 && h[1] > 1; })) { l.ok = false; A.splice(i, 1); } }
  /* на узкой сцене и в сравнении остальные подписи встают только на свободное место рядом со своим предметом */
  const pt = A.map(b => ({ x: b.l.x, y: b.l.y, w: 5, h: 5 })), OP = B.filter(b => b.op); OP.forEach(b => { const l = b.l, q = box(l.s.i), g = (l.s.k === 'in' ? l.dy - 4 : 9), C = [[b.x - l.x, b.y - l.y], [0, g + b.h], [0, -g - b.h], [g + b.w, 0], [-g - b.w, 0], [g + b.w * .7, g + b.h], [-g - b.w * .7, g + b.h]], ok = (c, m) => { const p = { x: l.x + c[0], y: l.y + c[1], w: b.w + m, h: b.h + m }; return p.x - p.w > q[0] && p.x + p.w < q[0] + q[2] && p.y - p.h > q[1] && p.y + p.h < q[1] + q[3] && !O.concat(A, pt).some(a => { const h = hit(p, a); return h[0] > 0 && h[1] > 0; }); };
    if (l.ci == null || l.ci < 0 || !ok(C[l.ci], 0)) l.ci = C.findIndex(c => ok(c, 3)); if (l.ci < 0) { l.ok = false; return; } b.x = l.x + C[l.ci][0]; b.y = l.y + C[l.ci][1]; A.push(b); });
  if (tight) OP.forEach(b => { const o = twin(b, OP); if (o && b.l.ok !== o.l.ok) { b.l.ok = o.l.ok = false; [b, o].forEach(z => { const i = A.indexOf(z); if (i >= 0) A.splice(i, 1); }); } });
  B.filter(b => b.lo).forEach(b => { fit(b); if (O.concat(A).some(a => { const h = hit(a, b); return h[0] > 0 && h[1] > 0; }) || Math.hypot(b.x - b.l.x, b.y - b.l.y) > 60) b.l.ok = false; else A.push(b); });
  const pos = new Map(); A.concat(F).forEach(b => pos.set(b.l, b));
  labels.forEach(l => { const b = pos.get(l), o = b && l.ok && !hideAll ? 1 : 0; l.el.style.opacity = o; l.el.style.visibility = o ? '' : 'hidden'; if (!b) { l.w.style.opacity = 0; l.sx = null; return; } const f = l.mode || still() || l.sx == null ? 1 : .28; l.sx = l.sx == null ? b.x : l.sx + (b.x - l.sx) * f; l.sy = l.sy == null || f === 1 ? b.y : l.sy + (b.y - l.sy) * f; l.el.style.transform = `translate(${l.sx.toFixed(1)}px,${l.sy.toFixed(1)}px) translate(-50%,-50%)`;
    if (l.mode || l.s.k === 'sm' || l.s.k === 'lo') { l.w.style.opacity = 0; return; } const ex = clamp(l.x, l.sx - b.w + 3, l.sx + b.w - 3), ey = clamp(l.y, l.sy - b.h + 3, l.sy + b.h - 3), far = Math.hypot(ex - l.x, ey - l.y); l.w.style.opacity = o && far > (l.s.nl ? 24 : 8) ? 1 : 0; l.w.firstChild.setAttribute('d', `M${ex.toFixed(1)},${ey.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)}`); l.w.lastChild.setAttribute('cx', l.x); l.w.lastChild.setAttribute('cy', l.y); }); }
let hintT = 0; function hint(t, ms = 2600) { const h = q$('.c3-hint'); if (!h) return; h.textContent = t; h.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { h.hidden = true; }, ms); }

/* ---------- указатель ---------- */
const at = e => { const r = q$('.c3-cv').getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
function partAt(x, y) { const id = E.pick(x, y); if (!id) return [0, null]; if (id < ID0) return [id, NAMES[id] ? { tip: NAMES[id], ph: null } : null]; const l = W.l, b = l && l.L.find(z => z.id === id); return [id, b ? { tip: b.tip, ph: P.find ? null : b.ph } : null]; }
let hvT = 0, tipT = 0; function hoverAt(e) { if (e.pointerType === 'touch' || performance.now() - hvT < 70) return; hvT = performance.now(); const [x, y, r] = at(e), [id, o] = partAt(x, y), h = o ? id : 0; if (h !== hover) wake(); hover = h; q$('.c3-cv').style.cursor = o && o.ph != null && o.ph !== P.ph ? 'pointer' : 'grab'; if (o) tip(o.tip, x * r.width, y * r.height - 26); else tip(); }
function bind(o) { const c = q$('.c3-cv'), L = (t, e, f, p) => t.addEventListener(e, f, Object.assign({}, o, p));
  L(c, 'pointerdown', e => { c.setPointerCapture(e.pointerId); drag.p[e.pointerId] = [e.clientX, e.clientY]; drag.on = true; drag.mv = 0; drag.pan = e.button === 2 || e.shiftKey; warm = true; wake(); });
  L(c, 'pointermove', e => { const q = drag.p[e.pointerId]; if (!q) return hoverAt(e); wake(); tip(); const k = Object.keys(drag.p); if (k.length === 2) { const z = drag.p[k.find(x => +x !== e.pointerId)], d0 = Math.hypot(q[0] - z[0], q[1] - z[1]), d1 = Math.hypot(e.clientX - z[0], e.clientY - z[1]); drag.mv = 99; zoom(d0 / Math.max(20, d1)); pan((e.clientX - q[0]) * .5, (e.clientY - q[1]) * .5); } else { const dx = e.clientX - q[0], dy = e.clientY - q[1]; drag.mv += Math.abs(dx) + Math.abs(dy); if (drag.mv > 4) { fly = null; if (drag.pan) pan(dx, dy); else turn(-dx * .006, dy * .005); } } drag.p[e.pointerId] = [e.clientX, e.clientY]; });
  const up = e => { const was = drag.p[e.pointerId]; delete drag.p[e.pointerId]; if (!Object.keys(drag.p).length) drag.on = false; if (was && drag.mv <= (e.pointerType === 'touch' ? 12 : 4) && e.type === 'pointerup') { const [x, y, r] = at(e), [id, b] = partAt(x, y); if (!b) { tip(); return; } if (b.ph != null && b.ph !== P.ph && e.pointerType !== 'touch') { setPh(b.ph); return; } if (e.pointerType === 'touch') { hover = id; tip(b.tip, x * r.width, y * r.height - 34); clearTimeout(tipT); tipT = setTimeout(() => { hover = 0; if (on) tip(); }, 1900); } } };
  L(c, 'pointerup', up); L(c, 'pointercancel', up); L(c, 'contextmenu', e => e.preventDefault()); L(c, 'pointerleave', () => { hover = 0; tip(); }); L(q$('.c3-stage'), 'pointerleave', () => { if (!drag.on) warm = false; });
  L(c, 'wheel', e => { if (!full && !warm && !e.ctrlKey && !e.metaKey) { if (document.scrollingElement.scrollHeight > innerHeight + 4) hint('Чтобы приближать колесом, нажмите на сцену'); return; } e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * (e.ctrlKey ? .008 : .0028))); }, { passive: false });
  /* стрелки без Shift остаются за страницей: ими листают этапы */
  L(c, 'keydown', e => { const k = e.shiftKey && { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); fly = null; wake(); turn(k[0], k[1]); } if (e.key === '+' || e.key === '=') zoom(.85); if (e.key === '-') zoom(1.18); });
  L(c, 'webglcontextlost', e => { e.preventDefault(); stop3(); flat(true); });
  L(document, 'visibilitychange', loop); L(document, 'keydown', e => { if (e.key === 'Escape' && full) setFull(false); }); L(DK, 'change', readTheme); L(RM, 'change', wake); }

/* ---------- запуск и запасной вид ---------- */
function setFull(f) { full = f; R.classList.toggle('full', f); ROOT.classList.toggle('c3-lock', f); const b = q$('.c3-fs'); b.textContent = f ? '✕' : '⤢'; b.title = f ? 'Свернуть' : 'На весь экран'; b.setAttribute('aria-label', b.title); again(); }
function again() { wake(); labels.forEach(l => { l.sz = null; l.w1 = 0; l.sx = null; l.el.style.width = ''; }); if (P && W) { if (P.caps) set(0, false); else view(0); } }
const HTML = '<section class="c3-stage" aria-label="Объёмная клетка"><canvas class="c3-cv" tabindex="0" role="img" aria-label="Объёмная клетка печени"></canvas><svg class="c3-wires" aria-hidden="true"></svg><svg class="c3-arr" aria-hidden="true"><defs><clipPath id="c3ka"><rect/></clipPath><clipPath id="c3kb"><rect/></clipPath></defs><g class="c3-g0" clip-path="url(#c3ka)"></g><g class="c3-g1" clip-path="url(#c3kb)"></g></svg><div class="c3-labs"></div><div class="c3-cap"><button type="button" class="c3-pv" aria-label="Предыдущий этап" title="Предыдущий этап">◀</button><b></b><button type="button" class="c3-nx" aria-label="Следующий этап" title="Следующий этап">▶</button></div><div class="c3-sc a" aria-hidden="true"></div><div class="c3-sc b" aria-hidden="true"></div><div class="c3-veil" hidden><b>Состояние образца скрыто</b><span>выберите измерения в панели «Найти причину»</span></div><div class="c3-tip" hidden></div><div class="c3-hint" role="status" hidden></div><div class="c3-load"><p>Клетка загружается…</p></div><div class="c3-zoom"><button type="button" class="c3-fs" aria-label="На весь экран" title="На весь экран">⤢</button><button type="button" class="c3-zi" aria-label="Приблизить" title="Приблизить">+</button><button type="button" class="c3-zo" aria-label="Отдалить" title="Отдалить">−</button><button type="button" class="c3-all" aria-label="Вся клетка" title="Вся клетка">⌂</button><button type="button" class="c3-off">Показать плоский рисунок</button></div></section>';
let whole = false; function toggleAll() { whole = !whole; if (!whole) { view(1); return; } const r = q$('.c3-cv').getBoundingClientRect(), a = r.width / r.height * (split === 1 ? .5 : split === 2 ? 2 : 1), tn = Math.tan(cam.fov / 2); goto({ t: [0, 0, .6], d: Math.max(8.3 / (tn * a), 5.4 / tn), yaw: 0, pitch: .1 }, 1); }
function start() { ROOT.classList.add('c3-try', 'c3-on'); R.innerHTML = HTML; setTimeout(() => { try { build(); } catch (e) { if (!/webgl2/.test(e.message)) console.error(e); stop3(); flat(false); } }, 40); }
function build() { ac = new AbortController(); const o = { signal: ac.signal }; V = [newView(), newView()]; lays = {}; W = P = null; qual = 1; perf = 16; slowN = 0; frames = 0; ref = null; capped = false; full = false; split = 0; labels = new Map(); drag = { on: false, p: {}, mv: 0, pan: false };
  E = new Engine(q$('.c3-cv')); E.rc = q$('.c3-cv').getBoundingClientRect(); base = { mesh: E.mesh(buildHep()) }; base.world = { mesh: base.mesh, R: 12, sway: .012 }; readTheme(); resize(); bind(o); on = true;
  q$('.c3-zi').onclick = () => zoom(.8); q$('.c3-zo').onclick = () => zoom(1.25); q$('.c3-fs').onclick = () => setFull(!full); q$('.c3-all').onclick = toggleAll; q$('.c3-pv').onclick = () => { stop(); setPh(P.ph - 1); }; q$('.c3-nx').onclick = () => { stop(); setPh(P.ph + 1); }; q$('.c3-off').onclick = () => { mem.set(K_VIEW, 'flat'); stop3(); flat(true); };
  new MutationObserver((_, m) => { if (!on) m.disconnect(); else readTheme(); }).observe(ROOT, { attributes: true, attributeFilter: ['data-theme'] });
  const io = new IntersectionObserver(x => { vis = x[x.length - 1].isIntersecting; if (vis) loop(); }); io.observe(q$('.c3-stage')); ac.signal.addEventListener('abort', () => io.disconnect());
  let w0 = 0, h0 = 0; const ro = new ResizeObserver(x => { const r = x[0].contentRect; if (w0 && (Math.abs(r.width - w0) > 1 || Math.abs(r.height - h0) > 40)) again(); if (Math.abs(r.width - w0) > 1 || Math.abs(r.height - h0) > 40) { w0 = r.width; h0 = r.height; } }); ro.observe(q$('.c3-stage')); ac.signal.addEventListener('abort', () => ro.disconnect());
  vis = true; sync(); if (!still()) { const d = cam.d, y = cam.yaw, p = cam.pitch; cam.d = d * 1.45; cam.yaw = y - .35; cam.pitch = p + .15; goto({ d, yaw: y, pitch: p }, 1.8); } loop(); }
function stop3() { on = false; clearTimeout(wait); if (raf) cancelAnimationFrame(raf); raf = 0; if (ac) ac.abort(); if (E) { const x = E.gl.getExtension('WEBGL_lose_context'); if (x && !E.gl.isContextLost()) x.loseContext(); E = null; } lays = {}; W = P = base = null; labels = new Map(); arrows = []; R.classList.remove('full'); ROOT.classList.remove('c3-lock'); }
function flat(offer) { ROOT.classList.remove('c3-try', 'c3-on'); R.innerHTML = offer ? '<p class="c3-alt"><button type="button">Показать объёмную клетку</button></p>' : ''; if (offer) R.querySelector('button').onclick = () => { mem.set(K_VIEW, null); start(); }; }
/* страница после каждого выбора вызывает renderScene() — сцена следует за ней */
const scene0 = window.renderScene; window.renderScene = function () { scene0(); whole = false; sync(); };
if (window.__fixed) window.C3 = { cam, sync, P: () => P, W: () => W, V: () => V, E: () => E, draw, choose, view, setFull, labels: () => labels, arrows: () => arrows, rate: () => [perf, qual], LAY, layer, Layer, step: n => { for (let i = 0; i < n; i++) draw(.05); } };
if (!window.WebGL2RenderingContext) flat(false); else if (mem.get(K_VIEW) === 'flat') flat(true); else start();
})();
