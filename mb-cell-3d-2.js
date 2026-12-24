/* mb-cell-3d-2.js — объёмная клетка раздела II курса «Молекулярная биология»: WebGL 2, без сторонних библиотек. */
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
  grid(nu, nv, fn, { c, m, wrap = false, flip = false, uv = null }) {
    const W = nu + 1, N = W * (nv + 1), P = new Array(N), Q = new Float32Array(N * 3);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P[j * W + i] = fn(i / nu, j / nv);
    const ac = (a, n) => { Q[a * 3] += n[0]; Q[a * 3 + 1] += n[1]; Q[a * 3 + 2] += n[2]; };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1, n = cross(sub(P[e], P[a]), sub(P[d], P[b])); ac(a, n); ac(b, n); ac(d, n); ac(e, n); }
    if (wrap) for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; for (let k = 0; k < 3; k++) { const s = Q[a * 3 + k] + Q[b * 3 + k]; Q[a * 3 + k] = Q[b * 3 + k] = s; } }
    const base = this.n, s = flip ? -1 : 1;
    for (let k = 0; k < N; k++) { const n = norm([Q[k * 3] * s, Q[k * 3 + 1] * s, Q[k * 3 + 2] * s]), u = (k % W) / nu, w = (k / W | 0) / nv, U = uv ? uv(u, w) : [u, w]; this.v(P[k], n, typeof c === 'function' ? c(u, w, P[k]) : c, m, U[0], U[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * W + i, b = a + 1, d = a + W, e = d + 1; this.t(a, b, e); this.t(a, e, d); }
  }
  /* оболочка с окном: эллипсоид с показателем n, окно вокруг направления dir до угла th(φ); толщина t; виден срез бислоя */
  shell({ r, n = 2, dir = [0, 0, 1], th = 0, t = .1, co, ci, id = this.id, lip = 60, seg = [64, 40], kind = 0, rimc = null, noise = 0, ns = 1, seed = 0, warp = null }) {
    const [ex, ey, ez] = frameZ(dir), thf = typeof th === 'function' ? th : () => th;
    const D = (th, ph) => { const s = Math.sin(th), a = Math.cos(ph) * s, b = Math.sin(ph) * s, c = Math.cos(th); return [ex[0] * a + ey[0] * b + ez[0] * c, ex[1] * a + ey[1] * b + ez[1] * c, ex[2] * a + ey[2] * b + ez[2] * c]; };
    const S = (th, ph, off) => { const d = D(th, ph), k = Math.pow(Math.pow(Math.abs(d[0] / r[0]), n) + Math.pow(Math.abs(d[1] / r[1]), n) + Math.pow(Math.abs(d[2] / r[2]), n), -1 / n); let p = mul(d, k);
      if (noise) p = mul(p, 1 + noise * n3(d[0] * 2.2 * ns + seed, d[1] * 2.2 * ns, d[2] * 2.2 * ns));
      if (off) { const g = norm([0, 1, 2].map(i => Math.sign(p[i]) * Math.pow(Math.abs(p[i] / r[i]), n - 1) / r[i])); p = sub(p, mul(g, off)); } return warp ? warp(p) : p; };
    const [nu, nv] = seg, F = off => (u, v) => { const ph = u * TAU, t0 = thf(ph); return S(t0 + (Math.PI - t0) * v, ph, off); };
    this.grid(nu, nv, F(0), { c: co, m: [id, T_L, lip, 0], wrap: true, flip: true });
    if (ci) this.grid(nu, nv, F(t), { c: ci, m: [id, T_L, lip, Math.max(...r) > 3 ? 1 : 0], wrap: true, flip: false });
    if (ci && thf(0) > .001) { let L = 0, pr = null; const nr = nu * 2, A = [], B = [], NN = [], U = []; for (let i = 0; i <= nr; i++) { const ph = i / nr * TAU, t0 = thf(ph), a = S(t0, ph, 0), b = S(t0, ph, t), q = S(t0 + .03, ph, 0); if (pr) L += len(sub(a, pr)); pr = a; A.push(a); B.push(b); NN.push(norm(sub(a, q))); U.push(L / t); }
      const k = Math.round(L / t / .36) * .36 / (L / t), bs = this.n; for (let i = 0; i <= nr; i++) { this.v(A[i], NN[i], rimc || co, [id, T_R, kind, 0], U[i] * k, 0); this.v(B[i], NN[i], rimc || co, [id, T_R, kind, 0], U[i] * k, 1); }
      for (let i = 0; i < nr; i++) { const a = bs + i * 2; this.t(a, a + 1, a + 3); this.t(a, a + 3, a + 2); } }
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
    const R = Math.min(S.R || 13, Math.max(6.5, cam.d * .75)), LV = look(add(cam.t, mul(this.light, 40)), cam.t), NM = m4mul(orthoM(R, 1, 80), LV); us(this.pG); const u = this.pG.u; const redo = S !== this.sS || (this.fr = (this.fr | 0) + 1) % (this.lite ? 6 : 2) === 0; if (redo) { this.sS = S; this.SM = NM; } const SM = this.SM; gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sF); gl.viewport(0, 0, this.SZ, this.SZ); if (redo) gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.uVP, false, SM); gl.uniform1f(u.uShadow, 1); gl.uniform1f(u.uDim, 0); gl.uniform1f(u.uTrail, 0); if (redo) this.geom(this.pG, S, views[0].fx, views[0].st, views[0].balls, views[0].discs, false);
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
/* Гепатоцит раздела II: та же клетка и те же координаты, что у плоского рисунка (860 × 560). Крупнее митохондрии и лизосомы — здесь идут механизмы раздела;
   органеллы, на месте которых механизм показывает увеличенную, имеют свои номера и на это время скрываются. */
const X3 = x => (x - 430) / 50, Y3 = y => (280 - y) / 50, W3 = (x, y, z = 1.3) => [X3(x), Y3(y), z];
const B = { pm: 1, end: 3, nb: 4, can: 5, tj: 6, nuc: 7, chr: 8, nol: 9, rer: 10, ser: 11, mit: 12, gly: 13, lys: 14, gol: 15, crowd: 17, rbc: 19, mitC: 18, mitT: 2, mitL: 16, mitR: 20, lysR: 21, lysL: 22, glyL: 23, mitU: 24 };
const NAMES = { 1: 'мембрана гепатоцита', 3: 'эндотелий синусоида', 4: 'соседний гепатоцит', 5: 'желчный каналец', 6: 'плотный контакт', 7: 'ядерная оболочка', 8: 'хроматин', 9: 'ядрышко', 10: 'шероховатый ЭПР', 11: 'гладкий ЭПР', 12: 'митохондрия', 18: 'митохондрия', 2: 'митохондрия', 16: 'митохондрия', 20: 'митохондрия', 24: 'митохондрия', 13: 'гликоген', 23: 'гликоген', 21: 'лизосома', 22: 'лизосома', 15: 'Гольджи', 19: 'эритроцит' };
const CR = [7.4, 3.8, 3.5], CUT = 1.35, NC = [1.4, -.1, -.75], NR = 2;
const side = y => 1 - .19 * Math.pow(Math.min(1, Math.abs(y) / CR[1]), 1.35);
/* окно оболочки по плоскости z = zc: ровный срез, виден бислой */
const flatCut = (r, n, zc) => ph => { const c = Math.abs(Math.cos(ph) / r[0]), s = Math.abs(Math.sin(ph) / r[1]); return Math.atan2(Math.pow(1 - Math.pow(Math.abs(zc / r[2]), n), 1 / n) / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n), zc); };
function buildHep() {
  const g = new Geo(), R = rng(99), body = '#7FB0A4', bodyI = '#E3F1EB', warp = p => [p[0] * side(p[1]), p[1], p[2]];
  g.shell({ r: CR, n: 6, dir: [0, 0, 1], th: flatCut(CR, 6, CUT), t: .26, co: body, ci: bodyI, id: B.pm, lip: 104, seg: [190, 60], rimc: '#93C1B5', warp });
  /* микроворсинки синусоидальных поверхностей */
  for (let i = 0; i < 1150; i++) { const s = R() < .5 ? 1 : -1, x = (R() * 2 - 1) * 5.75, z = -3.3 + R() * 4.6, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / 6), 6) - Math.pow(Math.abs(z / CR[2]), 6)), 1 / 6); if (e < .55) continue; const y = s * CR[1] * e, h = .24 + R() * .14; g.tube([[x, y - s * .05, z], [x + (R() - .5) * .07, y + s * h * .5, z + (R() - .5) * .06], [x + (R() - .5) * .12, y + s * h, z]], .042, { c: '#A5CDC2', m: [B.pm, T_L, 150, 0], seg: 6, sub: 3, rf: u => 1 - .3 * u }); }
  /* синусоиды: эндотелий с окнами, ядра эндотелиоцитов */
  for (const s of [1, -1]) { g.grid(110, 26, (u, v) => { const x = mix(-19, 19, u), z = mix(-6, CUT + .1, v); return [x, s * (4.5 + .06 * Math.sin(x * .8 + s) + .05 * Math.sin(z * 1.6)), z]; }, { c: '#D98A86', m: [B.end, T_FEN, 0, 0], uv: (u, v) => [u * 95, v * 20] }); for (const x of [-11.5, 3.9 * s + .8, 12]) g.at(mat([x, s * 4.68, -1.9], rotB(0, .2, 0)), () => g.shell({ r: [1.3, .3, .9], n: 2.2, co: '#C97874', id: B.end, lip: 100, seg: [36, 20] })); }
  /* соседние гепатоциты прилежат к боковым сторонам */
  for (const s of [-1, 1]) { const nw = p => { const k = sstep(7.4, 0, s * p[0] + 7.4); return [p[0] + s * 14.98 - s * 1.42 * Math.pow(Math.min(1, Math.abs(p[1]) / CR[1]), 1.35) * k, p[1], p[2]]; }; g.shell({ r: CR, n: 6, dir: [0, 0, 1], th: flatCut(CR, 6, CUT), t: .26, co: '#9DBDB5', ci: '#E4EFEB', id: B.nb, lip: 104, seg: [130, 40], rimc: '#AECBC4', warp: nw });
    for (const [x, y, a] of [[8.9, 2.1, .4], [9.8, -.4, 1.2], [8.7, -2.4, -.3]]) Parts.mito(g, mat([s * x, y, -.4], rotB(0, 0, a * s), .4), B.nb, { open: false }); }
  /* желчные канальцы и плотные контакты */
  for (const [mx, my] of [[96, 186], [764, 374]]) { const c = [X3(mx), Y3(my), 0], s = Math.sign(c[0]), a = s * Math.sign(c[1]) * -.33; g.at(mat(c, rotB(0, 0, -a)), () => { g.grid(32, 6, (u, v) => { const q = u * TAU; return [Math.cos(q) * .27 * v, Math.sin(q) * .31 * v, CUT + .07]; }, { c: (u, v) => v < .7 ? '#EDF5DA' : '#DDEBBF', m: P0(B.can), wrap: true }); g.shell({ r: [.34, .38, 2.1], n: 2.6, dir: [0, 0, 1], th: flatCut([.34, .38, 2.1], 2.6, CUT + .22), t: .1, co: '#8DB56E', ci: '#DCEBBE', id: B.can, lip: 110, seg: [56, 40], rimc: '#A6C987' });
      for (let i = 0; i < 44; i++) { const q = R() * TAU, z = CUT + .08 + R() * .1, d = [Math.cos(q) * .25, Math.sin(q) * .29]; g.tube([[d[0], d[1], z], [d[0] * .5, d[1] * .5, z + .03]], .022, { c: '#A9CB88', m: P0(B.can), seg: 5, sub: 2 }); }
      for (const q of [-.56, .56]) for (let k = 0; k < 9; k++) g.ball([.045 * (k % 2 ? 1 : -1), q + .03 * Math.sin(k * 2), CUT + .1 - k * .24], .085, '#41516A', P0(B.tj, 120), { lv: 1 }); }); }
  /* ядро: две мембраны, поры, хроматин, ядрышко */
  const zn = .4, th = Math.acos(zn / NR); g.at(mat(NC), () => { g.shell({ r: [NR, NR, NR], th, t: .1, co: PAL.nuc, ci: '#8E9FD0', id: B.nuc, lip: 80, seg: [96, 44] }); g.shell({ r: [NR - .16, NR - .16, NR - .16], th: Math.acos(zn / (NR - .16)), t: .09, co: '#8E9FD0', ci: '#C3CBEA', id: B.nuc, lip: 80, seg: [96, 44], rimc: PAL.nuc });
    const pore = d => g.at(mat(mul(d, NR - .08), frameZ(d)), () => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; for (const q of [-.11, .11]) g.ball([Math.cos(a) * .125, Math.sin(a) * .125, q], .048, q > 0 ? '#3F5F86' : '#5C7DA6', P0(B.nuc), { lv: 1 }); } }); for (let i = 0; i < 120; i++) { const d = fib(120, i); if (d[2] > zn / NR - .16) continue; pore(d); } for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, z = zn / NR - .1, r = Math.sqrt(1 - z * z); pore([Math.cos(a) * r, Math.sin(a) * r, z]); }
    [[-.85, .6, -.8], [-.7, -.8, -.75], [.8, -.75, -.8], [.95, .45, -.9], [0, .1, -1.25]].forEach((c, k) => { let p = c.slice(), d = norm([R() - .5, R() - .5, R() - .5]); const P = [p]; for (let i = 0; i < 74; i++) { d = norm(add(mul(d, .75), [R() - .5, R() - .5, R() - .5])); let q = add(p, mul(norm(add(d, mul(sub(c, p), .3))), .19)); if (len(q) > 1.62 || q[2] > -.2) { d = norm(sub(c, p)); q = add(p, mul(d, .18)); } P.push(q); p = q; } g.tube(P, .05, { c: PAL.chr[k], m: [B.chr, T_CHR, 90, 0], seg: 7, sub: 3 }); });
    g.ball([.72, .74, -.4], .4, '#8FA0CE', P0(B.nol, 70), { lv: 3, amp: .09, fr: 2.6 }); });
  /* шероховатый ЭПР справа от ядра */
  const erf = (Rr, a0, a1, b0, b1, ph) => (u, v, w) => { const a = mix(a0, a1, u), b = mix(b0, b1, v) + .05 * Math.sin(u * 9 + ph) * v, r = Rr + w * .085 + .05 * Math.sin(a * 6 + b * 3 + ph); return add(NC, [r * Math.cos(b) * Math.cos(a), r * Math.cos(b) * Math.sin(a), r * Math.sin(b)]); };
  [[2.42, -.42, .92, -1.15, .5, 0], [2.74, -.36, .88, -1.1, .42, 2], [3.06, -.3, .84, -1.05, .36, 4]].forEach((s, i) => { const f = erf(...s); g.sheet(60, 34, f, { co: ['#7FB2D9', '#8FC0E2', '#86B9DE'][i], id: B.rer, th: .17, lip: 80 }); for (let k = 0; k < 130; k++) { const u = R(), v = Math.pow(R(), .7), w = R() < .5 ? 1 : -1; Parts.ribosome(g, f(u, v, w), sub(f(u, v, w * 1.4), f(u, v, w)), B.rer, .72); } });
  /* гладкий ЭПР: сеть трубочек слева снизу */
  const nd = []; for (let i = 0; i < 4000 && nd.length < 62; i++) { const q = [-5.3 + R() * 3.5, -2.75 + R() * 2.5, -1.7 + R() * 1.4]; if (nd.every(p => len(sub(p, q)) > .5)) nd.push(q); }
  const ed = {}; nd.forEach((p, i) => { g.ball(p, .085, '#A9D2E4', [B.ser, T_L, 130, 0], { lv: 2 }); nd.map((q, j) => [len(sub(p, q)), j]).filter(x => x[1] !== i && x[0] < .95).sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, j]) => { const k = Math.min(i, j) + '_' + Math.max(i, j); if (ed[k]) return; ed[k] = 1; g.tube([p, add(lerp3(p, nd[j], .5), [.04 * Math.sin(i), .05, .05]), nd[j]], .055, { c: '#A9D2E4', m: [B.ser, T_L, 130, 0], seg: 8, sub: 5 }); }); });
  /* митохондрии: места и наклоны плоского рисунка; [5] — у контакта с ЭПР */
  [[190, 140, -25, B.mitT], [232, 402, 15, B.mitL], [330, 432, -8, B.mitL], [612, 136, 20, B.mitU], [688, 368, 45, B.mitR], [590, 446, 5, B.mit], [160, 300, 75, B.mitL], [470, 452, -15, B.mit]].forEach(([x, y, a, id], i) => { Parts.mito(g, mat(W3(x, y, .12 * Math.sin(i * 2)), rotB(0, .12 * Math.sin(i), -a * Math.PI / 180), .5), id, { open: true, sid: id }); });
  Parts.mito(g, mat(W3(700, 214, .1), rotB(0, 0, 60 * Math.PI / 180), .5), B.mitC, { open: true });
  /* гликоген, лизосомы, Гольджи */
  [[222, 250], [262, 332], [206, 360], [642, 424], [566, 122]].forEach(([mx, my], q) => { const id = q < 3 ? B.glyL : B.gly; const c0 = W3(mx, my, .35); for (let i = 0; i < 9; i++) { const c = add(c0, [(R() - .5) * .5, (R() - .5) * .42, (R() - .5) * .4]); for (let j = 0; j < 9; j++) g.ball(add(c, mul(fib(9, j), .062)), .044, j % 2 ? '#E4C06A' : '#D2A848', P0(id), { lv: 1 }); } });
  [[178, 262, .27, B.lysL], [252, 188, .24, B.lysL], [716, 300, .27, B.lysR]].forEach(([x, y, r, id]) => g.at(mat(W3(x, y, .5)), () => lysoB(g, id, r, '#EDB24F', '#FBEBC2')));
  g.at(mat(W3(162, 214, .1), rotB(.35, .95, .1), .42), () => { for (let i = 0; i < 5; i++) { const Rr = [1.1, 1.22, 1.24, 1.15, 1][i]; g.grid(44, 22, (u, v) => { const a = u * TAU, t = v * Math.PI, q = Math.pow(Math.sin(t), .62), rr = Rr * q; return [rr * Math.cos(a), rr * Math.sin(a) * 1.1, -.62 + i * .3 + .068 * Math.cos(t) * (1 + 1.5 * Math.pow(q, 8)) + .28 * Math.pow(rr / 1.2, 2)]; }, { c: PAL.gol[i], m: [B.gol, T_L, 100, 0], wrap: true, flip: true }); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 5; g.ball([Math.cos(a) * 1.36, Math.sin(a) * 1.46, -.4 + k * .3], .1, PAL.gol[k], [B.gol, T_L, 120, 0], { lv: 2 }); } });
  /* растворимые белки цитоплазмы */
  for (let i = 0; i < 420; i++) { const p = [(R() * 2 - 1) * 6.6, (R() * 2 - 1) * 3.4, mix(-2.8, .7, R())]; if (len(sub(p, NC)) < 2.35 || Math.abs(p[0]) > 7 * side(p[1])) continue; g.ball(p, .028 + R() * .035, ['#E6D6C6', '#D9DEE8', '#C9E0D8'][i % 3], P0(B.crowd, 140), { lv: 1, amp: .2, fr: 2, seed: i }); }
  return g;
}
/* эритроциты в синусоидах: [x, y, z, r, цвет, id, тип, 0] */
const RBC = Array.from({ length: 12 }, (_, i) => ({ s: i % 2 ? 1 : -1, x0: i * 3.3, z: -3.2 + (i * 1.7) % 3.4, y: 5.55 + (i * .37) % .62, sp: .4 + (i % 3) * .06 })), rbc = t => RBC.map(c => [((c.x0 + t * c.sp) % 38) - 19, c.s * c.y, c.z, .56, '#C9453C', B.rbc, 0, 0]);
/* Слои механизмов · основа: белки как самостоятельные тела (место, размер и цвет задаёт состояние модели),
   ионы и метаболиты — частицы, РНК — подвижные нити, стрелки и подписи — поверх сцены.
   Слой рисует ровно то, что рисует плоская схема страницы при тех же уровнях 0–3. */
const LAY = {}, BASE = '#D3DAE3', ID0 = 25;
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
  constructor(def) { this.def = def; this.g = new Geo(); this.K = {}; this.L = []; def.build.call(def, this); this.def.n = this.L.length; }
  body(key, at, fn, o = {}) { const id = ID0 + this.L.length; if (id > 63) throw new Error('много тел: ' + key); fn(this.g, id); const b = Object.assign({ key, id, at, ph: null, tip: null }, o); this.K[key] = b; this.L.push(b); return b; }
  state(s, cond, ph) { const o = new Out(this); this.def.draw.call(this.def, s, cond, o, ph); return o; }
}
class Out {
  constructor(l) { this.l = l; this.b = {}; this.dots = {}; this.rna = {}; this.ar = []; this.tags = []; this.hide = {}; l.L.forEach(b => { this.b[b.id] = { p: b.at, s: 1, c: '#94A3B8', a: 0, h: 0 }; }); }
  /* тело: место, цвет c с силой a, h = 1 — скрыто */
  p(key, o = {}) { const b = this.l.K[key]; if (!b) throw new Error('нет тела ' + key); const t = this.b[b.id]; if (o.at) t.p = o.at; if (o.s != null) t.s = o.s; if (o.c) { t.c = o.c; t.a = o.a == null ? .85 : o.a; } if (o.h != null) t.h = o.h ? 1 : 0; return t.p; }
  off(...keys) { keys.forEach(k => this.p(k, { h: 1 })); }
  /* частицы: видны первые n точек; j — дрожание, f — [откуда, куда, скорость] поток */
  d(key, P, o) { this.dots[key] = Object.assign({ P, n: P.length, r: .07, c: '#EA580C', j: .04, e: 0 }, o); }
  phos(key, P, r = .072) { this.d(key, P, { r, c: '#E11D48', j: .012 }); }
  /* нить РНК: P — опорные точки, w — толщина */
  r(key, P, o = {}) { this.rna[key] = Object.assign({ P, w: .032, c: '#DC2626', on: 1 }, o); }
  /* стрелка: kind — cat | act | inf | mv | inh | ca; b — прогиб (dx, dy) в единицах сцены */
  a(kind, A, Z, o = {}) { this.ar.push(Object.assign({ kind, A, Z, b: [0, 0] }, o)); }
  /* подпись: d — сдвиг в точках экрана; k: '' | 'in' (внутри тела) | 'sm'; m — важная (видна и на телефоне) */
  t(t, p, o = {}) { this.tags.push(Object.assign({ t, p, dx: 0, dy: 0, k: '', c: null, ph: null, m: 0, nl: 0, ic: 0 }, o)); }
}
const lvl = (a, v) => a[Math.max(0, Math.min(3, v))];
/* Слои раздела II · общие формы: раскрытая митохондрия, цистерна ЭПР, лизосома, фагофор, протеасома, нити белка и РНК */
const PH_ = '#E11D48', RNA_ = '#DC2626', UB_ = '#CA8A04', IN_ = '#B91C1C', CA_ = '#EA580C', GR = '#94A3B8', SL = '#64748B', NZ = .05, LT = mixc(BASE, '#FFFFFF', .2);
/* полость с ровным срезом: срез в плоскости z = zc, виден бислой */
function sack(g, id, r, n, zc, o = {}) { g.shell({ r, n, dir: [0, 0, 1], th: flatCut(r, n, zc), t: o.t || .085, co: o.co, ci: o.ci, id, lip: o.lip || 115, seg: o.seg || [110, 36], rimc: o.rim || o.co, noise: 0, kind: o.kind || 0 }); }
const rimY = (r, n, x, z = 0) => r[1] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / r[0]), n) - Math.pow(Math.abs(z / r[2]), n)), 1 / n);
/* увеличенная митохондрия; part: 'o' — наружная мембрана, 'i' — внутренняя с кристами [x, верх|низ, длина] */
function mitoBig(g, id, rx, ry, { rz = .95, zc = .3, n = 2.5, d = .19, cr = [], part = 'oi', dy = 0 } = {}) { if (part.includes('o')) sack(g, id, [rx, ry, rz], n, zc, { co: PAL.mito, ci: PAL.mitoI, t: .075 }); if (!part.includes('i')) return;
  const q = [rx - d, ry - d, rz - .15]; sack(g, id, q, n, zc - .02, { co: PAL.mitoI, ci: '#F8E2D7', t: .075, rim: PAL.cri });
  cr.forEach(([x, s, L], i) => g.sheet(20, 14, (u, v, w) => { const z = mix(-rz * .5, zc - .04, v), y = rimY(q, n, x, z) - .06; return [x + .05 * Math.sin(u * 5 + i) + w * (.055 + .03 * Math.pow(u, 6)), s * mix(y, y - L, u), z]; }, { co: PAL.cri, id, th: .11, lip: 140, kind: 1, rimc: PAL.cri })); }
/* лизосома с окном: внутри гидролазы */
function lysoB(g, id, r, co, ci, o = {}) { g.shell({ r: [r, r, r], dir: norm(o.dir || [.06, .16, 1]), th: o.th || 1, t: o.t || Math.min(.08, r * .2), co, ci, id, lip: 120, seg: r > .5 ? [84, 40] : [44, 24], noise: .02 }); if (o.empty) return; const n = r > .5 ? 16 : 9; for (let i = 0; i < n; i++) g.ball(mul(fib(n, i), r * .55), r > .5 ? .06 : .035, i % 2 ? PAL.enz : '#D9695C', P0(id), { lv: 1, amp: .15, fr: 2, seed: i }); }
/* фагофор и аутофагосома: чаша из двух мембран */
function cup(g, id, r, th, dir, co, ci, t = .13) { g.shell({ r: [r, r, r], dir: norm(dir), th, t, co, ci, id, lip: 125, seg: [64, 32], kind: 1, noise: .015, rimc: co }); }
/* 26S-протеасома: четыре кольца 20S и две регуляторные частицы 19S; ось — вверх */
function prot26(g, id, s = 1) { g.at(mat([0, 0, 0], rotB(.16, .25, 0), s), () => { [-.27, -.09, .09, .27].forEach((y, k) => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + k * .2; g.ball([Math.cos(a) * .2, y, Math.sin(a) * .2], .118, k === 1 || k === 2 ? '#7F8DA1' : '#9AA7B8', P0(id, 120), { lv: 2, amp: .1, fr: 2, seed: i + k }); } }); for (const q of [-1, 1]) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ball([Math.cos(a) * .15, q * .45, Math.sin(a) * .15], .12, i % 2 ? '#C3CDD9' : '#D4DCE5', P0(id, 120), { lv: 2, amp: .12, fr: 2, seed: i }); } g.ball([.08, q * .62, .03], .15, '#C3CDD9', P0(id, 120), { lv: 2, amp: .14, fr: 2 }); g.ball([-.14, q * .6, .06], .12, '#D4DCE5', P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: 3 }); } }); }
/* развёрнутая цепь белка */
function strand(g, id, L = .8, a = .1, r = .038, c = '#B4806A') { g.tube(Array.from({ length: 9 }, (_, i) => [(i / 8 - .5) * L, (i % 2 ? a : -a) * (1 - .3 * Math.cos(i)), .05 * Math.sin(i * 2.1)]), r, { c, m: [id, T_ROPE, 120, 0], seg: 8, sub: 6 }); }
/* длинная АТФаза mTORC1: две половины с выступами Raptor */
function mtorc(g, id) { for (const s of [-1, 1]) [[.13, .02, 0, .19], [.32, .07, .03, .17], [.5, -.02, 0, .14], [.24, -.12, .06, .13], [.42, .16, -.05, .1]].forEach(([x, y, z, r], i) => g.ball([s * x, y, z * s], r, i % 2 ? LT : BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: i + s })); }
/* белок мембраны ЭПР: домен в просвете (сторона s), спираль, домен в цитозоле */
function sensor(g, id, s, k = 1) { g.tube([[-.24, 0, 0], [0, .01, 0], [.24, 0, 0]], .055 * k, { c: LT, m: [id, T_ROPE, 110, 0], seg: 9, sub: 5 }); g.ball([s * .31, 0, 0], .15 * k, LT, P0(id, 120), { lv: 3, amp: .15, fr: 2.2, seed: 1 }); g.ball([-s * .33, .04, 0], .15 * k, BASE, P0(id, 120), { lv: 3, amp: .15, fr: 2.2, seed: 2 }); g.ball([-s * .45, -.1, .03], .13 * k, LT, P0(id, 120), { lv: 3, amp: .15, fr: 2.2, seed: 3 }); }
/* кольцевая мтДНК */
function ringDna(g, id, r = .15) { Parts.dna(g, Array.from({ length: 37 }, (_, i) => { const a = i / 36 * TAU; return [Math.cos(a) * r, Math.sin(a) * r, .02 * Math.sin(a * 2)]; }), id, { r: .036, w: .02, pitch: .235, sub: 1, raw: true, cA: '#3D4C66', cB: '#8593AB' }); }
const wav = (x, y, z = 1.3, n = 30, a = .07, dy = 0) => Array.from({ length: 7 }, (_, i) => W3(x + n * i / 6, y + dy * i / 6, z)).map((p, i) => [p[0], p[1] + (i % 2 ? a : -a), p[2] + .05 * Math.sin(i * 1.7)]);
const nas = (x, y, z, k, l = 1) => { const p = W3(x, y, z); return [[0, 0, 0], [.03, .13, .05], [.11, .22, .1], [.07, .35, .13], [.16, .46, .15], [.12, .6, .16]].map(q => add(p, [q[0] * l + .13 * k * Math.min(1, q[1] * 3), q[1] * l * (1 - .1 * k), q[2] + .06 * k])); };
const gene = (l, key, x, y, w, ph, tip, o = {}) => l.body(key, W3(x, y, NZ), (g, id) => Pr.dna(g, id, [], [], Object.assign({ P: [[-w / 2 - .22, .1, -.2], [-w / 2, 0, 0], [0, .02, .03], [w / 2, 0, 0], [w / 2 + .22, -.1, -.2]] }, o)), { ph, tip, r: w / 2 });
const site = (l, key, x, y, w, ca, cb, ph, tip) => l.body(key, W3(x, y, NZ + .01), (g, id) => Parts.dna(g, [[-w / 2, 0, 0], [0, 0, .005], [w / 2, 0, .01]], id, { r: .092, w: .028, pitch: .42, sub: 9, cA: ca, cB: cb }), { ph, tip, r: w / 2 });
/* n точек облаком вокруг места рисунка: rx, ry — полуоси в точках рисунка */
const cloud = (n, x, y, rx, ry, z = 1.45, m = n) => Array.from({ length: n }, (_, i) => { const a = i * 2.399963, k = Math.sqrt((i + .5) / Math.max(m, 1)); return W3(x + Math.cos(a) * k * rx, y + Math.sin(a) * k * ry, z + .08 * Math.sin(i * 1.9)); });
/* поток по ломаной: точки рисунка [x, y, z?] → отрезки для частиц */
const via = L => L.slice(1).map((p, i) => [W3(L[i][0], L[i][1], L[i][2] || 1.45), W3(p[0], p[1], p[2] || 1.45)]);
const many = n => Array.from({ length: n }, () => [0, 0, 0]);
/* молекула ингибитора на своей мишени */
const block = (o, key, x, y, z = 1.6) => o.d(key, [[0, 0], [5, 3], [-5, 2], [1, -5]].map(([a, b], i) => W3(x + a, y + b, z + .03 * (i % 2))), { r: .06, c: IN_, j: .004 });
const word = v => ['нет', 'мало', 'средне', 'много'][v];
/* Слои S201–S204: питание и mTORC1, энергетический заряд, анаплероз, метаболиты и хроматин */
LAY.S201 = {
  build(l) {
    l.body('lys', W3(250, 330, .7), (g, id) => lysoB(g, id, .84, '#EDB24F', '#FBEBC2', { dir: [.04, -.1, 1], th: .92 }), { ph: 1, tip: 'лизосома', r: .84 });
    l.body('aat', W3(200, 93, 1.44), (g, id) => Pr.pore(g, id, 6, .13, .055, .56), { ph: 0, tip: 'переносчик аминокислот', r: .28 });
    l.body('ir', W3(380, 93, 1.44), (g, id) => Pr.rtk(g, id, .15), { ph: 0, tip: 'рецептор инсулина', r: .5 });
    l.body('akt', W3(380, 160), (g, id) => Pr.kin(g, id, .19), { ph: 0, tip: 'AKT', r: .24 });
    l.body('tsc', W3(380, 200), (g, id) => Pr.blob(g, id, .2, { n: 5 }), { ph: 0, tip: 'TSC2', r: .26 });
    l.body('rgl', W3(248, 285, 1.02), (g, id) => { for (let i = 0; i < 5; i++) g.ball([(i - 2) * .16, -.03 * Math.abs(i - 2), .02 * (i % 2)], .11, i % 2 ? LT : BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: i }); }, { ph: 1, tip: 'Ragulator', r: .3 });
    l.body('ra', W3(239, 273, 1.08), (g, id) => Pr.blob(g, id, .17, { n: 2 }), { ph: 1, tip: 'RagA', r: .2 });
    l.body('rc', W3(258, 273, 1.08), (g, id) => Pr.blob(g, id, .17, { n: 2 }), { ph: 1, tip: 'RagC', r: .2 });
    l.body('rh', W3(290, 344, 1.02), (g, id) => Pr.blob(g, id, .2, { n: 3 }), { ph: 2, tip: 'RHEB', r: .23 });
    l.body('mt', W3(249, 250, 1.12), (g, id) => mtorc(g, id), { ph: 1, tip: 'mTORC1', r: .36 });
    l.body('s6', W3(318, 214), (g, id) => Pr.kin(g, id, .24), { ph: 2, tip: 'S6K1', r: .3 });
    l.body('bp', W3(298, 164), (g, id) => { Pr.blob(g, id, .19, { n: 3 }); g.tube([[.16, 0, 0], [.32, .1, .03], [.46, 0, 0], [.58, .07, .02]], .032, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 7, sub: 5 }); }, { ph: 2, tip: '4E-BP1', r: .26 });
    l.body('tf', W3(350, 270), (g, id) => Pr.blob(g, id, .2, { n: 3 }), { ph: 3, tip: 'TFEB', r: .25 });
    l.body('y33', W3(350, 279), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .19, .02, .02], .13, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s }); g.ball([s * .08, -.12, .02], .12, LT, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s * 3 }); } }, { ph: 3, tip: '14-3-3', r: .24 });
    gene(l, 'clr', 491, 356, 1, 6, 'гены CLEAR (мишени TFEB)');
  },
  hide: [B.lysL, B.glyL],
  view: ph => [[140, 6, 480, 392], [180, 208, 336, 382], [196, 132, 392, 372], [196, 220, 430, 350], [180, 214, 440, 452], [196, 120, 440, 452], [300, 232, 610, 452]][ph],
  draw(s, cond, o, ph) {
    const AA = '#0F766E', IN = '#B45309', MT = '#0E7490', RG = '#0D9488', RH = '#CA8A04', S6 = '#15803D', TF = '#9D174D', aa = s.aa > 0, ins = s.ins > 0, dock = s.loc >= 2, on = dock && s.rheb >= 2 && cond !== 'torin', ry = s.rag >= 2;
    if (aa) { o.d('aa', [[150, 20], [236, 26], [320, 18], [420, 24], [186, 34]].map(([x, y]) => W3(x, y, .95)), { r: .085, c: AA, j: .1 }); o.d('aaf', many(9), { r: .06, c: AA, f: via([[200, 84, 1.5], [206, 150, 1.4], [218, 212, 1.4], [234, 264, 1.35]]), sp: .3 }); } o.t(aa ? 'аминокислоты' : 'аминокислоты: нет', W3(186, 34, .95), { c: aa ? AA : SL, dx: -50, dy: -22, m: 1, nl: !aa });
    if (ins) { o.d('ins', [[262, 40], [346, 46], [452, 42], [300, 30]].map(([x, y]) => W3(x, y, 1)), { r: .1, c: IN, j: .09 }); o.d('insb', [W3(375, 66, 1.52), W3(385, 66, 1.52)], { r: .09, c: IN }); } o.t(ins ? 'инсулин' : 'инсулин: нет', W3(346, 46, 1), { c: ins ? IN : SL, dy: -20, m: 1, nl: !ins });
    o.p('aat', { c: aa ? AA : GR, a: aa ? .8 : .2 }); o.p('ir', { c: ins ? IN : GR, a: ins ? .85 : .25 }); o.t('рецептор инсулина', W3(388, 88, 1.5), { c: ins ? IN : SL, dx: 84, ph: 0, m: 1 });
    o.p('akt', { c: IN, a: ins ? .85 : .08 }); o.p('tsc', { c: SL, a: ins ? .25 : .8 }); if (ins) { o.a('act', 'ir', 'akt', { c: IN }); o.a('inf', W3(380, 212, 1.4), 'rh', { b: [.35, -.5], c: IN }); } o.a('inh', 'akt', 'tsc', { c: ins ? IN : GR, op: ins ? 1 : .35 }); o.t('AKT ⊣ TSC2', W3(384, 180, 1.4), { c: ins ? IN : SL, dx: 62, m: 1, nl: 1 });
    o.t('лизосома', W3(250, 352, 1.35), { c: '#B45309', dy: 0, nl: 1, ph: 1, m: 1 }); const no = cond === 'ragko'; o.p('ra', { c: RG, a: ry ? .88 : .1, h: no ? 1 : 0 }); o.p('rc', { c: '#5EEAD4', a: s.rag >= 3 ? .85 : .1, h: no ? 1 : 0 }); o.t(no ? 'нет Rag' : 'Rag', W3(234, 274, 1.2), { c: no ? IN_ : ry ? RG : SL, dx: -34, dy: 2, ph: 1, m: 1 }); if (cond === 'flcn') o.t('нет FLCN: RagC/D–GTP', W3(262, 274, 1.2), { c: IN_, dx: 40, dy: 40, m: 1 });
    o.p('rh', { c: RH, a: lvl([.05, .2, .55, .9], s.rheb) }); o.t('RHEB', 'rh', { k: 'in', c: RH, on: s.rheb >= 2, ph: 2, m: 1 }); o.t(s.rheb >= 3 ? 'GTP' : s.rheb === 2 ? 'GTP/GDP' : 'GDP', W3(296, 354, 1.1), { c: RH, dx: 34, dy: 14 });
    o.p('mt', { at: dock ? W3(249, 249, 1.14) : no ? W3(264, 222) : W3(392, 430), c: MT, a: on ? .88 : .15 }); o.t('mTORC1', 'mt', { c: on ? MT : SL, dy: dock ? -24 : -26, dx: dock ? -30 : 0, ph: dock ? 1 : 4, m: 1 }); if (!dock) o.t('в цитозоле', 'mt', { c: MT, dy: 28 }); if (dock && s.rheb >= 2) o.a('act', 'rh', W3(272, 256, 1.2), { b: [.32, .1], c: RH });
    if (cond === 'torin' || cond === 'rapa') { block(o, 'inh', dock ? 240 : 384, dock ? 243 : 424); o.t(cond === 'torin' ? 'Torin1' : 'рапамицин', W3(dock ? 240 : 384, dock ? 243 : 424, 1.6), { c: IN_, dx: -58, dy: -18, m: 1 }); }
    const s6 = s.ps6k >= 2, bp = s.p4e >= 2, P = []; o.p('s6', { c: S6, a: lvl([.04, .1, .55, .88], s.ps6k) }); o.t('S6K1', 's6', { k: 'in', c: S6, on: s6, ph: 2, m: 1 }); o.p('bp', { c: S6, a: lvl([.04, .1, .5, .8], s.p4e) }); o.t('4E-BP1', 'bp', { c: bp ? S6 : SL, dy: 26, dx: 14, ph: 2, m: 1 }); if (s6) P.push(W3(330, 203, 1.55)); if (bp) P.push(W3(307, 155, 1.55));
    if (dock && s6) o.a('cat', 'mt', 's6', { c: MT }); if (dock && bp) o.a('cat', 'mt', 'bp', { c: MT, b: [-.1, .1] }); const hi = s.ps6k >= 3 && s.p4e >= 3, lo = s.ps6k <= 1 && s.p4e <= 1; o.t('синтез белка' + (hi ? ' ↑' : lo ? ' ↓' : ''), W3(298, 140, 1.4), { c: s6 || bp ? S6 : SL, dy: -14, nl: 1, m: 1 });
    const nuc = s.tfn >= 2, tp = s.ptfeb >= 2; o.p('tf', { at: nuc ? W3(486, 334, NZ + .14) : W3(350, 270), c: TF, a: .85 }); o.t('TFEB', 'tf', { c: TF, dx: 34, dy: -14, ph: nuc ? 6 : 3, m: 1 }); o.p('y33', { at: nuc ? W3(380, 300) : W3(350, 280, 1.36), c: '#D97706', a: .7, h: !nuc && tp ? 0 : 1 }); if (tp) P.push(nuc ? W3(496, 326, NZ + .36) : W3(361, 262, 1.55)); if (!nuc && tp) { o.t('14-3-3', W3(350, 286, 1.4), { c: '#B45309', dy: 26, ph: 3, m: 1 }); if (dock) o.a('cat', 'mt', 'tf', { c: MT }); } o.phos('P', P, .068);
    if (nuc && ph === 6 && cond === 'ctl') o.a('mv', W3(366, 276, 1.3), 'tf', { b: [.2, .25] }); o.t('гены CLEAR', W3(491, 358, NZ), { dy: 26, ph: 6, m: 1 });
    if (s.tgt >= 2) { for (let i = 0; i < (s.tgt >= 3 ? 5 : 3); i++) o.r('m' + i, wav(506 + (i % 3) * 32, 412 + (i / 3 | 0) * 14, 1.3, 24)); o.t('мРНК генов-мишеней', W3(550, 412, 1.3), { c: RNA_, dy: 28, m: 1 }); }
  }
};

const nucl = (o, key, n, x, y, p, c) => { const P = [], Q = []; for (let i = 0; i < n; i++) { const a = W3(x - 5, y - i * 8.4, 1.45); P.push(a); for (let k = 0; k < p; k++) Q.push(add(a, [.105 + k * .078, .012 * (k % 2 ? 1 : -1), .01])); } o.d(key, P, { r: .068, c, j: .012 }); o.d(key + 'p', Q, { r: .04, c: PH_, j: .012 }); };
LAY.S202 = {
  build(l) {
    l.body('mit', W3(342, 420, .72), (g, id) => mitoBig(g, id, 1.5, .68, { rz: .8, zc: .3, d: .13, cr: [[-.35, -1, .5], [.12, -1, .4], [.55, -1, .55], [.95, 1, .5]] }), { ph: 6, tip: 'митохондрия', r: .6 });
    l.body('am', W3(330, 250), (g, id) => { Pr.kin(g, id, .26); g.ball([-.3, -.06, .02], .17, LT, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: 2 }); g.ball([.28, .22, .03], .17, BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: 5 }); }, { ph: 2, tip: 'AMPK', r: .38 });
    l.body('lk', W3(240, 214), (g, id) => Pr.kin(g, id, .2), { ph: 2, tip: 'LKB1', r: .26 });
    l.body('acc', W3(250, 318), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .2, .05, 0], .22, s > 0 ? LT : BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s }); g.ball([s * .42, -.08, .02], .16, s > 0 ? BASE : LT, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s * 4 }); g.ball([s * .12, -.19, .04], .13, LT, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s * 6 }); } }, { ph: 3, tip: 'ACC', r: .4 });
    l.body('cpt', W3(297, 395, 1.02), (g, id) => { Pr.pore(g, id, 5, .11, .05, .34); g.ball([0, .22, .02], .13, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); }, { ph: 5, tip: 'CPT1 в наружной мембране', r: .24 });
  },
  hide: [B.mitL, B.glyL, B.lysL],
  view: ph => [[196, 94, 440, 462], [278, 92, 440, 206], [214, 96, 440, 282], [204, 196, 376, 372], [212, 272, 400, 420], [186, 330, 424, 462], [186, 330, 424, 462]][ph],
  draw(s, cond, o, ph) {
    const AD = '#0369A1', AM = '#9333EA', AC = '#B45309', ML = '#DC2626', CP = '#0F766E', FA = '#64748B', H = [1, 2, 4, 6], adp = s.amp >= 2 ? 2 : 1, on = s.pampk >= 2, co = s.acc >= 2, pc = s.pacc >= 2, P = [];
    [[312, s.atp, 'ATP', 3], [354, adp, 'ADP', 2], [394, s.amp, 'AMP', 1]].forEach(([x, v, t, p]) => { nucl(o, t, H[v], x, 164, p, t === 'AMP' ? AD : '#4C93BF'); o.t(t, W3(x, 172, 1.45), { c: AD, dy: 10, nl: 1, m: 1, ph: 1 }); }); o.t('2 ADP ⇌ ATP + AMP', W3(354, 112, 1.45), { nl: 1, dy: -8, m: 1 }); if (ph >= 1 || s.atp <= 2) o.t('расход ATP ↑', W3(300, 118, 1.45), { c: AD, dx: -62, nl: 1, m: 1 });
    o.p('am', { c: AM, a: on ? .88 : .08 }); o.t('AMPK', 'am', { k: 'in', c: AM, on, ph: 2, m: 1 }); if (s.amp >= 2) { o.d('amb', [W3(345, 239, 1.62)], { r: .085, c: AD }); o.d('ambp', [W3(350, 238, 1.64)], { r: .045, c: PH_ }); o.t('AMP', W3(345, 239, 1.62), { c: AD, dx: 32, dy: 2, ph: 1 }); o.a('act', W3(392, 178, 1.45), W3(348, 232, 1.5), { c: AD }); }
    o.p('lk', { c: '#475569', a: .6 }); o.t('LKB1', 'lk', { c: '#475569', dy: -26, ph: 2, m: 1 }); if (on) { o.a('cat', 'lk', 'am', { c: '#475569' }); P.push(W3(316, 238, 1.6)); } if (cond === 'act') { o.d('ago', [[0, 0], [5, 3], [-4, 4]].map(([a, b]) => W3(324 + a, 232 + b, 1.62)), { r: .06, c: '#15803D' }); o.t('991 / AICAR', W3(324, 234, 1.6), { c: '#15803D', dx: -40, dy: -26, m: 1 }); }
    o.d('ac', cloud(lvl([0, 3, 6, 9], s.acoa), 250, 288, 18, 6), { r: .06, c: '#F59E0B', j: .03 }); o.t('ацетил-CoA', W3(240, 286, 1.45), { c: s.acoa >= 2 ? AC : SL, dx: -56, dy: -6, m: 1 }); o.a('inf', W3(250, 294, 1.5), W3(250, 308, 1.5), { c: AC });
    if (pc && on) o.a('cat', 'am', 'acc', { c: AM }); o.p('acc', { c: AC, a: lvl([.05, .1, .6, .85], s.acc) }); o.t('ACC', 'acc', { k: 'in', c: AC, on: co, ph: 3, m: 1 }); if (pc) P.push(W3(233, 306, 1.62)); if (cond === 'accsa') o.t('S→A', W3(230, 318, 1.5), { c: IN_, dx: -34, m: 1 }); if (cond === 'cit') o.t('цитрат, инсулин', W3(232, 324, 1.5), { c: '#15803D', dx: -76, dy: 14, m: 1 }); o.phos('P', P, .07);
    if (s.mal >= 1) o.a('inf', W3(264, 328, 1.45), W3(280, 346, 1.45), { c: AC }); o.d('mal', cloud([0, 2, 6, 12][s.mal], 292, 356, 17, 11, 1.45, [1, 6, 9, 12][s.mal]), { r: .075, c: ML, j: .035 }); o.t('малонил-CoA', W3(306, 354, 1.45), { c: s.mal >= 2 ? ML : SL, dx: 64, ph: 4, m: 1 }); if (cond === 'fasn' || cond === 'lowac') o.t(cond === 'fasn' ? 'расход FASN ↑' : 'мало ацетил-CoA', W3(306, 360, 1.45), { c: IN_, dx: 72, dy: 24, nl: 1, m: 1 });
    const k = s.cpt >= 2, fa = s.fa >= 1, f = s.fao >= 2; o.p('cpt', { c: CP, a: k ? .88 : .15 }); o.t('CPT1', 'cpt', { c: k ? CP : SL, dx: 40, dy: -8, ph: 5, m: 1 }); if (s.mal >= 2 && s.cap > 0) o.a('inh', W3(292, 370, 1.5), 'cpt', { c: ML }); if (cond === 'eto') { block(o, 'eto', 297, 389, 1.35); o.t('этомоксир ⊣ CPT1', W3(293, 389, 1.35), { c: IN_, dx: -96, dy: -14, m: 1 }); }
    if (fa) { o.d('fa', cloud(7, 226, 442, 16, 8), { r: .055, c: '#D9A441', j: .04 }); o.d('faf', many(5), { r: .055, c: '#D9A441', f: [W3(236, 438, 1.45), W3(290, 398, 1.35)], sp: .3 }); if (!k) o.dots.faf.sp = .12; o.a('inf', W3(238, 440, 1.5), W3(284, 401, 1.4), { c: FA }); } o.t(fa ? 'ацил-CoA' : 'ацил-CoA: нет', W3(226, 444, 1.45), { c: fa ? '#92610E' : SL, dy: 22, dx: -10, m: 1, nl: !fa });
    if (k && fa) { o.d('fin', many(8), { r: .055, c: '#D9A441', f: via([[298, 402, 1.2], [318, 414, 1.2], [350, 420, 1.2]]), sp: .3 }); o.a('inf', W3(304, 402, 1.3), W3(322, 414, 1.25), { c: CP }); } o.t('β-окисление', W3(358, 414, 1.12), { c: f ? '#9A3412' : SL, nl: 1, ph: 6, m: 1 }); o.d('ndh', f ? cloud(4 + s.fao * 3, 362, 432, 34, 6, 1.2) : [], { r: .055, c: '#E0B020', j: .03, e: 1 }); o.t('→ NADH, FADH₂', W3(362, 432, 1.2), { c: f ? '#92400E' : SL, dy: 26, nl: 1 });
  }
};

/* ---------- цикл в увеличенной митохондрии ---------- */
const TC = [300, 330, 46], tca = (a, z = 1.42) => W3(TC[0] + TC[2] * Math.cos(a), TC[1] - TC[2] * Math.sin(a), z);
LAY.S203 = {
  build(l) {
    l.body('mit', W3(300, 336, .86), (g, id) => mitoBig(g, id, 3.0, 1.88, { rz: .95, zc: .3, d: .2, cr: [[-1.55, 1, .62], [1.2, 1, .95], [1.75, 1, .7], [-1.35, -1, .7], [-.7, -1, .5], [.75, -1, .5], [1.3, -1, .75], [1.85, -1, .55]] }), { ph: 3, tip: 'митохондрия', r: 1 });
    l.body('ring', W3(TC[0], TC[1], 1.36), (g, id) => g.tube(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU; return [Math.cos(a) * TC[2] / 50, Math.sin(a) * TC[2] / 50, 0]; }), .045, { c: '#C98A70', m: P0(id), seg: 8, sub: 3, closed: true }), { ph: 3, tip: 'цикл трикарбоновых кислот', r: .5 });
    l.body('mpc', W3(158, 336, .98), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, Math.PI / 2)), () => Pr.pore(g, id, 5, .12, .055, .5)), { ph: 0, tip: 'переносчик пирувата', r: .3 });
    l.body('pdh', W3(210, 310, 1.36), (g, id) => { for (let i = 0; i < 14; i++) g.ball(mul(fib(14, i), .21), .115, i % 2 ? LT : BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: i }); }, { ph: 0, tip: 'PDH', r: .32 });
    l.body('pc', W3(212, 360, 1.36), (g, id) => Pr.blob(g, id, .25, { n: 5 }), { ph: 1, tip: 'PC (пируваткарбоксилаза)', r: .32 });
    l.body('acly', W3(300, 206), (g, id) => Pr.blob(g, id, .22, { n: 4 }), { ph: 2, tip: 'ACLY', r: .28 });
    l.body('pck', W3(228, 444), (g, id) => Pr.blob(g, id, .2, { n: 3 }), { ph: 4, tip: 'ФЕПКК', r: .25 });
  },
  hide: [B.mitL, B.lysL, B.glyL],
  view: ph => [[128, 232, 462, 440], [134, 262, 372, 420], [150, 180, 440, 536], [140, 186, 462, 440], [140, 186, 462, 536], [200, 226, 520, 440], [140, 186, 462, 536]][ph],
  draw(s, cond, o, ph) {
    const CB = '#0F766E', AN = '#7C3AED', CT = '#B45309', GL = '#0B5E8E', pc = s.pc_flux, cat = s.catap, gl = s.gluconeo, fast = s.tca_flux >= 2, M = '#A05A42';
    o.t('матрикс митохондрии', W3(300, 408, 1.16), { c: M, nl: 1, m: ph === 0 || ph === 3 }); o.d('pyr', cloud(7, 128, 336, 14, 14), { r: .065, c: CB, j: .05 }); o.t('пируват', W3(128, 330, 1.45), { c: CB, dy: -28, ph: 0, m: 1 }); o.p('mpc', { c: SL, a: .5 }); o.d('pin', many(5), { r: .06, c: CB, f: [W3(140, 336, 1.2), W3(182, 336, 1.45)], sp: .35 });
    o.p('pdh', { c: SL, a: lvl([.1, .3, .55, .8], s.pdh_in) }); o.t('PDH → ацетил-CoA', W3(214, 304, 1.5), { c: '#475569', dy: -34, dx: 10, ph: 0, m: 1 }); if (s.pdh_in > 0) o.d('aco', many(s.pdh_in * 3), { r: .055, c: '#F59E0B', f: via([[184, 332], [210, 310, 1.65], [262, 302]]), sp: .24 }); o.a('inf', 'pdh', tca(2.3), { c: SL, b: [0, .12] });
    o.p('pc', { c: AN, a: lvl([.06, .25, .65, .88], pc) }); o.t('PC: +CO₂', 'pc', { c: pc >= 2 ? AN : SL, dy: 32, ph: 1, m: 1 }); if (pc > 0) { o.d('ana', many(pc * 4), { r: .06, c: AN, f: via([[184, 340], [212, 360, 1.66], [252, 338]]), sp: .26 }); o.a('inf', 'pc', tca(Math.PI + .16), { c: pc >= 2 ? AN : GR, b: [0, -.12] }); }
    o.p('ring', { c: '#A05A42', a: fast ? .5 : 0 }); o.t('ЦТК', W3(TC[0], TC[1], 1.4), { c: M, nl: 1, ph: 3, m: 1 }); const n = 10; o.d('tca', many(s.tca_flux * 7), { r: .055, c: CB, f: Array.from({ length: n }, (_, i) => [tca(Math.PI / 2 - i / n * TAU), tca(Math.PI / 2 - (i + 1) / n * TAU)]), sp: fast ? .55 : .2 });
    const at = (a, m) => cloud([1, 2, 4, 7][m], TC[0] + TC[2] * Math.cos(a), TC[1] - TC[2] * Math.sin(a), 8, 6, 1.55, 7); o.d('cit', at(Math.PI / 2, s.cit), { r: .062, c: CB, j: .015 }); o.d('oaa', at(Math.PI, s.oaa), { r: .062, c: CB, j: .015 }); o.d('akg', at(0, 1), { r: .062, c: M, j: .01 }); o.d('suc', at(-Math.PI / 2, 1), { r: .062, c: M, j: .01 });
    o.t('цитрат', tca(Math.PI / 2), { dx: 40, dy: 18, ph: 2, m: 1 }); o.t('ОАА', tca(Math.PI), { dx: 34, dy: 0, nl: 1, ph: 1, m: 1 }); o.t('α-КГ', tca(0), { dx: -30, dy: 0, nl: 1 }); o.t('сукцинил-CoA', tca(-Math.PI / 2), { dy: 22, nl: 1 });
    o.p('acly', { c: CT, a: lvl([.05, .25, .6, .85], cat) }); if (cat > 0) { o.d('cat', many(cat * 3), { r: .06, c: CT, f: [W3(300, 276, 1.55), W3(300, 216, 1.45)], sp: .32 }); o.a('inf', W3(300, 276, 1.6), 'acly', { c: cat >= 2 ? CT : GR }); } o.t('цитрат → ACLY (липиды)', 'acly', { c: cat >= 2 ? CT : SL, dx: 92, dy: -6, ph: 2, m: 1 });
    o.p('pck', { c: GL, a: lvl([.05, .25, .6, .85], gl) }); if (gl > 0) { o.d('glc', many(gl * 5), { r: .062, c: GL, f: via([[252, 342, 1.6], [236, 390], [228, 436, 1.66], [236, 480, 1.4], [254, 516, 1]]), sp: .26 }); o.a('inf', W3(250, 342, 1.6), 'pck', { c: gl >= 2 ? GL : GR, b: [-.28, 0] }); } o.t('ФЕПКК → глюкоза', 'pck', { c: gl >= 2 ? GL : SL, dx: -70, dy: 20, ph: 4, m: 1 }); if (gl >= 2) { o.d('blood', cloud(gl * 3, 262, 518, 26, 8, 1), { r: .085, c: GL, j: .07 }); o.t('глюкоза в кровь', W3(276, 518, 1), { c: GL, dx: 70, m: 1 }); }
    o.d('asp', cloud([0, 3, 6, 10][s.asp], 388, 312, 15, 9), { r: .055, c: '#0F766E', j: .03 }); o.t('аспартат ' + word(s.asp), W3(388, 306, 1.5), { c: s.asp >= 2 ? '#0F766E' : SL, dy: -26, dx: 16, ph: 4, m: 1 }); o.d('gsh', cloud([0, 3, 6, 10][s.nadph_gsh], 392, 352, 15, 9), { r: .055, c: '#CA8A04', j: .03 }); o.t('NADPH, глутатион ' + word(s.nadph_gsh), W3(392, 358, 1.5), { c: s.nadph_gsh >= 2 ? '#A16207' : SL, dy: 28, dx: 20, ph: 4, m: 1 });
    if (s.gln_in >= 2) { o.d('gln', many(s.gln_in * 3), { r: .06, c: AN, f: [W3(478, 330, 1.5), W3(352, 330, 1.5)], sp: .22 }); o.a('inf', W3(474, 330, 1.55), tca(0, 1.55), { c: AN }); o.t('вход углерода глутамина (окно)', W3(474, 330, 1.5), { c: AN, dy: -24, m: 1 }); }
  }
};

LAY.S204 = {
  build(l) {
    l.body('dna', [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: [[X3(486), Y3(214), NZ - .5], [X3(482), Y3(246), NZ - .2], [X3(492), Y3(272), NZ - .1], [X3(506), Y3(292), NZ - .3], [X3(508), Y3(318), NZ - .24], [X3(494), Y3(336), NZ - .1], [X3(502), Y3(362), NZ - .3]], r: .085, w: .025 }), { ph: 1, tip: 'ДНК', r: .3 });
    l.body('nuc', W3(480, 303, NZ + .06), (g, id) => Pr.nucleosome(g, id, 1.75), { ph: 1, tip: 'нуклеосома', r: .5 });
    l.body('tail', [0, 0, 0], (g, id) => { g.tube([W3(466, 300, NZ + .2), W3(450, 291, NZ + .3), W3(437, 288, NZ + .3), W3(430, 300, NZ + .3), W3(435, 314, NZ + .3), W3(432, 326, NZ + .3), W3(440, 340, NZ + .26)], .042, { c: '#8F8BE8', m: [id, T_ROPE, 120, 0], seg: 8, sub: 8 }); for (const [x, y] of [[437, 288], [435, 314]]) g.ball(W3(x, y, NZ + .34), .085, '#5B56C9', P0(id, 120), { lv: 2 }); }, { ph: 1, tip: 'хвост гистона H3', r: .2 });
    l.body('acly', W3(262, 252), (g, id) => Pr.blob(g, id, .25, { n: 4 }), { ph: 0, tip: 'ACLY', r: .3 });
    l.body('hat', W3(440, 264, NZ + .3), (g, id) => Pr.blob(g, id, .17, { n: 3 }), { ph: 1, tip: 'HAT', r: .22 });
    l.body('hd', W3(464, 262, NZ + .3), (g, id) => Pr.blob(g, id, .16, { n: 3 }), { ph: 1, tip: 'HDAC', r: .21 });
    l.body('jm', W3(462, 338, NZ + .34), (g, id) => Pr.blob(g, id, .18, { n: 3 }), { ph: 3, tip: 'JmjC-деметилаза', r: .23 });
    l.body('sam', W3(300, 366), (g, id) => { g.ball([0, 0, 0], .1, BASE, P0(id, 120), { lv: 2 }); g.ball([.14, .04, 0], .075, LT, P0(id, 120), { lv: 2 }); g.ball([-.13, .05, .02], .07, LT, P0(id, 120), { lv: 2 }); }, { ph: 2, tip: 'SAM', r: .16 });
  },
  hide: [B.glyL],
  view: ph => [[222, 222, 524, 430], [404, 238, 534, 358], [240, 256, 530, 446], [404, 270, 534, 366], [270, 230, 530, 392], [190, 296, 478, 460], [190, 296, 478, 460]][ph],
  draw(s, cond, o) {
    const AC = '#CA8A04', ME = '#7C3AED', RM = '#B45309', RX = '#DC2626', a = s.h3ac, m = s.h3k4, sam = s.sam, ac = s.acoa >= 2;
    o.t('нуклеосома', W3(490, 312, NZ + .4), { dx: 58, dy: 26, ph: 1, m: 1 }); o.t('K9 (H3)', W3(437, 288, NZ + .4), { dx: -48, dy: 2, ph: 1, m: 1 }); o.t('K4', W3(435, 314, NZ + .4), { dx: -32, dy: 2, ph: 2, m: 1 });
    o.d('ac', a >= 1 ? [W3(434, 281, NZ + .48)] : [], { r: a >= 3 ? .09 : a >= 2 ? .075 : .055, c: a >= 2 ? AC : '#CBD5E1', j: .006 }); if (a >= 1) o.t('ac', W3(434, 281, NZ + .48), { c: a >= 2 ? AC : SL, dx: -20, dy: -14, ph: 1, m: 1 }); o.d('me', m >= 1 ? [W3(430, 319, NZ + .48)] : [], { r: m >= 3 ? .09 : m >= 2 ? .075 : .055, c: m >= 2 ? ME : '#CBD5E1', j: .006 }); if (m >= 1) o.t('me', W3(430, 319, NZ + .48), { c: m >= 2 ? ME : SL, dx: -18, dy: 16, ph: 2, m: 1 });
    o.p('acly', { c: AC, a: ac ? .8 : .08 }); o.t('ацетил-CoA (ACLY)', 'acly', { c: ac ? '#A16207' : SL, dy: -32, ph: 0, m: 1 }); o.d('acf', many(s.acoa * 4), { r: .06, c: '#F59E0B', f: via([[272, 254], [350, 268, 1.1], [428, 276, NZ + .5]]), sp: .24 }); o.a('inf', 'acly', W3(428, 278, NZ + .5), { c: ac ? AC : GR, b: [0, .3] }); o.p('hat', { c: AC, a: ac ? .8 : .1 }); o.t('HAT', 'hat', { c: ac ? '#A16207' : SL, dy: -26, dx: -12 });
    if (s.hdac >= 1) { o.p('hd', { c: RM, a: lvl([0, .35, .65, .9], s.hdac) }); o.a('inf', W3(440, 282, NZ + .5), 'hd', { c: RM, b: [.12, -.06] }); o.t('HDAC', 'hd', { c: RM, dy: -24, dx: 22, ph: 5, m: 1 }); } else o.p('hd', { h: 1 });
    o.p('sam', { c: ME, a: sam >= 2 ? .85 : .15 }); o.t('SAM → метил', 'sam', { c: sam >= 2 ? ME : SL, dy: 28, ph: 2, m: 1 }); o.d('saf', many(sam * 4), { r: .055, c: ME, f: via([[306, 364], [360, 346, 1.1], [426, 322, NZ + .5]]), sp: .22 }); o.a('inf', 'sam', W3(426, 322, NZ + .5), { c: sam >= 2 ? ME : GR, b: [0, -.2] }); if (s.sah >= 1 && sam <= 1) { o.d('sah', cloud(6, 344, 372, 14, 6), { r: .055, c: '#A78BFA', j: .04 }); o.t('SAH конкурирует', W3(344, 374, 1.45), { c: ME, dy: 24, m: 1 }); }
    if (s.demeth >= 1) { const d = s.demeth >= 2; o.p('jm', { c: RM, a: lvl([0, .15, .65, .9], s.demeth) }); o.a('inf', W3(436, 322, NZ + .5), 'jm', { c: d ? RM : GR, b: [.1, -.14] }); o.d('akg', cloud(lvl([0, 2, 4, 7], s.akg), 482, 350, 10, 6, NZ + .55), { r: .045, c: '#0F766E', j: .02 }); o.t('JmjC (α-КГ)', 'jm', { c: d ? RM : SL, dy: 28, dx: 26, ph: 3, m: 1 }); } else o.p('jm', { h: 1 });
    const row = (n, y) => Array.from({ length: n }, (_, i) => W3(232 + i * 11, y, 1.45)), nr = [1, 2, 4, 6][s.nadratio]; o.d('ndh', row(nr, 418), { r: .078, c: '#1D4ED8', j: .008, e: 1 }); o.d('nad', row(8, 418).slice(nr), { r: .078, c: '#BFD3F2', j: .008 }); o.t('NADH/NAD⁺ ' + ['низ', 'низ', 'сред', 'выс'][s.nadratio], W3(322, 418, 1.45), { c: s.nadratio >= 2 ? '#1D4ED8' : SL, dx: 64, nl: 1, ph: 5, m: 1 });
    o.d('ros', row([0, 3, 5, 8][s.ros], 440), { r: .07, c: RX, j: .03 }); o.t('H₂O₂ ' + ['нет', 'сигнал', 'выше', 'повреждение'][s.ros], W3(s.ros ? 322 : 232, 440, 1.45), { c: s.ros >= 1 ? RX : SL, dx: s.ros ? 50 : 20, nl: 1, ph: 5, m: 1 }); o.t('редокс-состояние', W3(268, 402, 1.45), { nl: 1, dy: -6, m: 1 });
  }
};
/* Слои S205, S206, S207, S213: внутренняя мембрана, Ca²⁺ у контакта с ЭПР, два генома, митофагия */
const IMY = 158;   /* внутренняя мембрана участка S205, координата рисунка */
/* комплекс в мембране: спирали и домен со стороны матрикса (s = −1) или межмембранного пространства (s = 1) */
const cpx = (g, id, w, L) => { const n = Math.max(3, Math.round(w / .1)); Pr.helices(g, id, Array.from({ length: n * 2 }, (_, i) => [((i % n) / (n - 1) - .5) * w, (i < n ? .09 : -.09), .02 * Math.sin(i * 2)]), .062, .42); L.forEach(([x, y, z, r], i) => g.ball([x, y, z], r, i % 2 ? LT : BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.3, seed: i + w * 9 })); };
LAY.S205 = {
  build(l) {
    l.body('om', W3(290, 200, .66), (g, id) => sack(g, id, [3.22, 1.92, .85], 5, .4, { co: PAL.mito, ci: '#F0C6B2', t: .1, seg: [130, 40] }), { ph: 1, tip: 'наружная мембрана', r: 1 });
    l.body('im', W3(290, 224, .66), (g, id) => { const r = [2.98, 1.32, .7]; sack(g, id, r, 7, .4, { co: PAL.mitoI, ci: '#F8E2D7', t: .15, rim: PAL.cri, seg: [150, 44] }); [[-2.2, .42], [-1.3, .42], [.2, .5], [1.0, .42], [1.75, .3]].forEach(([x, L], i) => g.sheet(18, 14, (u, v, w) => [x + .05 * Math.sin(u * 5 + i) + w * (.06 + .03 * Math.pow(u, 6)), -mix(1.24, 1.24 - L, u), mix(-.35, .36, v)], { co: PAL.cri, id, th: .12, lip: 140, kind: 1, rimc: PAL.cri })); }, { ph: 2, tip: 'внутренняя мембрана', r: 1 });
    const at = x => W3(x, IMY, 1.12), O = (k, x, fn, ph, tip, r) => l.body(k, at(x), fn, { ph, tip, r: r || .3 });
    O('c1', 170, (g, id) => { cpx(g, id, .42, [[-.02, -.32, .02, .15], [.05, -.5, 0, .14], [-.05, -.66, .03, .13], [.1, -.36, .05, .11]]); }, 0, 'комплекс I', .34);
    O('c2', 193, (g, id) => { cpx(g, id, .16, [[0, -.26, .02, .12], [.03, -.42, 0, .11]]); }, 0, 'комплекс II', .24);
    O('c3', 217, (g, id) => { cpx(g, id, .3, [[-.08, -.32, .02, .14], [.1, -.32, 0, .14], [-.06, .26, .02, .1], [.09, .28, .02, .1], [0, -.5, .02, .12]]); }, 0, 'комплекс III', .3);
    O('c4', 243, (g, id) => { cpx(g, id, .3, [[-.06, .28, .02, .12], [.08, .24, 0, .11], [0, -.28, .02, .12]]); }, 0, 'комплекс IV', .28);
    O('syn', 278, (g, id) => { Pr.pore(g, id, 9, .13, .05, .34); g.tube([[.03, -.12, 0], [.02, -.34, 0], [0, -.5, 0]], .05, { c: LT, m: P0(id), seg: 8, sub: 4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ball([Math.cos(a) * .15, -.56, Math.sin(a) * .15], .135, i % 2 ? BASE : LT, P0(id, 110), { lv: 3, amp: .12, fr: 2.2, seed: i, s: [1, 1.25, 1] }); } g.tube([[.24, .1, .06], [.3, -.2, .06], [.27, -.5, .06], [.12, -.76, .04]], .035, { c: LT, m: P0(id), seg: 7, sub: 5 }); }, 2, 'ATP-синтаза', .36);
    O('ant', 311, (g, id) => cpx(g, id, .2, []), 3, 'ANT', .22); O('mcu', 337, (g, id) => { Pr.pore(g, id, 5, .1, .05, .44); g.ball([.02, .27, 0], .1, BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2 }); }, 3, 'MCU', .24); O('tim', 390, (g, id) => { Pr.pore(g, id, 6, .12, .055, .46); g.ball([-.1, .28, .02], .1, BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2 }); }, 4, 'TIM23', .26);
  },
  hide: [B.mitT, B.mitL, B.gol, B.lysL, B.glyL],
  view: ph => [[140, 92, 446, 304], [146, 98, 330, 224], [220, 100, 350, 260], [258, 98, 420, 236], [290, 96, 446, 282], [140, 92, 446, 304], [220, 98, 380, 250], [140, 92, 446, 304], [140, 92, 446, 304]][ph],
  draw(s, cond, o, ph) {
    const HP = '#DB2777', EL = '#0284C7', CX = '#0369A1', SY = '#B45309', AN = '#0F766E', IM = '#7C3AED', AT = '#15803D', on = s.ocr >= 1, olig = cond === 'olig' || ph >= 6, rot = cond === 'rotaa' || ph >= 8, fc = cond === 'fccp' || cond === 'lowfccp' || ph >= 7, k = on ? CX : GR, a = on ? .88 : .2, y0 = 124, y1 = 194;
    const T = [cond === 'nosub' ? 'субстрат без переносчика' : 'субстрат'], pre = { olig: 'олигомицин', fccp: 'FCCP', rotaa: 'ротенон + антимицин A', lowfccp: 'малая доза FCCP' }[cond]; if (pre) T.push(pre); [[5, 'ADP'], [6, 'олигомицин'], [7, 'FCCP'], [8, 'ротенон + антимицин A']].forEach(([p, t]) => { if (ph >= p && !T.includes(t)) T.push(t); }); o.t('добавки: ' + T.join(' · '), W3(293, 80, 1.5), { nl: 1, m: 1, w: 330 });
    o.t('межмембранное пространство', W3(236, 110, 1.2), { nl: 1, c: '#7C5A46', dy: -2, m: ph < 3 }); o.t('матрикс', W3(372, 268, 1.2), { nl: 1, c: '#7C5A46', m: 1 });
    [['c1', 'I'], ['c2', 'II'], ['c3', 'III'], ['c4', 'IV']].forEach(([c, t]) => { o.p(c, { c: c === 'c2' && on ? '#0EA5E9' : k, a }); o.t(t, c, { c: on ? CX : SL, dy: c === 'c2' ? 38 : c === 'c1' ? 50 : 36, ph: 0, m: 1, nl: 1 }); });
    const HD = Array.from({ length: 24 }, (_, i) => [158 + (i * .7549 % 1) * 178, 114 + (i * .5698 % 1) * 24]); o.d('hp', HD.slice(0, [0, 6, 13, 24][s.dpsi]).map(([x, y], i) => W3(x, y, 1.05 + .16 * (i % 3))), { r: .055, c: HP, j: .05 }); if (s.dpsi > 0) o.t('H⁺', W3(330, 124, 1.2), { c: HP, dx: 26, dy: -8, ph: 1, m: 1 });
    if (on) { o.d('pump', many(s.ocr * 9), { r: .05, c: HP, f: [170, 217, 243].map(x => [W3(x + 5, 184, 1.42), W3(x + 5, 126, 1.42)]), sp: .22 + .16 * s.ocr }); [170, 217, 243].forEach(x => o.a('inf', W3(x - 3, 146, 1.46), W3(x - 3, y0, 1.46), { c: HP })); o.d('el', many(6 + s.ocr * 3), { r: .04, c: '#38BDF8', f: via([[170, 182, 1.5], [180, 157, 1.5], [217, 157, 1.5], [243, 157, 1.5]]), sp: .4, e: 1 }); }
    o.d('nadh', cloud([1, 3, 5, 8][s.nadh], 166, 212, 12, 8, 1.3), { r: .06, c: '#E0B020', j: .03, e: 1 }); o.t('NADH', W3(166, 214, 1.3), { c: '#92400E', dy: 24, dx: -4, ph: 0, m: 1 }); if (on) o.a('inf', W3(164, 206, 1.45), W3(168, 192, 1.45), { c: EL });
    o.d('o2', cloud(on ? 4 : 6, 240, 244, 10, 6, 1.3), { r: .062, c: '#EF4444', j: .03 }); if (on) { o.a('inf', W3(243, 178, 1.45), W3(241, 232, 1.45), { c: EL }); o.d('h2o', many(s.ocr * 2), { r: .05, c: '#7DD3FC', f: [W3(238, 246, 1.35), W3(214, 262, 1.35)], sp: .25 }); } o.t('O₂ → H₂O', W3(234, 248, 1.3), { c: on ? EL : SL, dy: 26, dx: 8, ph: 0, m: 1 });
    if (rot) { block(o, 'r1', 170, 176, 1.5); block(o, 'r3', 217, 172, 1.5); o.t('ротенон ⊣ I', W3(170, 178, 1.5), { c: IN_, dx: -40, dy: 58, m: 1 }); o.t('антимицин A ⊣ III', W3(217, 172, 1.5), { c: IN_, dy: -56, m: 1 }); }
    const fw = s.syn >= 1, rv = s.hyd >= 1; o.p('syn', { c: fw || rv ? SY : GR, a: fw || rv ? .85 : .25 }); if (fw) { o.d('back', many(s.syn * 4), { r: .05, c: HP, f: [W3(272, 128, 1.42), W3(276, 186, 1.42)], sp: .2 + .15 * s.syn }); o.a('inf', W3(284, y0, 1.46), W3(284, 146, 1.46), { c: HP }); } if (rv) { o.d('back', many(9), { r: .05, c: HP, f: [W3(276, 186, 1.42), W3(272, 126, 1.42)], sp: .4 }); o.a('inf', W3(286, 178, 1.46), W3(286, y0, 1.46), { c: HP }); }
    o.t('ATP-синтаза', 'syn', { c: fw || rv ? SY : SL, dx: 58, dy: 42, ph: 2, m: 1 }); if (fw) nucl(o, 'atp', [0, 1, 3, 5][s.syn], 286, 238, 3, AT); else if (rv) nucl(o, 'atp', 3, 286, 238, 2, SY); o.t(fw ? 'ADP + Pi → ATP' : rv ? 'ATP → ADP + Pi' : 'синтеза нет', W3(290, 240, 1.45), { c: fw ? AT : rv ? SY : SL, dy: 24, dx: 14, nl: 1, m: 1 }); if (olig) { block(o, 'ol', 278, 160, 1.42); o.t('олигомицин ⊣', W3(275, 158, 1.45), { c: IN_, dy: -46, dx: 6, m: 1 }); }
    o.p('ant', { c: s.ant ? AN : GR, a: s.ant ? .8 : .25 }); o.t('ANT', 'ant', { c: s.ant ? AN : SL, dy: 34, dx: 4, ph: 3, m: ph === 3 }); if (s.ant) { o.d('antp', many(s.ant * 3), { r: .05, c: AT, f: [W3(314, 184, 1.42), W3(314, 130, 1.42)], sp: .15 + .12 * s.ant }); o.a('ex', W3(320, 180, 1.45), W3(320, 134, 1.45), { c: AN, b: [.12, 0] }); }
    const cv = s.cain >= 2; o.p('mcu', { c: cv ? CA_ : GR, a: cv ? .8 : .25 }); o.t('MCU', 'mcu', { c: cv ? CA_ : SL, dy: 34, dx: 6, ph: 3, m: ph === 3 }); if (ph === 3) { o.d('ca', cloud(5, 338, 124, 9, 5, 1.35), { r: .058, c: CA_, j: .04 }); o.t('Ca²⁺', W3(342, 122, 1.35), { c: s.cain ? CA_ : SL, dx: 38, dy: -6, m: 1 }); if (s.cain) { o.d('caf', many(s.cain * 3), { r: .055, c: CA_, f: [W3(337, 128, 1.42), W3(337, 204, 1.42)], sp: .35 }); o.a('ca', W3(343, 128, 1.46), W3(343, 196, 1.46), { c: CA_ }); } }
    const ti = s.imp >= 2; o.p('tim', { c: ti ? IM : GR, a: ti ? .8 : .25 }); o.t('TIM23', 'tim', { c: IM, dy: -40, dx: ph === 4 ? -34 : 0, ph: 4, m: 1 }); if (ph === 4) { const L = [.35, .8, 1.35, 2.5][s.imp], y = Y3(106); o.r('pre', Array.from({ length: 9 }, (_, i) => [X3(390) + .09 * Math.sin(i * 2.2) * (i === 3 || i === 4 ? .2 : 1), y - L * i / 8, 1.4]), { w: .04, c: IM }); o.t(['импорта нет', 'импорт слабый', 'импорт замедлен', 'белок входит'][s.imp], W3(390, 216, 1.4), { c: ti ? IM : SL, dx: -66, dy: 12, nl: 1, m: 1 }); }
    if (fc) { const u = s.leak >= 2; o.d('fc', [[424, 150], [428, 158], [422, 166]].map(([x, y]) => W3(x, y, 1.42)), { r: .062, c: '#9D174D', j: .03 }); if (u) { o.d('lk', many(s.leak * 4), { r: .05, c: HP, f: [W3(416, 122, 1.42), W3(416, 192, 1.42)], sp: .18 * s.leak }); o.a('inf', W3(410, 124, 1.46), W3(410, y1, 1.46), { c: HP }); } o.t('FCCP', W3(426, 156, 1.42), { c: u ? '#9D174D' : SL, dy: 38, dx: 0, ph: 7, m: 1 }); }
  }
};

LAY.S206 = {
  build(l) {
    l.body('gr', W3(330, 92, 1.44), (g, id) => Pr.gpcr(g, id), { ph: 1, tip: 'рецептор вазопрессина V1a', r: .38 });
    l.body('plc', W3(330, 126), (g, id) => Pr.blob(g, id, .2, { n: 4 }), { ph: 1, tip: 'PLC', r: .24 });
    l.body('er', W3(294, 178, .9), (g, id) => sack(g, id, [1.75, .42, .75], 3.5, .32, { co: '#7FB2D9', ci: '#D3E6F4', t: .08 }), { ph: 1, tip: 'ЭПР — депо Ca²⁺', r: .42 });
    l.body('om', W3(294, 310, .86), (g, id) => mitoBig(g, id, 2.05, 1.6, { part: 'o' }), { ph: 0, tip: 'наружная мембрана', r: 1 });
    l.body('im', W3(294, 310, .86), (g, id) => mitoBig(g, id, 2.05, 1.6, { part: 'i', d: .3, cr: [[-1.1, 1, .45], [1.05, 1, .5], [-1.2, -1, .42], [-.7, -1, .4], [.55, -1, .36], [1.05, -1, .5]] }), { ph: 0, tip: 'внутренняя мембрана', r: .9 });
    l.body('ip3r', W3(294, 198, 1.24), (g, id) => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; g.tube([[Math.cos(a) * .07, .16, Math.sin(a) * .07], [Math.cos(a) * .08, -.1, Math.sin(a) * .08]], .045, { c: BASE, m: [id, T_ROPE, 120, 0], seg: 8, sub: 4 }); g.ball([Math.cos(a) * .12, -.17, Math.sin(a) * .12], .11, i % 2 ? BASE : LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i }); } }, { ph: 1, tip: 'IP₃R', r: .28 });
    l.body('vdac', W3(294, 230, 1.18), (g, id) => { for (let k = 0; k < 13; k++) { const a = k / 13 * TAU; g.tube([[Math.cos(a) * .13, -.12, Math.sin(a) * .13], [Math.cos(a + .35) * .13, .12, Math.sin(a + .35) * .13]], .032, { c: BASE, m: P0(id), seg: 6, sub: 2 }); } }, { ph: 2, tip: 'VDAC', r: .2 });
    l.body('mcu', W3(294, 247, 1.18), (g, id) => { Pr.pore(g, id, 5, .1, .055, .3); }, { ph: 3, tip: 'MCU', r: .22 });
    for (const q of [-1, 1]) l.body('mi' + q, W3(294 + q * 5, 238, 1.24), (g, id) => g.ball([0, 0, 0], .095, BASE, P0(id, 130), { lv: 2, amp: .14, fr: 2, seed: q }), { ph: 3, tip: 'MICU1', r: .1 });
    l.body('ncl', W3(246, 256, 1.16), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, .5)), () => Pr.pore(g, id, 5, .1, .055, .34)), { ph: 5, tip: 'NCLX', r: .24 });
    [['pdh', 238, 'PDH'], ['idh', 294, 'IDH3'], ['ogd', 350, 'OGDH']].forEach(([k, x, t], i) => l.body(k, W3(x, 306, 1.3), (g, id) => { if (i === 1) return Pr.blob(g, id, .23, { n: 4 }); for (let j = 0; j < 12; j++) g.ball(mul(fib(12, j), .19), .11, j % 2 ? LT : BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: j + i }); }, { ph: 4, tip: t, r: .3 }));
    l.body('syn', W3(300, 372, 1.2), (g, id) => { Pr.pore(g, id, 8, .11, .045, .3); g.tube([[0, .1, 0], [0, .36, 0]], .045, { c: LT, m: P0(id), seg: 8, sub: 2 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ball([Math.cos(a) * .12, .42, Math.sin(a) * .12], .11, i % 2 ? BASE : LT, P0(id, 110), { lv: 2, amp: .12, fr: 2.2, seed: i }); } }, { ph: 4, tip: 'ATP-синтаза', r: .3 });
    l.body('mpt', W3(366, 352, 1.24), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, -.8)), () => Pr.pore(g, id, 10, .2, .055, .5)), { ph: 6, tip: 'пора перехода проницаемости', r: .32 });
  },
  hide: [B.glyL, B.lysL, B.mitL],
  view: ph => [[184, 156, 408, 398], [196, 8, 460, 260], [230, 160, 372, 262], [226, 188, 366, 296], [190, 226, 400, 396], [190, 176, 400, 396], [178, 156, 430, 412]][ph],
  draw(s, cond, o, ph) {
    const IP = '#1D4ED8', MC = '#0F766E', ND = '#CA8A04', NX = '#7C3AED', MP = '#7C2D12', IN = '#B45309', S2 = SC.S206.PH[ph].sig === 1 || ((cond === 'over' || cond === 'csa') && s.mdca >= 1), rc = S2 ? IP : GR, io = s.mdca >= 1, no = cond === 'mcu', op = s.mcuo >= 2 && !no;
    if (S2) { o.d('vp', [[318, 22], [336, 16], [354, 24], [296, 32]].map(([x, y]) => W3(x, y, 1)), { r: .1, c: IN, j: .08 }); o.d('vpb', [W3(330, 66, 1.56)], { r: .095, c: IN }); o.t('вазопрессин', W3(354, 24, 1), { c: IN, dx: 56, m: 1 }); }
    o.p('gr', { c: rc, a: S2 ? .85 : .25 }); o.t('рецептор V1a', W3(336, 94, 1.5), { c: S2 ? IP : SL, dx: 70, ph: 1, m: 1 }); o.p('plc', { c: '#3B82F6', a: S2 ? .75 : .06 }); o.t('PLC', 'plc', { k: 'in', c: IP, on: S2 ? 1 : 0 });
    if (S2) { o.d('ip3', many(9), { r: .058, c: IP, f: via([[338, 130], [388, 152], [372, 204], [306, 203]]), sp: .26 }); o.a('inf', W3(340, 128, 1.4), W3(308, 202, 1.5), { b: [1.05, .1], c: IP }); o.t('IP₃', W3(386, 158, 1.4), { c: IP, dx: 28, m: 1 }); }
    o.d('cy', [[396, 132], [428, 120], [418, 152], [226, 140], [204, 156], [446, 142], [186, 210], [416, 230], [180, 178], [432, 190]].slice(0, [0, 2, 5, 10][s.cyca]).map(([x, y]) => W3(x, y, 1.3)), { r: .052, c: CA_, j: .12 }); const cl = { mcu: 'подавлен MCU', fccp: 'FCCP + олигомицин', ip3r: 'блокатор IP₃R', over: 'длительный вход Ca²⁺', csa: 'избыток Ca²⁺ + CsA' }[cond]; if (cl) o.t(cl, W3(ph === 3 ? 262 : 240, ph === 3 ? 214 : 158, 1.3), { c: IN_, dy: ph === 1 ? -26 : -16, nl: 1, m: 1 });
    o.d('sto', Array.from({ length: [0, 7, 13, 20][s.erca] }, (_, i) => W3(232 + (i * 47.3) % 124, 170 + (i * 7) % 17, 1.12 + .06 * (i % 3))), { r: .055, c: CA_, j: .035 }); o.t('ЭПР (депо Ca²⁺)', W3(248, 176, 1.24), { c: '#1E5A85', nl: 1, dy: ph === 2 || ph === 3 ? 0 : -2, dx: -8, ph: 1, m: 1 });
    o.p('ip3r', { c: io ? IP : GR, a: io ? .85 : .25 }); o.t('IP₃R', 'ip3r', { c: io ? IP : SL, dx: -46, dy: 6, ph: 1, m: 1 }); if (cond === 'ip3r') block(o, 'ib', 294, 200, 1.52); o.p('vdac', { c: IP, a: .55 }); o.t('VDAC', 'vdac', { c: IP, dx: 48, dy: 4, m: ph === 2 || ph === 3 });
    o.d('mic', cloud([0, 5, 10, 18][s.mdca], 294, 215, 20, 6, 1.36, 18), { r: .05, c: CA_, j: .04 }); if (s.mdca >= 2) o.t('микрообласть', W3(312, 215, 1.36), { c: CA_, dx: 66, dy: -4, ph: 2, m: 1 }); if (io && s.erca < 3) o.d('rel', many(5), { r: .05, c: CA_, f: [W3(294, 184, 1.36), W3(294, 214, 1.42)], sp: .4 });
    o.p('mcu', { c: no ? GR : MC, a: no ? .3 : .85 }); for (const q of [-1, 1]) o.p('mi' + q, { at: W3(294 + q * (op ? 10 : 4.4), op ? 236 : 238, 1.26), c: '#F59E0B', a: .85 }); o.t('MCU', 'mcu', { c: no ? IN_ : MC, dx: 44, dy: 14, ph: 3, m: 1 }); o.t('MICU1', 'mi-1', { c: '#B45309', dx: -40, dy: -2, ph: 3, m: ph === 3 }); if (no) block(o, 'mb', 294, 249, 1.44);
    if (s.mca >= 1 && s.mcuo >= 1 && s.dpsi >= 1 && !no) { o.d('inn', many(3 + s.mcuo * 3), { r: .052, c: CA_, f: [W3(294, 218, 1.42), W3(294, 276, 1.42)], sp: .3 }); o.a('ca', W3(303, 222, 1.46), W3(303, 272, 1.46), { c: CA_ }); }
    o.d('mca', cloud([0, 4, 9, 16][s.mca], 296, 282, 34, 6, 1.36, 16), { r: .052, c: CA_, j: .035 }); o.d('tca', cloud([0, 3, 6, 9][s.tca], 226, 288, 11, 14, 1.2, 9), { r: .08, c: '#FDBA74', j: .006 }); if (s.tca >= 1) o.t('Ca²⁺ связан', W3(222, 290, 1.2), { c: '#C2410C', dx: -54, dy: -4, m: ph === 5 || ph === 6 });
    o.p('im', { c: '#1D4ED8', a: lvl([0, .08, .2, .34], s.dpsi) }); o.t(s.dpsi === 0 ? 'Δψm = 0' : s.dpsi === 1 ? 'Δψm ↓' : 'Δψm', W3(372, 288, 1.2), { c: s.dpsi === 0 ? IN_ : IP, nl: 1, ph: 6, m: 1 });
    o.p('ncl', { c: NX, a: .85 }); o.t('NCLX', 'ncl', { c: NX, dx: -44, dy: -6, ph: 5, m: 1 }); if (s.mca >= 1 && ph >= 4) { o.d('nx', many(3), { r: .05, c: CA_, f: [W3(256, 274, 1.4), W3(238, 224, 1.4)], sp: .18 }); o.a('mv', W3(258, 274, 1.42), W3(238, 226, 1.42), { c: NX }); }
    const pd = s.pdh >= 2, dh = s.mca >= 2; o.p('pdh', { c: ND, a: lvl([.02, .06, .55, .85], s.pdh) }); o.p('idh', { c: ND, a: dh ? .85 : .06 }); o.p('ogd', { c: ND, a: dh ? .85 : .06 }); o.phos('pp', pd ? [] : [W3(228, 296, 1.6)]); o.d('dca', dh ? [W3(303, 296, 1.6), W3(360, 296, 1.6)] : [], { r: .05, c: CA_, j: .006 }); o.t('PDH', 'pdh', { k: 'in', c: ND, on: pd, ph: 4, m: 1 }); o.t('IDH3', 'idh', { k: 'in', c: ND, on: dh, ph: 4, m: 1 }); o.t('OGDH', 'ogd', { k: 'in', c: ND, on: dh, ph: 4, m: 1 });
    const n = s.ndh; o.d('ndh', cloud([0, 4, 10, 18][n], 294, 338, 34, 6, 1.32, 18), { r: .058, c: '#E0B020', j: .035, e: 1 }); o.t('NADH' + (n >= 3 ? ' ↑' : n === 0 ? ' ↓' : ''), W3(326, 338, 1.32), { c: n ? '#92400E' : SL, dx: 44, dy: 4, ph: 4, m: 1 }); if (n >= 2) [[242, 320, 270, 332], [294, 320, 294, 329], [346, 320, 318, 332]].forEach(q => o.a('inf', W3(q[0], q[1], 1.5), W3(q[2], q[3], 1.5), { c: ND }));
    const at = s.atp; o.p('syn', { c: '#B45309', a: lvl([.05, .3, .6, .88], at) }); if (at) nucl(o, 'atp', at, 330, 376, 3, '#15803D'); o.t(at === 0 ? 'синтез ATP: нет' : 'синтез ATP' + (at === 1 ? ' ↓' : at >= 3 ? ' ↑' : ''), W3(300, 382, 1.3), { c: at === 0 ? IN_ : at >= 3 ? '#15803D' : SL, dy: 26, nl: 1, m: 1 });
    if (s.mpt >= 1) { const q = s.mpt >= 2; o.p('mpt', { c: MP, a: q ? .85 : .35 }); if (q) o.d('mpo', many(s.mpt * 3), { r: .052, c: CA_, f: [W3(352, 340, 1.4), W3(396, 374, 1.4)], sp: .3 }); o.t((q ? 'пора mPT открыта' : 'mPT: редко') + (cond === 'csa' ? ' (CsA)' : ''), 'mpt', { c: MP, dx: 50, dy: 40, ph: 6, m: 1 }); } else { o.p('mpt', { h: 1 }); if (cond === 'csa' && ph >= 4) o.t('CsA: пора закрыта', W3(366, 356, 1.3), { c: '#15803D', dx: 50, dy: 40, m: 1 }); }
  }
};

const SL7 = [[212, 262], [236, 262], [260, 262], [212, 282], [236, 282], [260, 282], [212, 302], [236, 302], [260, 302]], HFR = [0, .34, .5, .9];
LAY.S207 = {
  build(l) {
    l.body('mit', W3(272, 292, .8), (g, id) => mitoBig(g, id, 2.05, 1.32, { rz: .9, zc: .3, d: .18, cr: [[1.0, 1, .4], [1.4, -1, .4]] }), { ph: 3, tip: 'митохондрия', r: 1 });
    l.body('shelf', W3(268, 334, 1.12), (g, id) => g.sheet(50, 10, (u, v, w) => [mix(-1.42, 1.42, u), .03 * Math.sin(u * 9) + w * .07, mix(-.5, .12, v)], { co: PAL.cri, id, th: .14, lip: 130, kind: 0, rimc: PAL.cri }), { ph: 4, tip: 'внутренняя мембрана', r: .2 });
    SL7.forEach(([x, y], i) => l.body('d' + i, W3(x, y, 1.26), (g, id) => ringDna(g, id, .145), { ph: 3, tip: 'мтДНК', r: .17 }));
    l.body('rib', W3(306, 270, 1.26), (g, id) => { g.ball([0, -.06, 0], .19, BASE, P0(id, 120), { lv: 3, amp: .16, fr: 2.2 }); g.ball([.01, .16, .02], .13, LT, P0(id, 120), { lv: 3, amp: .16, fr: 2.2, seed: 2, s: [1.3, .8, .9] }); }, { ph: 1, tip: 'миторибосома', r: .26 });
    [[218, 'Ⅰ', .4], [248, 'Ⅱ', .24], [278, 'Ⅲ', .32], [308, 'Ⅳ', .3]].forEach(([x, t, w], i) => { l.body('c' + i, W3(x, 334, 1.2), (g, id) => cpx(g, id, w, [[-.06, .28, .02, .13], [.08, .3, 0, .12], [-.02, .46, .02, .1]]), { ph: 4, tip: 'комплекс ' + ['I', 'II', 'III', 'IV'][i], r: .3 }); if (i !== 1) l.body('m' + i, W3(x + 9, 334, 1.24), (g, id) => Pr.helices(g, id, [[0, 0, 0], [.07, .1, .01], [-.05, .12, 0]], .066, .46), { ph: 4, tip: 'субъединицы, закодированные в мтДНК', r: .2 }); });
    gene(l, 'ng', 486, 300, 1.7, 0, 'ядерные гены митохондриальных белков', { r: .1, w: .03 });
    [[300, 160, .42], [388, 124, .32], [396, 162, .32], [388, 200, .32]].forEach(([x, y, r], i) => l.body('q' + i, W3(x, y, 1.12), (g, id) => g.shell({ r: [r, r, r], dir: [.05, .1, 1], th: 1.15, t: .06, co: '#C9A7D8', ci: '#F3E9F8', id, lip: 120, seg: [44, 22] }), { ph: 6, tip: i ? 'клетка потомка' : 'клетка матери', r }));
  },
  hide: [B.lysL, B.glyL],
  view: ph => [[164, 222, 574, 366], [186, 226, 372, 366], [170, 222, 574, 366], [176, 226, 370, 366], [186, 256, 350, 366], [176, 226, 370, 366], [262, 100, 480, 222]][ph],
  draw(s, cond, o, ph) {
    const WT = '#0F766E', MU = '#DC2626', NU = '#1D4ED8', MT = '#0E7490', MV = '#7C3AED', RB = '#B45309', bad = s.c134 <= 1, n = [0, 3, 6, 9][s.ntot], nm = Math.round(n * HFR[s.het]);
    o.p('ng', { c: ['maint', 'gfm1'].includes(cond) ? IN_ : NU, a: .55 }); o.t('ядерные гены', W3(486, 292, NZ + .1), { c: NU, dy: -24, ph: ph === 2 ? 2 : 0, m: 1 }); o.t(cond === 'maint' ? 'DGUOK или MPV17: мутация' : cond === 'gfm1' ? 'GFM1 (трансляция): мутация' : ph === 1 ? 'белки трансляции и сборки комплексов' : ph === 2 ? 'POLG, TWNK, DGUOK, MPV17' : '≈1100 белков, весь комплекс II', W3(486, 304, NZ + .1), { c: cond === 'maint' || cond === 'gfm1' ? IN_ : ph === 2 ? '#9333EA' : NU, dy: 34, nl: 1, m: 1, w: 190 });
    o.d('imp', many(8), { r: .07, c: NU, f: via([[420, 306, .5], [388, 302, 1.2], [356, 298, 1.36]]), sp: .22 }); o.a('mv', W3(418, 298, .7), W3(366, 294, 1.35), { c: MV }); o.t('импорт', W3(394, 298, 1.1), { c: MV, dy: -20, ph: 0, m: 1 }); o.t('митохондрия (увеличено)', W3(272, 232, 1.2), { c: '#7C5A46', dy: -14, nl: 1, m: ph !== 6 });
    const mk = []; SL7.forEach(([x, y], i) => { const on = i < n, mut = i >= n - nm; o.p('d' + i, { h: on ? 0 : 1, c: mut ? MU : WT, a: .8 }); if (on && mut) mk.push(W3(x, y - 7.4, 1.36)); }); o.d('mk', mk, { r: .062, c: MU, j: .004 }); o.t(n ? 'мтДНК' : 'мтДНК нет', W3(236, n ? 254 : 284, 1.26), { c: n ? WT : IN_, dy: -20, nl: 1, ph: 3, m: 1 }); if (nm) o.t('с патогенным вариантом', 'd' + (n - 1), { c: MU, dx: 78, dy: 6, w: 128, ph: 3, m: ph === 3 || ph === 5 });
    const ro = s.trl >= 2; o.p('rib', { c: ro ? RB : GR, a: ro ? .75 : .2 }); o.t('миторибосома', 'rib', { c: ro ? RB : SL, dx: 58, dy: -22, ph: 1, m: 1 }); if (n && s.mrna >= 1) { o.r('mr', wav(270, 272, 1.36, 34, .05), { c: MT, w: .03 }); o.t('мРНК', W3(284, 270, 1.36), { c: MT, dy: -22, ph: 1, m: ph === 1 }); } if (s.trl >= 1 && n) { o.a('inf', 'rib', W3(308, 318, 1.4), { c: ro ? MT : GR }); o.d('pep', many(s.trl * 2), { r: .05, c: MT, f: [W3(306, 278, 1.44), W3(300, 322, 1.4)], sp: .25 }); } if (cond === 'gfm1') { block(o, 'gf', 306, 268, 1.56); }
    [0, 1, 2, 3].forEach(i => { const two = i === 1, gone = !two && s.c134 === 0, on = two ? s.c2 >= 2 : s.c134 >= 2; o.p('c' + i, { h: gone ? 1 : 0, c: on ? NU : GR, a: on ? .7 : .25 }); if (!two) o.p('m' + i, { h: gone || !on ? 1 : 0, c: '#14B8A6', a: .9 }); o.t(['I', 'II', 'III', 'IV'][i], W3([218, 248, 278, 308][i], 340, 1.3), { c: on ? NU : gone ? IN_ : SL, dy: 16, nl: 1, ph: 4, m: 1 }); });
    const st = !n ? 'мтДНК нет: I, III, IV не собираются' : bad && s.het >= 3 ? 'доля варианта выше порога: I, III, IV снижены' : bad && s.ntot <= 1 ? 'мало копий мтДНК: I, III, IV снижены' : bad ? 'синтез белков мтДНК снижен' : ph === 5 || (cond === 'halfcn' && ph >= 3) ? 'N(дик. тип) = N(всего) · (1 − h)' : s.het >= 1 ? 'вариант в части копий; функция сохранена' : ''; if (st && ph !== 6) o.t(st, W3(272, 362, 1.2), { c: bad ? IN_ : '#334155', dy: 18, nl: 1, m: 1, w: 230 });
    const inh = ph === 6 && s.hvar >= 2; [0, 1, 2, 3].forEach(i => o.p('q' + i, { h: inh ? 0 : 1 })); if (inh) { [[300, 158, 14, .5, 10], [388, 124, 10, .1, 10], [396, 162, 10, .55, 10], [388, 200, 10, .9, 10]].forEach(([x, y, r, f, k], i) => { const P = cloud(k, x, y, r * .86, r * .86, 1.36), m = Math.round(k * f); o.d('qw' + i, P.slice(m), { r: r * .0052, c: WT, j: .012 }); o.d('qm' + i, P.slice(0, m), { r: r * .0052, c: MU, j: .012 }); if (i) o.a('mv', W3(340, 161, 1.3), 'q' + i, { c: MV }); }); o.a('con', 'q0', W3(340, 161, 1.3), { c: MV }); o.t('мать', 'q0', { dy: 74, m: 1, nl: 1 }); o.t('горлышко', W3(340, 161, 1.3), { c: MV, dy: 30, m: 1 }); o.t('дети: разная доля', 'q2', { dx: 120, m: 1 }); }
    const dl = { rho0: 'ρ⁰-клетка: мтДНК нет', gfm1: 'GFM1 ⊣ трансляция на миторибосомах', maint: 'DGUOK / MPV17: истощение мтДНК', lowh: 'доля варианта ниже порога', halfcn: 'копий вдвое меньше, доля та же' }[cond]; if (dl && ph !== 6) o.t(dl, W3(272, 382, 1.2), { c: IN_, dy: 24, nl: 1, m: 1, w: 230 });
  }
};

const MF = [670, 352];
LAY.S213 = {
  build(l) {
    l.body('mit', W3(MF[0], MF[1], .8), (g, id) => mitoBig(g, id, .98, .58, { rz: .55, zc: .22, d: .11, cr: [[-.6, 1, .5], [-.3, -1, .5], [0, 1, .5], [.3, -1, .5], [.6, 1, .45]] }), { ph: 1, tip: 'митохондрия', r: .5 });
    [[-20, -26.5], [-4, -29], [12, -28]].forEach(([x, y], i) => l.body('pk' + i, W3(MF[0] + x, MF[1] + y + 2, 1.05), (g, id) => { g.tube([[0, -.16, 0], [0, .08, 0]], .05, { c: LT, m: [id, T_ROPE, 110, 0], seg: 8, sub: 3 }); g.ball([-.02, .17, .02], .12, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i }); g.ball([.07, .3, .02], .095, LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i + 3 }); }, { ph: 2, tip: 'PINK1', r: .2 }));
    for (let i = 0; i < 3; i++) l.body('mf' + i, W3(MF[0] + [-46, -40, -33][i], MF[1] + [-6, -15, -21][i], 1.0), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, [1.3, .9, .6][i])), () => { g.tube([[0, -.1, 0], [0, .16, .02]], .042, { c: LT, m: [id, T_ROPE, 110, 0], seg: 8, sub: 3 }); g.ball([0, .24, .02], .1, BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2 }); }), { ph: 6, tip: 'MFN2', r: .16 });
    l.body('prk', W3(MF[0] + 8, MF[1] + 30, 1.22), (g, id) => Pr.blob(g, id, .19, { n: 4 }), { ph: 4, tip: 'Parkin', r: .24 });
    l.body('p97', W3(612, 392), (g, id) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ball([Math.cos(a) * .15, Math.sin(a) * .15, 0], .1, i % 2 ? BASE : LT, P0(id, 120), { lv: 2, amp: .12, fr: 2, seed: i }); } }, { ph: 6, tip: 'p97', r: .24 });
    l.body('pro', W3(566, 412), (g, id) => prot26(g, id, .72), { ph: 6, tip: '26S-протеасома', r: .5 });
    for (let i = 0; i < 2; i++) l.body('op' + i, W3(MF[0] + [40, 48][i], MF[1] + [-22, -6][i], 1.2), (g, id) => { g.ball([0, 0, 0], .13, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i }); g.ball([.14, .08, .02], .1, LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i + 2 }); }, { ph: 7, tip: 'OPTN / NDP52', r: .18 });
    for (let i = 0; i < 2; i++) l.body('ul' + i, W3(MF[0] + [28, 60][i], MF[1] + [-42, -24][i], 1.24), (g, id) => Pr.blob(g, id, .11, { n: 3 }), { ph: 7, tip: 'ULK1 / WIPI1', r: .14 });
    l.body('ph', W3(MF[0] - 2, MF[1], .8), (g, id) => g.shell({ r: [1.42, 1.02, .85], n: 2, dir: norm([.55, .1, .85]), th: 1.18, t: .12, co: '#2F9C8F', ci: '#BFE6E0', id, lip: 125, seg: [90, 36], kind: 1, rimc: '#2F9C8F' }), { ph: 7, tip: 'фагофор (LC3)', r: 1 });
    l.body('lys', W3(668, 434, .9), (g, id) => lysoB(g, id, .42, '#A9BC6B', '#F1E3F3'), { ph: 8, tip: 'лизосома', r: .42 });
  },
  hide: [B.mitR, B.lysR],
  view: ph => [[604, 292, 738, 402], [604, 292, 738, 402], [612, 296, 730, 392], [612, 300, 736, 402], [612, 300, 736, 402], [612, 300, 736, 402], [530, 296, 738, 442], [574, 284, 748, 446], [574, 284, 748, 468]][ph],
  draw(s, cond, o, ph) {
    const PK = '#1D4ED8', PR = '#7C3AED', OP = '#0B5E8E', LC = '#0F766E', dead = s.dpsi === 0, [x, y] = MF; o.p('mit', dead ? { c: '#CBD5E1', a: .62 } : {}); o.t('митохондрия', W3(x, y + 6, 1.1), { dx: 0, dy: 0, nl: 1, ph: 0, m: ph < 7 || ph === 7 }); o.t(dead ? 'Δψm потерян' : 'Δψm есть', W3(x + 28, y - 26, 1.1), { c: dead ? '#B45309' : LC, dx: 54, dy: -18, ph: 1, m: 1 });
    const pk = s.pink1, act = s.pact >= 2, P = []; for (let i = 0; i < 3; i++) { const on = i < pk, at = l3(MF, [[-20, -24.5], [-4, -27], [12, -26]][i]); o.p('pk' + i, { at: on ? at : add(at, [0, .5, .2]), h: on ? 0 : 1, c: act ? PK : '#93C5FD', a: .85 }); if (on && act) P.push(add(at, [.13, .26, .14])); } if (pk > 0) o.t('PINK1', 'pk0', { c: PK, dx: -44, dy: -22, ph: 2, m: 1 }); else if (ph === 0) o.t('PINK1 расщепляется', W3(x - 14, y - 28, 1.1), { c: SL, dx: -40, dy: -26, m: 1 }); o.phos('pa', P, .055);
    const mf = s.mfn; for (let i = 0; i < 3; i++) o.p('mf' + i, { h: i < mf && s.recep < 2 ? 0 : 1, c: '#0891B2', a: .8 }); if (mf > 0 && s.recep < 2) o.t('MFN2', 'mf0', { c: '#0E7490', dx: -44, dy: -4, ph: 6, m: ph >= 5 });
    const tag = s.ubtag > 0 || s.parkin >= 2, U = []; if (tag) for (let c = 0; c < s.ubtag + 1; c++) for (let k = 0; k <= s.ubtag; k++) U.push(W3(x + 20 + c * 9, y + 26.5 - c * 3.4 + k * 6.5, 1.12)); o.d('ub', U, { r: .062, c: UB_, j: .01 }); o.d('ps', s.psub >= 1 ? U.slice(0, s.psub * 3).map(p => add(p, [.05, .04, .06])) : [], { r: .028, c: PH_, j: .01 }); if (tag) o.t('метка Ub', W3(x + 34, y + 30, 1.12), { c: '#A16207', dx: 46, dy: 22, ph: 3, m: 1 });
    const pr = s.parkin >= 2; o.p('prk', { at: pr ? W3(x + 6, y + 31, 1.22) : W3(x - 10, y + 60, 1.3), h: pr ? 0 : 1, c: PR, a: .85 }); if (pr) o.t('Parkin', 'prk', { c: PR, dx: -40, dy: 16, ph: 4, m: 1 });
    const mv = s.mfn <= 1 && s.ubtag >= 2; o.p('pro', { h: mv ? 0 : 1 }); o.p('p97', { h: mv ? 0 : 1, c: '#475569', a: .55 }); if (mv) { o.t('p97', 'p97', { c: '#475569', dy: -24, dx: -6 }); o.t('протеасома', 'pro', { c: '#475569', dy: 34, ph: 6, m: 1 }); o.a('mv', W3(x - 40, y + 8, 1.2), 'p97', { c: '#475569' }); o.a('mv', 'p97', 'pro', { c: '#475569' }); }
    const rc = s.recep, ul = s.ulk >= 2; for (let i = 0; i < 2; i++) { o.p('op' + i, { h: rc > 0 ? 0 : 1, c: OP, a: .85 }); o.p('ul' + i, { h: rc > 0 && ul ? 0 : 1, c: LC, a: .85 }); } if (rc > 0) { o.t('OPTN/NDP52', 'op1', { c: OP, dx: 56, dy: -2, ph: 7, m: 1 }); if (ul) o.t('ULK1/WIPI1', 'ul0', { c: LC, dx: 40, dy: -26, ph: 7, m: 1 }); }
    const f = rc >= 2; o.p('ph', { h: f ? 0 : 1 }); o.d('lc3', f ? Array.from({ length: 16 }, (_, i) => { const a = .9 + i / 15 * 4.5; return W3(x - 2 + 69 * Math.cos(a), y - 49 * Math.sin(a), .92); }) : [], { r: .05, c: '#134E4A', j: .006 }); if (f) o.t('фагофор (LC3)', W3(x - 62, y + 20, .95), { c: LC, dx: -36, dy: 14, ph: 7, m: 1 });
    const rd = s.redp; o.p('lys', { h: rd > 0 ? 0 : 1 }); if (rd > 0) { o.d('red', cloud(rd * 3, 668, 434, 10, 10, 1.36), { r: .062, c: '#DC2626', j: .02 }); o.a('mv', W3(x, y + 38, 1.4), 'lys', { c: '#6B7F2E' }); o.t('лизосома', 'lys', { c: '#6B7F2E', dx: 58, dy: 4, ph: 8, m: 1 }); }
  }
};
function l3(M, [x, y]) { return W3(M[0] + x, M[1] + y, 1.05); }
/* Слои S208, S209, S210, S211, S215: нагрузка ЭПР, KEAP1–NRF2, HIF, Hsp70 и протеасома, α1-антитрипсин */
/* полисома: мРНК и рибосомы; число рибосом — уровень инициации */
const riboB = (g, id) => { g.ball([0, .05, 0], .17, '#C98E8E', P0(id, 130), { lv: 3, amp: .16, fr: 2.2 }); g.ball([.01, -.14, .03], .12, '#DDB1AE', P0(id, 130), { lv: 3, amp: .16, fr: 2.2, seed: 2, s: [1.3, .75, .9] }); };
const ERX = 652, ERY = 246;
LAY.S208 = {
  build(l) {
    l.body('er', W3(ERX, ERY, .92), (g, id) => sack(g, id, [.98, 1.72, .62], 3.4, .3, { co: '#7FB2D9', ci: '#D9EAF6', t: .1, seg: [120, 36] }), { ph: 1, tip: 'ЭПР', r: 1 });
    l.body('pk', W3(604, 196, 1.24), (g, id) => sensor(g, id, 1), { ph: 2, tip: 'PERK', r: .4 }); l.body('a6', W3(603, 262, 1.24), (g, id) => sensor(g, id, 1), { ph: 4, tip: 'ATF6', r: .4 });
    [286, 308].forEach((y, i) => l.body('ir' + i, W3(700, y, 1.24), (g, id) => sensor(g, id, -1, .92), { ph: 3, tip: 'IRE1α', r: .36 }));
    [[640, 196], [660, 234], [646, 268]].forEach(([x, y], i) => l.body('mf' + i, W3(x, y, 1.18), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, 1.1 + i * .7)), () => strand(g, id, .56, .12, .045)), { ph: 1, tip: 'неправильно свёрнутый белок', r: .3 }));
    for (let i = 0; i < 3; i++) l.body('rb' + i, W3(272 + i * 28, 148, 1.4), riboB, { ph: 2, tip: 'рибосома', r: .22 });
    l.body('e2', W3(248, 150, 1.4), (g, id) => Pr.blob(g, id, .15, { n: 3 }), { ph: 2, tip: 'eIF2', r: .2 });
    l.body('a4', W3(400, 206), (g, id) => Pr.blob(g, id, .19, { n: 3 }), { ph: 2, tip: 'ATF4', r: .24 });
    l.body('a6f', W3(208, 232), (g, id) => Pr.blob(g, id, .17, { n: 3 }), { ph: 4, tip: 'ATF6f', r: .22 });
    l.body('sp', W3(178, 208, .9), (g, id) => { for (const s of [-1, 1]) g.ball([s * .12, 0, .02], .12, s > 0 ? LT : BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: s }); }, { ph: 4, tip: 'S1P, S2P', r: .2 });
    l.body('g34', W3(326, 214), (g, id) => { g.ball([-.17, .02, 0], .17, BASE, P0(id, 120), { lv: 3, amp: .15, fr: 2.2 }); g.ball([.03, -.06, .03], .13, BASE, P0(id, 120), { lv: 3, amp: .15, fr: 2.2, seed: 3 }); g.ball([.22, .02, 0], .16, LT, P0(id, 120), { lv: 3, amp: .15, fr: 2.2, seed: 5 }); }, { ph: 6, tip: 'GADD34·PP1', r: .3 });
    l.body('chop', W3(530, 326, NZ + .16), (g, id) => Pr.blob(g, id, .18, { n: 3 }), { ph: 7, tip: 'CHOP', r: .23 });
    gene(l, 'gn', 476, 286, 1.3, 5, 'гены ёмкости ЭПР', { r: .09, w: .026 });
  },
  hide: [B.mitC, B.mitU, B.lysR, B.rer, B.mitT],
  view: ph => [[232, 122, 750, 392], [580, 158, 770, 336], [226, 112, 736, 276], [540, 232, 780, 396], [160, 130, 764, 440], [190, 122, 760, 392], [226, 118, 500, 306], [190, 122, 760, 392]][ph],
  draw(s, cond, o, ph) {
    const PK = '#1D4ED8', IR = '#0F766E', A6 = '#B45309', GD = '#0369A1', CH = '#9333EA', MB = '#8A4B43', P = [];
    o.t('просвет ЭПР', W3(ERX, 176, 1.24), { c: '#1E5A85', nl: 1, dy: 0, ph: 1, m: 1 }); for (let i = 0; i < 3; i++) o.p('mf' + i, { h: i < s.misfold ? 0 : 1 }); if (s.misfold >= 2) o.t('неправильно свёрнутые', 'mf1', { c: MB, dx: 74, dy: -26, ph: 1, m: 1 });
    const pk = s.perk >= 2, cut = cond === 'nortcb' && ph >= 3, ir = s.xbp1s >= 1 || cut, a6 = s.atf6f >= 1; o.p('pk', { c: PK, a: lvl([.04, .3, .7, .9], s.perk) }); o.t('PERK', 'pk', { c: pk ? PK : SL, dy: -28, dx: -14, ph: 2, m: 1 }); if (pk) P.push(W3(583, 189, 1.45), W3(580, 204, 1.45));
    o.p('ir0', { at: W3(700, ir ? 286 : 298, 1.24), c: IR, a: ir ? .85 : .04 }); o.p('ir1', { at: W3(700, ir ? 308 : 298, 1.24), c: IR, a: .85, h: ir ? 0 : 1 }); o.t(ir ? 'IRE1α (олигомер)' : 'IRE1α', 'ir0', { c: ir ? IR : SL, dx: 62, dy: -22, ph: 3, m: 1 }); if (ir) P.push(W3(722, 279, 1.45), W3(722, 315, 1.45)); o.p('a6', { c: A6, a: a6 ? .85 : .04 }); o.t('ATF6', 'a6', { c: a6 ? A6 : SL, dx: -42, dy: -14, ph: 4, m: 1 });
    o.r('m', wav(238, 154, 1.34, 118, .05), { c: '#C0564A', w: .03 }); for (let i = 0; i < 3; i++) o.p('rb' + i, { at: i < s.transl ? W3(272 + i * 28, 148, 1.4) : W3(286 + i * 28, 122, 1.4), h: i < s.transl ? 0 : 1 }); o.t('трансляция', W3(300, 158, 1.4), { c: MB, dy: 26, ph: 2, m: 1 }); const ep = s.peif2a >= 2; o.p('e2', { c: ep ? PH_ : '#64748B', a: ep ? .4 : .25 }); if (ep) { P.push(W3(243, 143, 1.56)); o.t('eIF2α-P', 'e2', { c: PH_, dx: -14, dy: 28, ph: 2, m: 1 }); } if (pk && ep) o.a('cat', 'pk', 'e2', { b: [0, 1.0], c: PK }); o.phos('P', P, .068);
    const a4 = s.atf4 >= 2; o.p('a4', { h: a4 ? 0 : 1, c: PK, a: .85 }); if (a4) { o.t('ATF4', 'a4', { c: PK, dy: -28, ph: 2, m: 1 }); o.a('mv', 'a4', W3(462, 270, .4), { b: [.1, .2], c: PK }); }
    if (a6) { o.a('mv', W3(596, 276, 1.4), W3(182, 240, 1.2), { b: [0, -3.3], c: A6 }); o.t('ATF6α → Гольджи', W3(388, 408, 1.3), { c: A6, dy: 24, nl: 1, ph: 4, m: 1 }); } const f = s.atf6f >= 2; o.p('sp', { h: f ? 0 : 1, c: '#D97706', a: .7 }); o.p('a6f', { h: f ? 0 : 1, c: A6, a: .85 }); if (f) { o.t('S1P, S2P', 'sp', { c: A6, dx: -10, dy: -26, m: 1 }); o.t('ATF6f', 'a6f', { c: A6, dy: 28, dx: 14, ph: 4, m: 1 }); o.a('mv', 'a6f', W3(436, 288, .4), { b: [0, .4], c: A6 }); }
    if (cut) { o.r('xa', wav(712, 338, 1.4, 18, .06), { w: .034 }); o.r('xb', wav(744, 338, 1.4, 22, .06), { w: .034 }); o.t('мРНК XBP1 разрезана, части не сшиты', W3(738, 340, 1.4), { c: RNA_, dy: 34, dx: -12, w: 150, ph: 3, m: 1 }); }
    if (s.xbp1s >= 2) { o.r('x', wav(722, 338, 1.4, 44, .06), { w: .034 }); o.t('мРНК XBP1 → XBP1s', W3(744, 340, 1.4), { c: RNA_, dy: 28, dx: -6, ph: 3, m: 1 }); o.a('mv', W3(716, 344, 1.4), W3(552, 336, .4), { b: [0, -.75], c: IR }); }
    o.p('gn', { c: '#15803D', a: s.capacity >= 3 ? .6 : .2 }); o.t('гены ёмкости ЭПР', W3(476, 288, NZ + .1), { c: '#15803D', dy: 24, dx: 8, ph: 5, m: 1 }); const ch = s.chop >= 2; o.p('chop', { h: ch ? 0 : 1, c: CH, a: .85 }); if (ch) o.t('CHOP', 'chop', { c: CH, dy: 26, ph: 7, m: 1 });
    const g3 = s.gadd34 >= 2; o.p('g34', { h: g3 ? 0 : 1, c: GD, a: .8 }); if (g3) { o.t('GADD34·PP1', 'g34', { c: GD, dy: 28, dx: 12, ph: 6, m: 1 }); o.a('mv', W3(420, 244, .6), 'g34', { b: [0, .15], c: GD }); o.a('inf', 'g34', 'e2', { b: [-.1, -.1], c: GD }); o.t('снимает P с eIF2α', W3(284, 188, 1.4), { c: GD, dx: -52, dy: 12, m: ph === 6 }); }
  }
};

LAY.S209 = {
  build(l) {
    l.body('keap', W3(296, 296), (g, id) => { for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ball([s * .3 + Math.cos(a) * .13, .1 + Math.sin(a) * .13, 0], .095, i % 2 ? LT : BASE, P0(id, 120), { lv: 2, amp: .12, fr: 2, seed: i }); } g.ball([s * .16, -.14, .02], .13, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: s }); } }, { ph: 0, tip: 'KEAP1 (димер)', r: .4 });
    l.body('cul', W3(296, 322), (g, id) => { g.tube([[-.5, -.02, 0], [-.2, .06, .02], [.15, .04, 0], [.5, -.06, .02]], .1, { c: '#B9C5D2', m: [id, T_ROPE, 100, 0], seg: 10, sub: 6 }); g.ball([.56, .02, .03], .11, '#CBD5E1', P0(id, 120), { lv: 2, amp: .14, fr: 2 }); }, { ph: 0, tip: 'CUL3–RBX1', r: .4 });
    l.body('nf', W3(326, 276), (g, id) => Pr.blob(g, id, .2, { n: 3 }), { ph: 0, tip: 'NRF2', r: .25 });
    for (let i = 0; i < 3; i++) l.body('fr' + i, W3([380, 372, 352][i], [272, 304, 234][i]), (g, id) => Pr.blob(g, id, .17, { n: 3 }), { ph: 3, tip: 'NRF2', r: .21 });
    l.body('pro', W3(230, 234), (g, id) => prot26(g, id, .78), { ph: 0, tip: '26S-протеасома', r: .55 });
    l.body('dna', [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: [W3(424, 312, NZ - .5), W3(438, 330, NZ - .1), W3(470, 336, NZ), W3(512, 336, NZ + .02), W3(552, 332, NZ - .1), W3(570, 314, NZ - .5)], r: .08, w: .024 }), { ph: 4, tip: 'ДНК', r: .2 });
    site(l, 'are', 462, 335, .5, '#7C3AED', '#C4B5FD', 4, 'ARE'); site(l, 'gen', 522, 335, .7, '#1F2937', '#64748B', 4, 'ген NQO1');
    l.body('nn', W3(456, 318, NZ + .12), (g, id) => Pr.blob(g, id, .19, { n: 3 }), { ph: 4, tip: 'NRF2 на ARE', r: .24 }); l.body('maf', W3(474, 320, NZ + .14), (g, id) => Pr.blob(g, id, .14, { n: 2 }), { ph: 4, tip: 'sMaf', r: .17 });
    for (let i = 0; i < 3; i++) l.body('en' + i, W3(396 + i * 22, 424), (g, id) => Pr.blob(g, id, .17, { n: 4 }), { ph: 5, tip: 'защитные ферменты', r: .21 });
    l.body('p62', W3(286, 352), (g, id) => { for (let i = 0; i < 5; i++) g.ball([(i - 2) * .13, .05 * Math.sin(i * 2), .02], .1, i % 2 ? LT : BASE, P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: i }); }, { ph: 6, tip: 'p62', r: .3 });
  },
  hide: [B.lysL, B.glyL],
  view: ph => [[176, 196, 400, 368], [232, 6, 420, 350], [176, 196, 400, 368], [240, 226, 540, 372], [400, 270, 576, 372], [360, 300, 580, 464], [220, 256, 400, 380], [176, 196, 580, 460]][ph],
  draw(s, cond, o, ph) {
    const EF = '#B45309', NF = '#1D4ED8', AR = '#0F766E', e = s.electrophile > 0, cy = s.keap1_cys >= 2, no = cond === 'keap1ko', un = cond === 'nrf2ko';
    if (e) { o.d('ef', [[300, 22], [326, 16], [270, 24], [250, 34]].map(([x, y]) => W3(x, y, 1)), { r: .1, c: EF, j: .09 }); o.t('парацетамол → NAPQI (CYP2E1 в ЭПР)', W3(326, 20, 1), { c: EF, dx: 60, dy: ph === 1 ? 22 : 14, m: 1, w: 180 }); o.d('eff', many(6), { r: .06, c: EF, f: via([[300, 104], [292, 180], [282, 276]]), sp: .24 }); }
    o.p('keap', { c: cy ? EF : SL, a: cy ? .5 : .15, h: no ? 1 : 0 }); o.p('cul', { h: no ? 1 : 0 }); if (!no) { o.t('KEAP1', W3(284, 290, 1.5), { c: cy ? EF : SL, dx: -52, dy: 0, ph: 0, m: 1 }); o.t('CUL3–RBX1', 'cul', { c: SL, dx: -40, dy: 26 }); if (cy) { o.d('cys', [[272, 288], [300, 286], [282, 306]].slice(0, s.keap1_cys).map(([x, y]) => W3(x, y, 1.52)), { r: .065, c: EF, j: .006 }); o.t('Cys–S', W3(272, 288, 1.52), { c: EF, dx: -30, dy: -26, ph: 1, m: 1 }); } else o.t('–SH', W3(274, 284, 1.5), { c: SL, dx: -22, dy: -22 }); } else o.t('нет KEAP1', W3(296, 300, 1.4), { c: IN_, dy: 20, m: 1, nl: 1 });
    o.p('nf', { at: W3(no ? 336 : 328, no ? 286 : 278, 1.4), c: NF, a: .88, h: un ? 1 : 0 }); if (!un) o.t('NRF2', 'nf', { c: NF, dx: 30, dy: 22, ph: 0, m: 1 }); else o.t('нет NRF2', W3(330, 278, 1.4), { c: IN_, dx: 40, dy: -20, m: 1 }); const fr = un ? 0 : Math.max(0, s.nrf2 - 1); for (let i = 0; i < 3; i++) o.p('fr' + i, { h: i < fr ? 0 : 1, c: NF, a: .8 });
    const ub = s.ubiq >= 2 && !no; o.d('ub', un ? [] : Array.from({ length: [0, 1, 3, 5][s.ubiq] }, (_, i) => W3(342 + i * 6.5, 266 - i * 3.4 + 3 * (i % 2), 1.52)), { r: .062, c: UB_, j: .01 }); if (s.ubiq >= 1 && !un && !no) o.t('Ub', W3(342 + 6.5 * Math.max(0, [0, 1, 3, 5][s.ubiq] - 1), 262, 1.5), { c: '#A16207', dx: 22, dy: -10, m: ph === 0 || ph === 2 }); o.p('pro', { h: ub ? 0 : 1 }); if (ub && !un) { o.a('mv', W3(318, 266, 1.45), 'pro', { b: [0, .5], c: SL }); o.d('pep', many(6), { r: .045, c: NF, f: [W3(226, 262, 1.4), W3(212, 296, 1.4)], sp: .3 }); } if (ub) o.t('протеасома', 'pro', { c: '#475569', dx: -64, dy: -10, ph: 0, m: 1 });
    if (s.nrf2_nuc >= 1 && !un) o.a('mv', W3(388, 290, 1.3), W3(448, 316, NZ + .3), { b: [.1, .12], c: NF }); o.t('ARE', 'are', { c: '#7C3AED', dy: 26, ph: 4, m: 1 }); o.p('nn', { h: s.are >= 1 && !un ? 0 : 1, c: NF, a: lvl([0, .4, .7, .92], s.are) }); o.p('maf', { h: s.are >= 1 && !un ? 0 : 1, c: AR, a: .8 }); if (s.are >= 1 && !un) { o.t('NRF2', 'nn', { c: NF, dy: -28, dx: -14, ph: 4, m: 1 }); o.t('Maf', 'maf', { c: AR, dy: -24, dx: 18, m: ph === 4 }); }
    for (let i = 0; i < 3; i++) o.r('n' + i, nas(512 + i * 9, 330, NZ + .12, i, .8), { on: i < s.nqo1_mrna ? 1 : 0 }); o.t('мРНК NQO1', W3(526, 322, NZ + .3), { c: s.nqo1_mrna ? RNA_ : SL, dx: 20, dy: s.nqo1_mrna ? -46 : 30, ph: 4, m: 1 });
    const en = s.enzymes; for (let i = 0; i < 3; i++) o.p('en' + i, { h: i < en ? 0 : 1, c: AR, a: .8 }); o.t('ферменты (NQO1, HO-1) ' + word(en), W3(418, 430, 1.3), { c: en >= 2 ? AR : SL, dy: 26, nl: 1, ph: 5, m: 1 }); o.d('gsh', cloud([0, 4, 8, 14][s.gsh], 512, 424, 22, 9, 1.4, 14), { r: .058, c: '#0D9488', j: .05 }); o.t('глутатион ' + word(s.gsh), W3(516, 424, 1.4), { c: s.gsh >= 2 ? AR : SL, dy: -26, dx: 26, ph: 5, m: 1 });
    const p6 = s.p62 >= 2; o.p('p62', { h: p6 ? 0 : 1, c: '#D97706', a: .8 }); if (p6) { if (!no) o.a('inh', 'p62', 'cul', { c: EF }); o.t('петля: p62 ⊣ KEAP1', 'p62', { c: EF, dy: 28, dx: 10, ph: 6, m: 1 }); } if (s.nrf2_mrna && ph === 3) o.t('мРНК гена NRF2 не меняется', W3(300, 240, 1.3), { c: SL, nl: 1 });
  }
};

LAY.S210 = {
  build(l) {
    const hx = (g, id) => { g.tube([[-.5, -.03, 0], [-.3, .06, .02], [-.1, -.05, .03], [.1, .05, .02], [.3, -.04, .02], [.5, .04, 0]], .075, { c: BASE, m: [id, T_ROPE, 110, 0], seg: 10, sub: 6 }); g.ball([-.36, .1, 0], .14, LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); g.ball([.38, .09, .02], .13, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: 2 }); };
    l.body('h0', W3(292, 178), hx, { ph: 0, tip: 'HIF-1α', r: .4 });
    l.body('phd', W3(298, 154), (g, id) => Pr.blob(g, id, .24, { n: 4 }), { ph: 0, tip: 'PHD', r: .3 });
    l.body('vhl', W3(382, 172), (g, id) => Pr.blob(g, id, .22, { n: 4 }), { ph: 1, tip: 'pVHL', r: .28 });
    l.body('pro', W3(382, 226), (g, id) => prot26(g, id, .6), { ph: 1, tip: '26S-протеасома', r: .42 });
    [[300, 250], [270, 270], [336, 262], [294, 294]].forEach(([x, y], i) => l.body('hf' + i, W3(x, y), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, .3 * (i - 1.5)), .82), () => hx(g, id)), { ph: 3, tip: 'HIF-1α', r: .34 }));
    l.body('dna', [0, 0, 0], (g, id) => Pr.dna(g, id, [], [], { P: [W3(420, 284, NZ - .5), W3(436, 302, NZ - .1), W3(470, 306, NZ), W3(520, 306, NZ + .02), W3(562, 302, NZ - .1), W3(580, 284, NZ - .5)], r: .08, w: .024 }), { ph: 3, tip: 'ДНК', r: .2 }); site(l, 'hre', 488, 306, .7, '#0EA5A4', '#99F6E4', 3, 'HRE');
    l.body('ha', W3(478, 286, NZ + .16), (g, id) => Pr.blob(g, id, .2, { n: 3 }), { ph: 3, tip: 'HIF-1α', r: .25 }); l.body('ar', W3(501, 287, NZ + .16), (g, id) => Pr.blob(g, id, .19, { n: 3 }), { ph: 3, tip: 'ARNT', r: .24 });
    l.body('fih', W3(550, 264, NZ + .2), (g, id) => Pr.blob(g, id, .19, { n: 3 }), { ph: 4, tip: 'FIH', r: .24 }); l.body('p3', W3(524, 246, NZ + .2), (g, id) => { Pr.blob(g, id, .24, { n: 5 }); g.ball([-.26, -.12, .02], .13, LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); }, { ph: 4, tip: 'p300/CBP', r: .32 });
  },
  hide: [B.lysL, B.glyL],
  view: ph => [[228, 122, 436, 212], [236, 128, 456, 270], [220, 126, 460, 330], [230, 226, 590, 344], [430, 216, 600, 330], [150, 118, 390, 330], [110, 10, 460, 270]][ph],
  draw(s, cond, o, ph) {
    const O2 = '#2A7FB8', HF = '#7C3AED', OH = '#0F766E', VH = '#D97706', on = s.o2 >= 2, oh = s.ohpro >= 2, W = (n) => [[150, 30], [200, 24], [250, 32], [300, 24], [350, 30], [176, 40], [226, 42]].slice(0, n).flatMap(([x, y]) => [W3(x, y, .9), W3(x + 5, y + 1, .93)]);
    o.d('o2', W([1, 2, 5, 7][s.o2]), { r: .075, c: O2, j: .03 }); o.t('O₂', W3(150, 30, .9), { c: on ? O2 : SL, dx: -30, m: 1 }); if (s.o2 >= 1) o.d('o2f', many(s.o2 * 3), { r: .055, c: O2, f: via([[280, 104], [286, 126], [294, 144, 1.6]]), sp: .24 }); if (ph === 0 || ph === 2 || ph === 6) o.t('O₂ в дольке: перипортальная зона выше, перивенозная ниже', W3(ph === 6 ? 230 : 330, ph === 6 ? 66 : 204, 1.4), { c: SL, dy: ph === 6 ? 0 : 6, nl: 1, w: 250 });
    const gone = s.pvhl >= 2 && oh && s.hif <= 1; o.p('h0', { c: HF, a: .7 }); o.t('HIF-1α', 'h0', { c: HF, dx: -48, dy: 8, ph: 0, m: 1 }); o.p('phd', { c: OH, a: oh ? .85 : .12 }); o.t('PHD', 'phd', { k: 'in', c: OH, on: oh, ph: 0, m: 1 }); if (oh) { o.d('oh', [W3(306, 173, 1.62)], { r: .08, c: OH, j: .004 }); o.t('Pro564-OH', W3(306, 173, 1.62), { c: OH, dx: 40, dy: -20, ph: 0, m: 1 }); }
    o.t(oh ? 'O₂ + 2-ОГ → сукцинат' : s.o2 <= 1 ? 'мало O₂: реакция медленнее' : s.succ >= 3 ? 'сукцинат/фумарат тормозят PHD' : 'PHD заторможена (миметик гипоксии)', W3(286, 192, 1.4), { c: oh ? OH : IN_, dy: 14, nl: 1, m: 1 });
    o.p('vhl', { h: s.pvhl < 2 ? 1 : gone ? 0 : 0, c: VH, a: gone ? .85 : .15 }); o.p('pro', { h: gone ? 0 : 1 }); if (gone) { o.t('pVHL', 'vhl', { c: '#B45309', dy: -28, dx: 10, ph: 1, m: 1 }); o.a('inf', W3(318, 177, 1.45), 'vhl', { c: VH }); o.d('ub', [[380, 189], [386, 195], [380, 201], [386, 207]].map(([x, y]) => W3(x, y, 1.5)), { r: .062, c: UB_, j: .008 }); o.t('Ub', W3(386, 198, 1.5), { c: '#A16207', dx: 24, m: ph === 1 }); o.t('протеасома', 'pro', { c: '#475569', dy: 34, ph: 1, m: 1 }); o.d('pep', many(6), { r: .045, c: HF, f: [W3(376, 244, 1.45), W3(354, 262, 1.4)], sp: .3 }); } else if (s.pvhl < 2) o.t('нет pVHL: не распознаётся', W3(372, 176, 1.4), { c: SL, nl: 1, m: 1, w: 130 }); else o.t('pVHL', 'vhl', { c: SL, dy: -26 });
    const n = s.hif >= 2 ? [0, 0, 2, 4][s.hif] : 0; for (let i = 0; i < 4; i++) o.p('hf' + i, { h: i < n ? 0 : 1, c: HF, a: .8 }); if (n) { o.t('HIF-1α накапливается', 'hf' + (n - 1), { c: HF, dy: 32, ph: 3, m: 1 }); o.a('mv', W3(344, 272, 1.4), W3(462, 284, .4), { b: [0, .2], c: HF }); }
    const a = s.arnt >= 2; o.p('ha', { h: a ? 0 : 1, c: HF, a: .88 }); o.p('ar', { h: a ? 0 : 1, c: '#0EA5A4', a: .85 }); if (a) { o.t('HIF-1α', 'ha', { c: HF, dy: -28, dx: -22, ph: 3, m: 1 }); o.t('ARNT', 'ar', { c: '#0F766E', dy: -28, dx: 8, ph: 3, m: 1 }); } o.t(a ? 'гены ответа на гипоксию (HRE)' : 'HRE', W3(492, 308, NZ + .1), { c: a ? '#334155' : SL, dy: 26, ph: 3, m: a }); for (let i = 0; i < 3; i++) o.r('n' + i, nas(530 + i * 8, 302, NZ + .12, i, .55), { on: i < s.target ? 1 : 0 });
    const hi = s.hif >= 2, fa = s.ohasn >= 2; o.p('fih', { h: hi ? 0 : 1, c: '#B45309', a: fa ? .85 : .08 }); o.p('p3', { h: hi ? 0 : 1, at: s.p300 >= 2 ? W3(500, 262, NZ + .1) : W3(524, 240, NZ + .2), c: '#15803D', a: s.p300 >= 2 ? .85 : .08 }); if (hi) { o.t('FIH', 'fih', { c: fa ? '#B45309' : SL, dx: 30, dy: 14, ph: 4, m: 1 }); o.t('p300', 'p3', { c: s.p300 >= 2 ? '#15803D' : SL, dy: -28, dx: 14, ph: 4, m: 1 }); if (fa) { o.d('oha', [W3(540, 256, NZ + .45)], { r: .07, c: '#B45309', j: .004 }); o.t('Asn803-OH', W3(540, 256, NZ + .45), { c: '#B45309', dx: 44, dy: -24, m: 1 }); o.a('inh', 'fih', 'p3', { c: '#B45309' }); } }
    if (s.succ >= 3) { o.d('suc', cloud(9, 206, 152, 14, 9), { r: .068, c: HF, j: .04 }); o.t('сукцинат, фумарат', W3(200, 152, 1.45), { c: HF, dy: -28, m: 1 }); o.a('inh', W3(224, 152, 1.45), 'phd', { c: '#B45309' }); }
  }
};

LAY.S211 = {
  build(l) {
    l.body('sub', W3(250, 170), (g, id) => strand(g, id, 1.05, .12, .045), { ph: 0, tip: 'развёрнутый белок', r: .3 });
    l.body('nbd', W3(246, 202), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .13, .1, 0], .16, s > 0 ? LT : BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s }); g.ball([s * .13, -.13, .02], .15, s > 0 ? BASE : LT, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s * 3 }); } }, { ph: 1, tip: 'Hsp70: нуклеотидный домен', r: .32 });
    l.body('sbd', W3(276, 192), (g, id) => { for (const s of [-1, 1]) g.ball([.02, s * .1, s * .02], .15, s > 0 ? LT : BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s }); g.tube([[-.34, -.1, 0], [-.18, -.04, .02], [-.06, 0, 0]], .045, { c: BASE, m: P0(id), seg: 7, sub: 4 }); }, { ph: 0, tip: 'Hsp70: субстрат-связывающий домен', r: .28 });
    const lid = (a, k, tip) => l.body(k, W3(284, 182, 1.42), (g, id) => g.at(mat([0, 0, 0], rotB(0, 0, a)), () => { for (const q of [-.045, .05]) g.tube([[0, 0, q], [-.18, .05, q], [-.38, .04, q]], .055, { c: q > 0 ? LT : BASE, m: [id, T_ROPE, 110, 0], seg: 9, sub: 5 }); }), { ph: 1, tip, r: .2 }); lid(-1.5, 'lo', 'крышка открыта'); lid(.12, 'lc', 'крышка закрыта');
    l.body('j', W3(216, 192), (g, id) => { g.ball([0, 0, 0], .13, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); g.ball([-.06, .2, .02], .14, LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: 3 }); }, { ph: 0, tip: 'J-белок', r: .22 });
    l.body('nef', W3(246, 226), (g, id) => Pr.blob(g, id, .17, { n: 3 }), { ph: 2, tip: 'NEF', r: .22 });
    l.body('fold', W3(206, 300), (g, id) => Pr.blob(g, id, .26, { n: 7 }), { ph: 3, tip: 'свёрнутый белок', r: .32 });
    l.body('chip', W3(324, 200), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .12, .02, 0], .14, s > 0 ? LT : BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: s }); g.ball([s * .1, -.2, .02], .11, s > 0 ? BASE : LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: s * 4 }); } }, { ph: 4, tip: 'CHIP', r: .26 });
    l.body('pro', W3(362, 340), (g, id) => prot26(g, id, 1.05), { ph: 6, tip: '26S-протеасома', r: .8 });
    l.body('sub2', W3(362, 292), (g, id) => strand(g, id, .7, .09, .045), { ph: 6, tip: 'белок у протеасомы', r: .2 });
  },
  hide: [B.lysL, B.glyL, B.mitL],
  view: ph => [[166, 146, 350, 244], [186, 148, 330, 240], [186, 148, 330, 244], [166, 146, 350, 330], [190, 142, 370, 240], [190, 142, 390, 240], [220, 142, 426, 392], [270, 264, 430, 424]][ph],
  draw(s, cond, o, ph) {
    const HS = '#1D7A5A', JJ = '#7C3AED', CH = '#C2410C', SB = '#8A4B43', un = s.unfold >= 1, held = s.hsp70 >= 2;
    const at7 = s.k48 >= 3 && s.proteo >= 2; o.p('sub', { h: un && !at7 ? 0 : 1, at: W3(held ? 262 : 252, held ? 178 : 168, held ? 1.44 : 1.36) }); if (un && !at7) o.t('развёрнутый белок', 'sub', { c: SB, dx: -62, dy: -20, ph: 0, m: 1 }); o.p('nbd', { c: HS, a: .75 }); o.p('sbd', { c: '#2C9A74', a: .7 }); o.p('lc', { h: held ? 0 : 1, c: '#0F5F46', a: .85 }); o.p('lo', { h: held ? 1 : 0, c: '#0F5F46', a: .85 }); o.t('Hsp70', 'nbd', { k: 'in', c: HS, on: 1, ph: 0, m: 1 });
    o.t(held ? 'крышка закрыта (ADP)' : 'крышка открыта (ATP)', held ? 'lc' : 'lo', { c: '#0F5F46', dx: 74, dy: held ? 34 : -4, ph: 1, m: 1 }); o.d('nt', [W3(243, 211, 1.62)], { r: .066, c: '#F59E0B', j: .004 }); o.d('ntp', (held ? [0, 1] : [0, 1, 2]).map(i => W3(247.2 + i * 3.8, 210.4, 1.63)), { r: .042, c: PH_, j: .004 });
    const j = un && s.hsp70 >= 1; o.p('j', { h: j ? 0 : 1, c: JJ, a: cond === 'jhpd' ? .25 : .85 }); if (j) o.t('J-белок (HPD)', 'j', { c: JJ, dx: -42, dy: 28, ph: 0, m: 1 }); const nf = s.nef >= 2; o.p('nef', { h: nf ? 0 : 1, c: '#F59E0B', a: .85 }); if (nf) o.t('NEF', 'nef', { c: '#B45309', dx: 34, dy: 8, ph: 2, m: 1 });
    const rf = s.refold >= 1; o.p('fold', { h: rf ? 0 : 1, c: '#15803D', a: .8 }); if (rf) { o.t('свёрнутый белок', 'fold', { c: '#15803D', dy: 32, ph: 3, m: 1 }); o.a('mv', W3(238, 220, 1.4), 'fold', { b: [-.15, 0], c: '#15803D' }); }
    const cp = s.chip >= 2; o.p('chip', { h: cp ? 0 : 1, c: CH, a: .85 }); if (cp) { o.t('CHIP', 'chip', { c: CH, dx: 40, dy: 8, ph: 4, m: 1 }); o.a('act', 'chip', W3(290, 194, 1.5), { c: CH }); }
    const n = [0, 1, 3, 4][s.k48], U = at7 ? [[350, 284], [342, 280], [334, 277], [326, 275]] : [[284, 172], [294, 168], [304, 165], [314, 163]]; if (n) { o.d('k48', U.slice(0, n).map(([x, y]) => W3(x, y, 1.5)), { r: .09, c: UB_, j: .008 }); o.t('цепь K48', W3(U[Math.min(1, n - 1)][0], U[0][1] - 4, 1.5), { c: '#A16207', dy: -32, dx: 26, ph: 5, m: 1 }); }
    o.t('26S (19S + 20S)', 'pro', { c: '#475569', dx: 76, dy: 0, ph: 6, m: 1 }); o.p('sub2', { h: at7 ? 0 : 1 }); if (at7 && ph === 6) o.t('развёрнутый белок', 'sub2', { c: SB, dx: 84, dy: -8, m: 1 }); if (s.k48 >= 2 && s.proteo < 3 && !at7) o.a('mv', W3([0, 290, 310, 320][s.k48], 168, 1.45), W3(366, 300, 1.45), { b: [.55, .3], c: JJ });
    if (s.proteo >= 2) { o.d('pep', many(s.proteo * 4), { r: .05, c: '#DC2626', f: [W3(360, 378, 1.4), W3(348, 410, 1.4), W3(366, 378, 1.4), W3(376, 410, 1.4)].reduce((a, p, i, L) => i % 2 ? a.concat([[L[i - 1], p]]) : a, []), sp: .34 }); o.t('пептиды', W3(362, 408, 1.4), { c: '#DC2626', dy: 18, nl: 1, ph: 7, m: 1 }); o.t('Rpn11 снимает цепь', W3(350, 306, 1.5), { c: '#475569', dx: -76, dy: 14, m: 1 }); if (s.proteo >= 3) o.d('ubf', many(4), { r: .075, c: UB_, f: [W3(346, 300, 1.55), W3(310, 270, 1.5)], sp: .16 }); }
  }
};

const EX = 664, EY = 236;
LAY.S215 = {
  build(l) {
    l.body('er', W3(EX, EY, .92), (g, id) => sack(g, id, [1.62, .84, .62], 3.6, .3, { co: '#7FB2D9', ci: '#D9EAF6', t: .1, seg: [120, 36] }), { ph: 0, tip: 'ЭПР', r: .8 });
    l.body('nhk', W3(630, 232, 1.26), (g, id) => { Pr.blob(g, id, .17, { n: 3 }); g.at(mat([0, -.02, .02], rotB(0, 0, .5)), () => strand(g, id, .72, .08, .036, BASE)); }, { ph: 0, tip: 'NHK — вариант α1-антитрипсина', r: .24 });
    l.body('cnx', W3(608, 234, 1.2), (g, id) => { g.tube([[-.1, -.42, 0], [-.18, -.12, .03], [-.12, .2, .04], [.08, .38, .03]], .07, { c: BASE, m: [id, T_ROPE, 110, 0], seg: 10, sub: 6 }); g.ball([-.02, -.46, 0], .13, LT, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); }, { ph: 1, tip: 'калнексин', r: .3 });
    l.body('hrd', W3(674, 195, 1.2), (g, id) => { Pr.pore(g, id, 8, .17, .055, .46); g.ball([.2, .3, .02], .11, LT, P0(id, 120), { lv: 2, amp: .14, fr: 2 }); }, { ph: 3, tip: 'HRD1', r: .3 });
    l.body('p97', W3(676, 158), (g, id) => { for (const q of [-.07, .08]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + q; g.ball([Math.cos(a) * .15, q, Math.sin(a) * .15], .095, i % 2 ? BASE : LT, P0(id, 120), { lv: 2, amp: .12, fr: 2, seed: i }); } }, { ph: 3, tip: 'p97', r: .25 });
    l.body('nc', W3(630, 156), (g, id) => { Pr.blob(g, id, .16, { n: 3 }); g.at(mat([0, .02, .02], rotB(0, 0, -.4)), () => strand(g, id, .8, .09, .036, BASE)); }, { ph: 4, tip: 'NHK в цитозоле', r: .24 });
    l.body('pro', W3(720, 166), (g, id) => prot26(g, id, .62), { ph: 4, tip: '26S-протеасома', r: .45 });
    l.body('atz', W3(640, 246, 1.24), (g, id) => { [[-.42, .1], [-.2, -.04], [.02, .08], [.24, -.05], [.45, .08], [-.05, -.24], [.17, -.32], [-.28, -.3]].forEach(([x, y], i) => g.ball([x, y, .03 * (i % 3)], .125, '#C26A24', P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: i })); g.tube([[-.42, .1, 0], [-.2, -.04, 0], [.02, .08, 0], [.24, -.05, 0], [.45, .08, 0]], .05, { c: '#9A4F16', m: P0(id), seg: 7, sub: 4 }); }, { ph: 5, tip: 'полимеры ATZ', r: .5 });
    l.body('fam', W3(694, 277, 1.18), (g, id) => { Pr.helices(g, id, [[-.12, 0, .06], [-.04, .06, 0], [.06, 0, 0], [.14, .05, -.05]], .052, .28); g.ball([.02, -.24, .02], .12, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); }, { ph: 6, tip: 'FAM134B', r: .24 });
    l.body('ves', W3(706, 316, 1.0), (g, id) => { g.shell({ r: [.3, .3, .3], dir: [.05, .15, 1], th: 1, t: .06, co: '#7FB2D9', ci: '#D9EAF6', id, lip: 130, seg: [48, 24] }); for (let i = 0; i < 5; i++) g.ball(mul(fib(5, i), .13), .075, '#C26A24', P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: i }); }, { ph: 6, tip: 'везикула ЭПР с ATZ', r: .3 });
    l.body('lys', W3(738, 334, .92), (g, id) => lysoB(g, id, .4, '#A9BC6B', '#F1E3F3'), { ph: 6, tip: 'лизосома', r: .4 });
    l.body('ph', W3(634, 326, .95), (g, id) => { cup(g, id, .5, 1.05, [.25, .35, 1], '#2F9C8F', '#BFE6E0', .11); for (let i = 0; i < 6; i++) g.ball(mul(fib(6, i), .19), .09, '#C26A24', P0(id, 120), { lv: 2, amp: .14, fr: 2, seed: i }); }, { ph: 7, tip: 'аутофагосома с ATZ', r: .5 });
  },
  hide: [B.mitC, B.mitU, B.lysR, B.mitR, B.rer],
  view: ph => [[576, 142, 754, 288], [576, 176, 700, 284], [576, 176, 716, 284], [590, 132, 742, 270], [590, 120, 772, 236], [578, 182, 750, 288], [600, 200, 778, 366], [578, 200, 778, 366]][ph],
  draw(s, cond, o, ph) {
    const NH = '#7C3AED', CN = '#0F766E', AZ = '#B45309', LY = '#6B7F2E'; o.t('просвет ЭПР', W3(712, 244, 1.24), { c: '#1E5A85', nl: 1, dy: 0, dx: 0, ph: 0, m: 1 }); o.t('цитозоль', W3(600, 182, 1.3), { c: SL, nl: 1, dy: -8 });
    const inn = s.cyto < 2 && s.atz === 0, mid = s.mann >= 2 && s.retro >= 2; o.p('nhk', { h: inn ? 0 : 1, at: mid ? W3(664, 222, 1.26) : W3(630, 232, 1.26), c: NH, a: .75 }); if (inn) { const [x, y] = mid ? [664, 222] : [630, 232]; o.t('NHK', 'nhk', { c: NH, dy: 32, ph: 0, m: 1 }); const M = s.mann >= 3 ? 4 : s.mann >= 2 ? 6 : 9, gx = [[0, -11], [0, -15.5], [-3.6, -19], [3.6, -19], [-6.4, -23], [-1, -23.4], [6.4, -23], [2.4, -26], [-4, -27]]; o.d('gly', s.gly >= 1 ? gx.slice(0, M).map(([a, b]) => W3(x + a, y + b, 1.42)) : [], { r: .045, c: UB_, j: .006 }); if (s.gly >= 1) o.t('N-гликан', W3(x + 3, y - 20, 1.42), { c: '#A16207', dx: 40, dy: mid ? 26 : -8, ph: 0, m: ph <= 2 }); }
    const cx = s.cnx >= 2 && inn; o.p('cnx', { h: cx ? 0 : 1, c: CN, a: .8, at: W3(610, 232, 1.2) }); if (cx) o.t('калнексин', 'cnx', { c: CN, dy: 34, dx: 6, ph: 1, m: 1 });
    const hr = s.mann >= 2; o.p('hrd', { h: hr ? 0 : 1, c: '#64748B', a: .5 }); if (hr) o.t('HRD1', 'hrd', { c: '#475569', dx: 42, dy: 14, ph: 3, m: 1 }); const u = s.ubq >= 2, r = s.retro >= 2; const cy = s.cyto >= 2; o.d('ub', u ? (cy ? [[640, 146], [647, 142], [654, 139], [661, 137]] : [[680, 184], [687, 180], [693, 175], [699, 170]]).slice(0, s.ubq + 1).map(([x, y]) => W3(x, y, 1.45)) : [], { r: .07, c: UB_, j: .008 }); if (u) o.t('Ub', W3(cy ? 654 : 696, cy ? 139 : 173, 1.45), { c: '#A16207', dx: cy ? 14 : 24, dy: cy ? -22 : 0, ph: 3, m: 1 }); o.p('p97', { h: u && r ? 0 : 1, c: '#475569', a: .55 }); if (u && r) o.t('p97', 'p97', { c: '#475569', dx: 4, dy: -28, ph: 3, m: 1 }); if (mid && inn) o.a('mv', W3(674, 214, 1.4), W3(676, 172, 1.4), { c: NH });
    o.p('nc', { h: cy ? 0 : 1, c: NH, a: .7 }); if (cy) o.t('NHK без гликана', 'nc', { c: NH, dx: -14, dy: -34, ph: 4, m: 1 }); const pr = s.prot >= 2; o.p('pro', { h: pr ? 0 : 1 }); if (pr) { o.t('протеасома', 'pro', { c: '#475569', dy: 32, dx: 6, ph: 4, m: 1 }); o.a('mv', W3(650, 160, 1.4), 'pro', { b: [0, -.35], c: '#475569' }); o.d('pep', many(6), { r: .045, c: NH, f: [W3(728, 186, 1.5), W3(744, 208, 1.5)], sp: .3 }); }
    const az = s.atz >= 1; o.p('atz', { h: az ? 0 : 1, s: lvl([.6, .75, .9, 1.05], s.atz) }); if (az) o.t('ATZ', 'atz', { c: AZ, dx: -48, dy: -14, ph: 5, m: 1 }); const el = s.erlad >= 2; o.p('fam', { h: el ? 0 : 1, c: LY, a: .75 }); o.p('ves', { h: el ? 0 : 1 }); o.p('lys', { h: el ? 0 : 1 }); if (el) { o.t('FAM134B', 'fam', { c: LY, dx: 58, dy: -6, ph: 6, m: 1 }); o.t('лизосома', 'lys', { c: LY, dy: 34, m: 1 }); o.a('mv', W3(662, 256, 1.45), W3(700, 302, 1.4), { b: [-.12, -.05], c: LY }); o.a('mv', 'ves', 'lys', { c: LY }); }
    const au = s.autoph >= 2; o.p('ph', { h: au ? 0 : 1 }); if (au) { o.t('аутофагия', 'ph', { c: CN, dy: 38, ph: 7, m: 1 }); o.a('mv', W3(640, 264, 1.45), 'ph', { c: CN }); }
  }
};
/* Слои S212, S214: аутофагический поток, повреждённая лизосома */
const APS = [[288, 338], [330, 316], [252, 300]];
LAY.S212 = {
  build(l) {
    l.body('hub', W3(250, 176, .9), (g, id) => lysoB(g, id, .42, '#EDB24F', '#FBEBC2'), { ph: 0, tip: 'лизосома', r: .42 });
    l.body('mt', W3(250, 146), (g, id) => g.at(mat([0, 0, 0], undefined, .8), () => mtorc(g, id)), { ph: 0, tip: 'mTORC1', r: .3 });
    l.body('ulk', W3(326, 200), (g, id) => Pr.kin(g, id, .23), { ph: 1, tip: 'ULK1', r: .3 });
    l.body('vps', W3(376, 234), (g, id) => { for (const s of [-1, 1]) { g.ball([s * .14, -.08 + .05 * s, 0], .15, s > 0 ? LT : BASE, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s }); g.ball([s * .27, .09, .02], .11, s > 0 ? BASE : LT, P0(id, 110), { lv: 3, amp: .14, fr: 2.2, seed: s * 4 }); } }, { ph: 2, tip: 'VPS34', r: .32 });
    l.body('pg', W3(330, 270, 1.0), (g, id) => cup(g, id, .46, 1.3, [.9, .12, .55], '#8A98AB', '#DCE3EB', .11), { ph: 2, tip: 'фагофор', r: .46 });
    APS.forEach(([x, y], i) => { const cg = (g, id) => { g.ball([-.1, -.05, 0], .1, '#A8A29E', P0(id, 120), { lv: 2, amp: .16, fr: 2 }); g.ball([.09, .06, .03], .085, '#78716C', P0(id, 120), { lv: 2, amp: .16, fr: 2, seed: 2 }); g.ball([.03, -.13, .02], .07, '#A8A29E', P0(id, 120), { lv: 2, amp: .16, fr: 2, seed: 4 }); };
      l.body('ao' + i, W3(x, y, 1.0), (g, id) => { cup(g, id, .36, 1.3, [.9, .2, .6], '#D6A21C', '#FEF3B0', .1); cg(g, id); }, { ph: 3, tip: 'растущий фагофор', r: .36 });
      l.body('ac' + i, W3(x, y, 1.0), (g, id) => { cup(g, id, .36, .92, [.05, .12, 1], '#E0AE1E', '#FEF3B0', .1); cg(g, id); }, { ph: 4, tip: 'аутофагосома', r: .36 }); });
    l.body('al', W3(360, 400, .9), (g, id) => lysoB(g, id, .46, '#DC5A50', '#FBD3CF', { th: 1.02 }), { ph: 5, tip: 'аутолизосома', r: .46 });
    l.body('cg', W3(360, 400, 1.2), (g, id) => { [[-.13, -.05, .1], [.1, .08, .09], [.04, -.14, .075], [-.06, .14, .07]].forEach(([x, y, r], i) => g.ball([x, y, 0], r, i % 2 ? '#78716C' : '#A8A29E', P0(id, 120), { lv: 2, amp: .16, fr: 2, seed: i })); }, { ph: 5, tip: 'груз', r: .2 });
    l.body('ly', W3(414, 430, 1.0), (g, id) => lysoB(g, id, .26, '#DC5A50', '#FBD3CF'), { ph: 4, tip: 'лизосома', r: .26 });
    l.body('tf', W3(380, 304), (g, id) => Pr.blob(g, id, .18, { n: 3 }), { ph: 7, tip: 'TFEB', r: .23 }); gene(l, 'gn', 494, 340, 1.1, 7, 'гены лизосом');
    [[452, 424], [474, 436], [496, 424]].forEach(([x, y], i) => l.body('nl' + i, W3(x, y, 1.05), (g, id) => lysoB(g, id, .2, '#EDB24F', '#FBEBC2'), { ph: 7, tip: 'новая лизосома', r: .2 }));
    l.body('agg', W3(212, 300), (g, id) => { for (let i = 0; i < 9; i++) g.ball(mul(fib(9, i), .17), .1, i % 2 ? '#78716C' : '#57534E', P0(id, 120), { lv: 2, amp: .2, fr: 2, seed: i }); }, { tip: 'агрегаты с убиквитином', r: .3 });
  },
  hide: [B.lysL, B.glyL, B.mit, B.mitL],
  view: ph => [[206, 124, 366, 226], [206, 124, 400, 226], [270, 176, 420, 312], [220, 244, 410, 372], [228, 288, 444, 456], [300, 350, 444, 456], [200, 120, 450, 456], [320, 280, 570, 464]][ph],
  draw(s, cond, o, ph) {
    const MT = '#0E7490', UL = '#9333EA', PI = '#15803D', LC = '#1D4ED8', AP = '#A16207', AL = '#DC2626', AA = '#0F766E', TF = '#9D174D', mo = s.mt >= 2, uo = s.ulk >= 2, pu = s.pulk >= 2, P = [];
    o.t('лизосома', 'hub', { c: '#B45309', dx: -60, dy: 10, ph: 0, m: 1 }); o.p('mt', { at: mo ? W3(250, 148, 1.24) : W3(304, 144), c: MT, a: mo ? .88 : .12 }); o.t('mTORC1', 'mt', { c: mo ? MT : SL, dy: -26, ph: 0, m: 1 });
    o.p('ulk', { c: UL, a: uo ? .88 : .1 }); o.t('ULK1', 'ulk', { k: 'in', c: UL, on: uo, ph: 1, m: 1 }); o.t(pu ? 'заторможена' : uo ? 'активна' : 'неактивна', 'ulk', { c: uo ? UL : SL, dx: -56, dy: 26 }); if (pu) { P.push(W3(338, 189, 1.56)); if (mo) o.a('cat', 'mt', 'ulk', { c: MT }); }
    const v = s.pi3p >= 2; o.p('vps', { c: PI, a: v ? .8 : .08 }); o.t('VPS34', 'vps', { c: v ? PI : SL, dx: 46, dy: -10, ph: 2, m: 1 }); if (uo && v) o.a('cat', 'ulk', 'vps', { c: UL }); o.phos('P', P);
    const g = s.ulk >= 2 || s.pi3p >= 1, lc = s.lc3 >= 2 && ph <= 3 && s.conj > 0; o.p('pg', { h: g ? 0 : 1 }); const ring = (x, y, r, n, a0, a1, z) => Array.from({ length: n }, (_, i) => { const a = mix(a0, a1, n > 1 ? i / (n - 1) : .5); return W3(x + r * Math.cos(a), y - r * Math.sin(a), z); }); if (g) { o.t('фагофор', 'pg', { c: '#475569', dx: -54, dy: 8, ph: 2, m: 1 }); if (v) { o.d('pi', ring(330, 270, 24, 6, 1.9, 4.6, 1.15), { r: .062, c: PI, j: .008 }); o.a('inf', 'vps', W3(342, 254, 1.4), { c: PI }); o.t('PI3P', W3(320, 291, 1.15), { c: PI, dy: 24, dx: -10, ph: 2, m: ph === 2 }); } if (lc) { o.d('lc', ring(330, 270, 19, 8, 1.7, 4.7, 1.32), { r: .052, c: LC, j: .008 }); o.t('LC3-II', W3(326, 252, 1.32), { c: LC, dx: -30, dy: -20, ph: 3, m: 1 }); } } if (cond === 'atg7' && g) o.t('LC3 нет на мембране', W3(330, 250, 1.3), { c: IN_, dy: -20, dx: -20, m: 1 });
    const n = [0, 1, 1, 3][s.ap], op = ph <= 3; for (let i = 0; i < 3; i++) { o.p('ao' + i, { h: i < n && op ? 0 : 1 }); o.p('ac' + i, { h: i < n && !op ? 0 : 1 }); } if (n) { o.t(op ? 'фагофор не замкнут' : 'аутофагосома', op ? 'ao0' : 'ac0', { c: AP, dx: -62, dy: 22, ph: op ? 3 : 4, m: 1 }); if (s.lc3 >= 2 && s.conj > 0) o.d('lca', APS.slice(0, n).flatMap(([x, y]) => ring(x, y, 19, 6, .9, 5.4, 1.12)), { r: .045, c: LC, j: .006 }); if (ph >= 3 && s.lc3 >= 2) o.a('mv', W3(322, 292, 1.35), W3(298, 320, 1.35), { c: UL }); }
    if (ph === 4 && cond === 'ctl') { o.d('stx', [W3(302, 351, 1.3)], { r: .08, c: '#B45309', j: .004 }); o.t('STX17', W3(302, 351, 1.3), { c: AP, dx: 40, dy: -4, m: 1 }); } const acid = cond !== 'baf'; o.p('ly', acid ? {} : { c: '#CBD5E1', a: .8 }); o.t('лизосома', 'ly', { c: acid ? '#B91C1C' : SL, dx: 8, dy: 26, m: ph === 4 });
    const al = s.al >= 1; o.p('al', { h: al ? 0 : 1, s: lvl([.8, .86, .95, 1.05], s.al) }); o.p('cg', { h: al && s.deg <= 1 ? 0 : 1 }); if (al) { o.t('аутолизосома', 'al', { c: AL, dx: -74, dy: 10, ph: 5, m: 1 }); if (s.ap >= 1) o.a('mv', op ? 'ao0' : 'ac0', 'al', { c: UL }); o.a('mv', 'ly', 'al', { c: UL }); } if (s.deg >= 2) { o.d('aa', many(s.deg * 4), { r: .055, c: AA, f: [[W3(368, 392, 1.4), W3(400, 366, 1.4)], [W3(364, 388, 1.4), W3(382, 354, 1.4)]], sp: .3 }); if (!(mo && ph >= 6)) o.t('аминокислоты', W3(392, 362, 1.4), { c: AA, dx: 40, dy: -14, m: 1 }); }
    if (mo && ph >= 6 && s.deg >= 1) { o.d('aar', many(12), { r: .055, c: AA, f: via([[384, 366], [398, 300], [398, 220], [350, 160], [286, 146]]), sp: .22 }); o.a('mv', W3(400, 214, 1.4), W3(280, 144, 1.4), { b: [.75, .7], c: AA }); o.t('аминокислоты', W3(402, 250, 1.4), { c: AA, dx: 56, m: 1 }); }
    const nu = s.tfn >= 2; o.p('tf', { at: nu ? W3(468, 322, NZ + .2) : W3(384, 306), c: TF, a: .85 }); o.t('TFEB', 'tf', { c: TF, dy: -26, ph: 7, m: 1 }); o.phos('pt', nu ? [] : [W3(395, 297, 1.55)]); o.p('gn', { c: '#1F2937', a: .1 }); if (nu) o.t('гены лизосом', W3(494, 342, NZ + .1), { dy: 24, dx: 16, ph: 7, m: 1 });
    const nl = s.lysP >= 2 ? (s.lysP >= 3 ? 3 : 2) : 0; for (let i = 0; i < 3; i++) o.p('nl' + i, { h: i < nl ? 0 : 1 }); if (nl) o.t('новые лизосомы', 'nl1', { c: '#B45309', dy: 26, dx: 20, ph: 7, m: 1 }); const ag = s.agg >= 2; o.p('agg', { h: ag ? 0 : 1 }); if (ag) { o.d('agu', cloud(6, 212, 300, 13, 12, 1.62), { r: .055, c: UB_, j: .006 }); o.t('агрегаты Ub', 'agg', { c: '#57534E', dy: -32, dx: -6, m: 1 }); }
    const dl = { cq: 'хлорохин ⊣ слияние', baf: 'бафиломицин A1 ⊣ V-ATPase', e64: 'E64d + пепстатин A ⊣ протеазы', atg7: 'нет ATG7: LC3 не присоединяется', ulki: 'MRT68921 ⊣ ULK1' }[cond]; if (dl) { const V = this.view(ph); o.t(dl, W3((V[0] + V[2]) / 2, V[3] - 6, 1.3), { c: IN_, nl: 1, m: 1 }); if (cond === 'ulki') block(o, 'ui', 320, 194); if (cond === 'cq' && ph >= 4) block(o, 'cqb', 318, 366, 1.5); if (cond === 'baf') block(o, 'bfb', 404, 422, 1.4); if (cond === 'e64' && al) block(o, 'eb', 362, 402, 1.5); }
  }
};

const LX = 702, LY_ = 302;
LAY.S214 = {
  build(l) {
    l.body('lys', W3(LX, LY_, .72), (g, id) => lysoB(g, id, .74, '#A9BC6B', '#F1E3F3', { dir: [.04, .12, 1], th: .95, t: .08 }), { ph: 1, tip: 'лизосома', r: .74 });
    for (let i = 0; i < 3; i++) l.body('hole' + i, W3(LX + [27, 20, -30][i], LY_ + [-22, 26, -16][i], 1.12), (g, id) => { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.ball([Math.cos(a) * .12, Math.sin(a) * .12, .02], .036, '#B45309', P0(id), { lv: 1 }); } }, { ph: 1, tip: 'повреждение мембраны', r: .15 });
    l.body('esc', W3(LX - 37, LY_ + 2, 1.0), (g, id) => { for (let k = 0; k < 3; k++) g.tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [-.05 - k * .075, Math.cos(a) * (.17 - k * .035), Math.sin(a) * (.17 - k * .035)]; }), .034, { c: k % 2 ? LT : BASE, m: [id, T_ROPE, 110, 0], seg: 7, sub: 3, closed: true }); }, { ph: 2, tip: 'ESCRT', r: .24 });
    l.body('er', W3(LX - 78, LY_ + 26, 1.0), (g, id) => g.sheet(30, 16, (u, v, w) => [.2 * Math.sin(u * Math.PI) - .1 + w * .1, mix(-.75, .75, u), mix(-.7, .32, v)], { co: '#7FB2D9', id, th: .2, lip: 110 }), { ph: 3, tip: 'ЭПР', r: .4 });
    for (let i = 0; i < 3; i++) l.body('gal' + i, W3(LX + [4, 20, -14][i], LY_ + [-31, -24, -27][i], 1.16), (g, id) => { for (const s of [-1, 1]) g.ball([s * .08, .02, 0], .1, s > 0 ? LT : BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2, seed: s + i }); }, { ph: 4, tip: 'галектин-3', r: .16 });
    l.body('tax', W3(LX + 12, LY_ + 44, 1.16), (g, id) => { g.ball([0, 0, 0], .13, BASE, P0(id, 120), { lv: 3, amp: .14, fr: 2.2 }); g.tube([[.05, -.05, 0], [.2, -.14, .02], [.34, -.1, 0]], .045, { c: LT, m: P0(id), seg: 7, sub: 5 }); }, { ph: 6, tip: 'TAX1BP1', r: .2 });
    l.body('ph', W3(LX, LY_, .72), (g, id) => g.shell({ r: [1.22, 1.16, .95], n: 2, dir: norm([.6, .1, .85]), th: 1.2, t: .12, co: '#2F9C8F', ci: '#BFE6E0', id, lip: 125, seg: [90, 36], kind: 1, rimc: '#2F9C8F' }), { ph: 7, tip: 'фагофор вокруг лизосомы', r: 1 });
    l.body('tf', W3(LX - 60, LY_ + 58), (g, id) => Pr.blob(g, id, .19, { n: 3 }), { ph: 8, tip: 'TFEB', r: .24 });
  },
  hide: [B.lysR, B.mitR, B.mitC],
  view: ph => [[614, 244, 762, 374], [634, 246, 762, 356], [628, 246, 762, 356], [596, 250, 760, 360], [634, 238, 762, 356], [634, 246, 772, 356], [634, 246, 772, 366], [618, 236, 772, 374], [500, 230, 772, 392]][ph],
  draw(s, cond, o, ph) {
    const DM = '#B45309', OL = '#6B7F2E', GA = '#7C3AED', LC = '#0F766E', dam = s.perm >= 2, acid = s.lyso >= 2, [x, y] = [LX, LY_]; o.p('lys', acid ? {} : { c: '#D9D3DE', a: .55 }); o.t(acid ? 'pH ≈ 4,5' : 'pH растёт', W3(x, y, 1.36), { c: acid ? OL : DM, nl: 1, m: 1 }); o.t('лизосома', W3(x + 6, y + 34, 1.1), { c: OL, dx: ph >= 6 ? 56 : 0, dy: 24, ph: 1, m: 1 });
    for (let i = 0; i < 3; i++) o.p('hole' + i, { h: i < s.perm ? 0 : 1 }); if (s.llome > 0) { o.d('ll', cloud(s.llome * 3, x, y - 6, 22, 15, 1.24, 9), { r: .055, c: DM, j: .03 }); o.t('LLOMe', W3(x - 14, y - 12, 1.24), { c: DM, dx: -66, dy: -34, ph: 1, m: 1 }); } if (dam) { o.d('hp', many(6), { r: .04, c: '#DB2777', f: [[W3(x + 20, y - 16, 1.3), W3(x + 42, y - 34, 1.3)], [W3(x + 14, y + 18, 1.3), W3(x + 30, y + 40, 1.3)]], sp: .3 }); if (ph >= 1 && ph <= 4) o.t('H⁺', W3(x + 42, y - 34, 1.3), { c: '#BE185D', dx: 14, dy: -8 }); }
    if (s.ca >= 2) { o.d('ca', cloud(s.ca * 3, x + 47, y + 2, 9, 18, 1.35, 9), { r: .062, c: '#2563EB', j: .05 }); o.t('Ca²⁺', W3(x + 48, y + 4, 1.35), { c: '#2563EB', dx: 24, dy: 14, ph: 2, m: 1 }); } const es = s.escrt >= 1; o.p('esc', { h: es ? 0 : 1, c: '#0EA5A4', a: lvl([0, .45, .7, .9], s.escrt) }); if (es) o.t('ESCRT', 'esc', { c: '#0F766E', dx: -38, dy: -20, ph: 2, m: 1 });
    const li = s.lipid >= 2; o.p('er', { h: li ? 0 : 1 }); if (li) { o.d('lip', many(9), { r: .058, c: '#D9A441', f: [[W3(x - 68, y + 18, 1.36), W3(x - 36, y + 12, 1.36)], [W3(x - 72, y + 30, 1.36), W3(x - 32, y + 22, 1.36)]], sp: .28 }); o.a('mv', W3(x - 68, y + 26, 1.4), W3(x - 34, y + 17, 1.4), { c: '#7C93AE' }); o.t('ЭПР', 'er', { c: '#1E5A85', dx: -18, dy: 44, ph: 3, m: 1 }); o.t('липиды', W3(x - 52, y + 22, 1.38), { c: '#92610E', dy: 26, m: ph === 3 }); }
    for (let i = 0; i < 3; i++) o.p('gal' + i, { h: i < s.gal ? 0 : 1, c: GA, a: .85 }); if (s.gal >= 1) o.t('галектин-3', 'gal0', { c: GA, dx: ph >= 7 ? 74 : 40, dy: -24, ph: 4, m: 1 }); o.d('lc', Array.from({ length: s.casm * 4 }, (_, i) => { const a = -1.2 + i * .52 + (i > 5 ? .3 : 0); return W3(x + 38.5 * Math.cos(a), y - 38.5 * Math.sin(a), .98); }), { r: .058, c: LC, j: .006 }); if (s.casm >= 1) o.t('LC3 (CASM)', W3(x + 38.5 * Math.cos(-1.2 + .52), y + 38.5 * Math.sin(1.2 - .52), .98), { c: LC, dx: 56, dy: 16, ph: 5, m: 1 });
    const ub = s.ub >= 2, nt = cond === 'notax'; o.d('ub', ub ? [[2, 37], [9, 37.5], [16, 36], [6, 43], [13, 43]].slice(0, s.ub + 2).map(([a, b]) => W3(x + a - 8, y + b, 1.14)) : [], { r: .064, c: UB_, j: .008 }); o.p('tax', { h: ub && !nt ? 0 : 1, c: UB_, a: .6 }); if (ub) o.t(nt ? 'Ub без TAX1BP1' : 'Ub и TAX1BP1', W3(x + 2, y + 44, 1.2), { c: '#A16207', dx: -40, dy: 28, ph: 6, m: 1 });
    const lf = s.lysophagy >= 2; o.p('ph', { h: lf ? 0 : 1 }); if (lf) o.t('лизофагия', W3(x - 54, y - 20, 1), { c: LC, dx: -30, dy: -30, ph: 7, m: 1 }); const nu = s.tfebN >= 2; o.p('tf', { at: nu ? W3(570, 296, NZ + .2) : W3(x - 62, y + 58), c: DM, a: .85 }); if (s.tfebN >= 1 || ph === 0) { o.t('TFEB' + (nu ? ' ↑ в ядре' : ''), 'tf', { c: DM, dx: nu ? -46 : 38, dy: nu ? -22 : 10, ph: 8, m: 1 }); if (nu) o.a('mv', W3(x - 52, y + 50, 1.35), 'tf', { b: [-.1, -.55], c: DM }); } else o.p('tf', { h: 1 });
  }
};
/* Интерактивная клетка раздела II · объёмная сцена на месте плоского рисунка. Режимы, этапы, условия, измерения, тексты и модель —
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
  if (!X) return { k: 'over', key: 'over', cap: 'Гепатоцит, раздел II · номера — места, где разбираются механизмы' };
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
function set(T, snap) {
  const l = P.k === 'mech' ? layer(P.sc) : null; W = l ? l.world : base.world; W.l = l; const n = P.c && P.c.length > 1 ? 2 : 1, old = split; const rc = q$('.c3-cv').getBoundingClientRect();
  let q = null; if (l) q = l.def.view(P.ph); split = 0; if (n > 1) { const w = q[2] - q[0], h = q[3] - q[1], [t, b] = edge(); split = Math.min(rc.width / 2 / w, (rc.height - t - b - 22) / h) >= Math.min(rc.width / w, (rc.height / 2 - t - 10) / h) ? 1 : 2; } q$('.c3-stage').dataset.split = split;
  for (let i = 0; i < 2; i++) { const v = V[i]; v.out = l ? l.state(stateAt(P.c[Math.min(i, n - 1)], P.ph), P.c[Math.min(i, n - 1)], P.ph) : null; v.dim = P.k === 'hid' ? .85 : l ? .42 : 0; v.l = l; if (snap || (i && !old)) settle(v); }
  setLabels(n); setArrows(n); view(T); wake(); loop(); }
/* поля сверху и снизу: шапка и кнопки не заслоняют место этапа */
function edge() { const c = q$('.c3-cap'), z = q$('.c3-zoom'), h = q$('.c3-stage').clientHeight; return [c.offsetTop + c.offsetHeight + 4, h - z.offsetTop + 4]; }
/* камера: место этапа помещается в сцену целиком при любой ширине */
function frameOf() { const l = W.l; if (l) { const q = l.def.view(P.ph); return { c: W3((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 1.1), w: (q[2] - q[0]) / 50, h: (q[3] - q[1]) / 50, yaw: l.def.yaw == null ? .05 : l.def.yaw, pitch: l.def.pitch == null ? .11 : l.def.pitch }; } return { c: [0, 0, .6], w: 16.6, h: 10.2, yaw: .2, pitch: .24 }; }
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
function particles(v, t) { const L = [], amp = still() ? 0 : 1;
  for (const key in v.D) { const d = v.D[key], o = d.t, n = d.a.length, ty = o.e ? T_E : T_P; for (let i = 0; i < n; i++) { const a = d.a[i]; if (a < .02) continue; let p, r = o.r * a;
      if (o.f) { const F = typeof o.f[0][0] === 'number' ? [o.f] : o.f, g = F[i % F.length], m = Math.ceil(n / F.length), u = (t * (o.sp || .2) + (i / F.length | 0) / m + (i % F.length) * .13 + .06) % 1; p = lerp3(g[0], g[1], u); if (o.bend) { const s = 4 * u * (1 - u); p = [p[0] + o.bend[0] * s, p[1] + o.bend[1] * s, p[2]]; } p = add(p, [.035 * Math.sin(i * 3.1 + t), .035 * Math.cos(i * 2.3 + t * .9), .03 * Math.sin(i)]); r *= sstep(0, .1, u) * (1 - sstep(.9, 1, u)); }
      else { const j = o.j, w = o.hop ? 1.5 : 1; p = d.q[i]; if (j) p = [p[0] + amp * j * Math.sin(t * w * (.9 + (i % 5) * .13) + i * 2.4), p[1] + amp * j * Math.sin(t * w * (.8 + (i % 7) * .1) + i * 1.7), p[2] + amp * j * .7 * Math.sin(t * w * (.7 + (i % 3) * .2) + i)]; }
      if (r > .004) L.push([p[0], p[1], p[2], r, o.c, 0, ty, 110]); } }
  for (const key in v.N) { const r = v.N[key]; if (r.a < .02) continue; const Q = spline(r.P, 5), w = r.t.w * (r.t.op ? .6 + .4 * r.t.op : 1); let m = 0, T = 0; for (let i = 1; i < Q.length; i++) T += len(sub(Q[i], Q[i - 1])); const stp = w * 1.25, end = T * r.a; let i = 1, acc = 0; for (let s = 0; s <= end && m < 90; s += stp, m++) { while (i < Q.length - 1 && acc + len(sub(Q[i], Q[i - 1])) < s) { acc += len(sub(Q[i], Q[i - 1])); i++; } const g = len(sub(Q[i], Q[i - 1])) || 1, p = lerp3(Q[i - 1], Q[i], clamp((s - acc) / g)), y = amp * .018 * Math.sin(t * 1.3 + s * 6 + key.length); L.push([p[0], p[1] + y, p[2] + y * .7, w, r.t.c, 0, T_P, 60]); } }
  return L; }
function resize() { const r = q$('.c3-cv').getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width < 700 ? 1.6 : 1.75) * qual; E.size(r.width * dpr, r.height * dpr); }
function wake() { poke = performance.now(); }
function loop() { if (on && !raf && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(ms) { raf = 0; if (!on || !vis || document.hidden) return; raf = requestAnimationFrame(frame); calm = !window.__fixed && !fly && !drag.on && ms - poke > 1500; if (calm && ms - last < 28) return; const dt = clamp((ms - last) / 1000 || .016, .001, .05); last = ms; now += RM.matches ? 0 : dt; draw(dt); }
function draw(dt) { if (!W) return; resize(); stepCam(dt); const n = split ? 2 : 1, rb = rbc(now); for (let i = 0; i < n; i++) { const v = V[i]; smooth(v, dt); v.balls = particles(v, now); v.discs = rb; }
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
const OB = []; function drawArrows() { OB.length = 0; const f = v => v.toFixed(1), hide = fly && fly.k < .7;
  arrows.forEach(({ a, i, e, op, tri, L }) => { const v = V[i], A = spot(v, a.A), Z = spot(v, a.Z), p = proj(A.p, i), z = proj(Z.p, i); if (hide || p[2] <= 0 || z[2] <= 0) { e.style.opacity = 0; return; }
    const md = add(lerp3(A.p, Z.p, .5), [a.b[0], a.b[1], 0]), c = proj(md, i), cx = 2 * c[0] - (p[0] + z[0]) / 2, cy = 2 * c[1] - (p[1] + z[1]) / 2, tr = (s, r, x, y) => { const l = Math.hypot(x - s[0], y - s[1]) || 1, k = Math.min(r, l * .42) / l; return [s[0] + (x - s[0]) * k, s[1] + (y - s[1]) * k]; };
    const s0 = tr(p, A.r * p[3] + (A.r ? 2 : 0), cx, cy), hd = tri === 'tri' ? 9 : tri === 'bar' ? 5 : 0, s1 = tr(z, Z.r * z[3] + (Z.r ? 3 : 0), cx, cy), dl = Math.hypot(cx - s1[0], cy - s1[1]) || 1, ux = (s1[0] - cx) / dl, uy = (s1[1] - cy) / dl, en = [s1[0] - ux * hd * .8, s1[1] - uy * hd * .8]; if (a.ob) OB.push(...[0, .5, 1].map(u => ({ x: mix(s0[0], en[0], u), y: mix(s0[1], en[1], u), w: Math.abs(en[0] - s0[0]) / 5 + 4, h: 7 })));
    const dd = `M${f(s0[0])},${f(s0[1])} Q${f(cx)},${f(cy)} ${f(en[0])},${f(en[1])}`; e.style.opacity = op; L[0].setAttribute('d', dd); L[1].setAttribute('d', dd); if (tri === 'tri') L[2].setAttribute('d', `M${f(s1[0])},${f(s1[1])} L${f(s1[0] - ux * 11 - uy * 5.2)},${f(s1[1] - uy * 11 + ux * 5.2)} L${f(s1[0] - ux * 11 + uy * 5.2)},${f(s1[1] - uy * 11 - ux * 5.2)} Z`); else if (tri === 'bar') L[2].setAttribute('d', `M${f(en[0] - uy * 8)},${f(en[1] + ux * 8)} L${f(en[0] + uy * 8)},${f(en[1] - ux * 8)}`);
    if (a.kind === 'cat' && !a.np) { const pd = L[L.length - 1], u = still() ? .5 : .3 + .4 * ((now * .45) % 1), w = 1 - u; pd.setAttribute('cx', w * w * s0[0] + 2 * w * u * cx + u * u * en[0]); pd.setAttribute('cy', w * w * s0[1] + 2 * w * u * cy + u * u * en[1]); } }); }

/* ---------- подписи ---------- */
const ANAT = [['синусоид (кровь)', W3(640, 14, .5)], ['эндотелий с окнами', W3(560, 58, 1.2)], ['желчный каналец', W3(96, 186, 1.5)], ['ядро', W3(500, 372, .4)], ['ЭПР', W3(640, 268, .6)], ['митохондрия', W3(232, 402, .5)], ['лизосома', W3(716, 300, .9)], ['гликоген', W3(566, 122, .5)], ['Гольджи', W3(162, 214, .6)], ['соседний гепатоцит', W3(16, 300, 1.2)]];
function specs(n) { const L = []; if (P.k === 'over') { ORDER.forEach((id, i) => { const [x, y] = SC[id].marker; L.push({ t: String(i + 1), id: 'pin' + i, p: W3(x, y, 1.45), k: 'pin', dx: 0, dy: 0, tip: `${KIND(id)}: ${SC[id].title}`, act: () => openScenario(id), i: 0 }); }); ANAT.forEach(([t, p]) => L.push({ t, p, k: 'lo', dx: 0, dy: 20, i: 0 })); return L; }
  if (P.k !== 'mech') return L; for (let i = 0; i < n; i++) V[i].out.tags.forEach((t, j) => L.push(Object.assign({}, t, { i, j, act: t.ph != null && !P.find && t.ph !== P.ph ? () => setPh(t.ph) : null }))); if (n < 2) [['синусоид (кровь)', W3(640, 14, .5)], ['ядро', W3(500, 379, .4)], ['желчный каналец', W3(96, 186, 1.5)]].forEach(([t, p]) => L.push({ t, p, k: 'lo', dx: 0, dy: 20, i: 0 })); return L; }
function setLabels(n) { const b = q$('.c3-labs'), w = q$('.c3-wires'), nx = new Map(); q$('.c3-tip').hidden = true;
  specs(n).forEach(s => { let key = s.i + '|' + (s.id || s.t) + '|' + (s.k === 'in' ? 'in' : ''); while (nx.has(key)) key += '+'; let l = labels.get(key); labels.delete(key); const tag = s.act ? 'BUTTON' : 'SPAN'; if (l && l.el.tagName !== tag) { l.el.remove(); l.w.remove(); l = null; }
    if (!l) { const el = document.createElement(tag); if (tag === 'BUTTON') { el.type = 'button'; if (s.k !== 'pin') el.tabIndex = -1; } const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="2.8"/>'; b.append(el); w.append(g); l = { el, w: g }; el.style.opacity = 0; }
    l.s = s; l.sz = null; l.w1 = 0; l.ci = null; l.el.className = 'c3-lb k-' + (s.k || 'ch') + (s.it ? ' it' : ''); l.el.style.setProperty('--c', s.c || 'var(--c3-soft2)'); l.el.innerHTML = s.k === 'pin' ? `<b>${es(s.t)}</b><span class="sr">${es(s.tip)}</span>` : (s.ic ? '<svg viewBox="0 0 26 14" aria-hidden="true"><g fill="#F6EBD6" stroke="#B08D57" stroke-width="1.5"><circle cx="7" cy="7" r="6"/><circle cx="19" cy="7" r="6"/></g><g fill="#6D80C0"><circle cx="7" cy="7" r="2.4"/><circle cx="19" cy="7" r="2.4"/></g></svg>' : '') + es(s.t).replace(/[^ ]*-[^ ]*/g, m => `<span class="nb">${m}</span>`); l.el.style.maxWidth = s.w ? (q$('.c3-cv').clientWidth > 560 ? s.w : Math.min(s.w, 164)) + 'px' : ''; l.el.onclick = s.act || null; if (s.k === 'pin') { l.el.onpointerenter = e => { if (e.pointerType !== 'touch') tip(s.tip, l.x, l.y - 34); }; l.el.onpointerleave = () => tip(); l.el.onfocus = () => tip(s.tip, l.x, l.y - 34); l.el.onblur = () => tip(); } nx.set(key, l); });
  labels.forEach(l => { l.el.remove(); l.w.remove(); }); labels = nx; }
function tip(t, x, y) { const e = q$('.c3-tip'); e.hidden = !t; if (!t) return; e.textContent = t; const r = E.rc; e.style.transform = `translate(${clamp(x - e.offsetWidth / 2, 6, Math.max(6, r.width - e.offsetWidth - 6)).toFixed(0)}px,${clamp(y - 10, 4, r.height - 32).toFixed(0)}px)`; }
/* рамка подписи в две строки — по ширине текста */
function snug(e) { if (e.offsetHeight > 30 && !e.style.width) { const r = document.createRange(); r.selectNodeContents(e); const L = []; for (const q of r.getClientRects()) { const m = (q.top + q.bottom) / 2, l = L.find(z => Math.abs(z.m - m) < 7); if (l) { l.a = Math.min(l.a, q.left); l.b = Math.max(l.b, q.right); } else L.push({ m, a: q.left, b: q.right }); } const w = Math.max(...L.map(l => l.b - l.a)), c = getComputedStyle(e); if (w > 20) e.style.width = Math.ceil(w + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth) + 2) + 'px'; } return [e.offsetWidth, e.offsetHeight]; }
function place() { const r = E.rc = q$('.c3-cv').getBoundingClientRect(), small = r.width < 560, hideAll = fly && fly.k < .72, B = [], F = []; drawArrows(); R.querySelectorAll('.c3-arr rect').forEach((e, i) => { const w = split === 1 ? r.width / 2 : r.width, h = split === 2 ? r.height / 2 : r.height, k = [split, w | 0, h | 0].join(); if (e.dataset.k === k) return; e.dataset.k = k; e.setAttribute('x', split === 1 ? i * w : 0); e.setAttribute('y', split === 2 ? i * h : 0); e.setAttribute('width', w); e.setAttribute('height', h); });
  const box = i => { const ww = split === 1 ? r.width / 2 : r.width, hh = split === 2 ? r.height / 2 : r.height; return [split === 1 ? i * ww : 0, split === 2 ? i * hh : 0, ww, hh]; }, bar = (s, up) => { const e = q$(s), w = e.offsetWidth / 2, h = e.offsetHeight / 2; return { x: e.offsetLeft + w, y: e.offsetTop + h, w: w + 3, h: h + 3, up }; }, Z = [bar('.c3-cap', -1), bar('.c3-zoom', 1)].concat(split ? ['.c3-sc.a', '.c3-sc.b'].map(s => { const b = bar(s, 1), hh = split === 2 ? r.height / 2 : r.height; b.up = b.y % hh > hh / 2 ? 1 : -1; return b; }) : []);
  labels.forEach(l => { const s = l.s, v = V[s.i], q0 = spot(v, s.p), q = proj(q0.p, s.i), bx = box(s.i); l.x = q[0]; l.y = q[1]; const pad = s.k === 'pin' ? 0 : 10; l.ok = q[2] > 0 && q[0] > bx[0] - pad && q[0] < bx[0] + bx[2] + pad && q[1] > bx[1] - pad && q[1] < bx[1] + bx[3] + pad; l.opt = !!(small || split) && !s.m && s.k !== 'pin' && s.k !== 'lo'; if (s.k === 'lo' && (small || split) && P.k !== 'over') l.ok = false; l.mode = '';
    if (s.k === 'in' && l.ok) { const R2 = q0.r * q[3] * 2; if (!l.w1) { l.el.classList.add('body'); l.el.style.width = ''; l.el.style.fontSize = '14px'; l.w1 = l.el.offsetWidth; } const fs = Math.min(R2 * .86 / l.w1 * 14, R2 * .42, 20); if (fs >= 11.5) { l.mode = 'body'; l.el.classList.add('body'); l.el.classList.toggle('off', !s.on); l.el.style.fontSize = fs.toFixed(1) + 'px'; const h = { l, x: q[0], y: q[1], w: l.w1 * fs / 28, h: fs * .62 }; if (Z.some(z => Math.abs(z.x - h.x) < z.w + h.w && Math.abs(z.y - h.y) < z.h + h.h - 4)) { l.ok = false; return; } F.push(h); return; } l.el.classList.remove('body', 'off'); l.el.style.fontSize = ''; l.dy = R2 / 2 + 6; }
    if (!l.ok) return; if (!l.sz || frames % 40 === 0) l.sz = s.k === 'pin' ? [36, 36] : snug(l.el); const w = l.sz[0] / 2 + 2, h = l.sz[1] / 2 + 2; if (s.k === 'pin') { B.push({ l, x: q[0], y: q[1], w, h, pin: 1 }); return; } if (s.k === 'pl') { l.mode = 'pl'; F.push({ l, x: q[0], y: q[1], w, h, fix: 1 }); return; }
    const k = small ? .8 : 1, dx = s.k === 'in' ? 0 : s.dx * k + (s.r ? Math.sign(s.dx) * s.r * q[3] : 0), dy = s.k === 'in' ? l.dy + h : s.dy * k, far = Math.abs(dx) > Math.abs(dy); B.push({ l, lo: s.k === 'lo', op: l.opt, x: q[0] + (far ? Math.sign(dx) * Math.max(Math.abs(dx), w + 4) : dx), y: q[1] + (!far && dy ? Math.sign(dy) * Math.max(Math.abs(dy), h + 4) : dy), w, h }); });
  const fit = b => { const bx = box(b.l.s.i), t = bx[1] + 4; b.x = clamp(b.x, bx[0] + b.w + 3, Math.max(bx[0] + b.w + 3, bx[0] + bx[2] - b.w - 3)); b.y = clamp(b.y, t + b.h, Math.max(t + b.h, bx[1] + bx[3] - b.h - 4)); }, hit = (a, b) => [a.w + b.w - Math.abs(a.x - b.x), a.h + b.h - Math.abs(a.y - b.y)];
  const A = B.filter(b => !b.lo && !b.op), O = F.concat(Z, OB), off = (a, x) => { const q = box(a.l.s.i); return x - a.w < q[0] + 2 || x + a.w > q[0] + q[2] - 2; }; A.forEach(fit);
  for (let n = 0; n < 18; n++) { let mv = false; for (let i = 0; i < A.length; i++) { const a = A[i]; for (const b of O) { const [ox, oy] = hit(a, b); if (ox <= 0 || oy <= 0) continue; mv = true; if (b.up) a.y -= oy * b.up; else if (oy <= ox || off(a, a.x + (a.x < b.x ? -ox : ox))) a.y += (a.y < b.y ? -1 : 1) * oy; else a.x += (a.x < b.x ? -1 : 1) * ox; } for (let j = i + 1; j < A.length; j++) { const b = A[j], [ox, oy] = hit(a, b); if (ox <= 0 || oy <= 0) continue; mv = true; if (oy <= ox || off(a, a.x + (a.x < b.x ? -ox : ox) / 2) || off(b, b.x + (a.x < b.x ? ox : -ox) / 2)) { const s = a.y < b.y || a.y === b.y ? 1 : -1; a.y -= s * oy / 2; b.y += s * oy / 2; } else { const s = a.x < b.x ? 1 : -1; a.x -= s * ox / 2; b.x += s * ox / 2; } } } A.forEach(fit); if (!mv) break; }
  /* предмет закрыт шапкой или кнопками, а свободного места для подписи нет — подпись не показывается */
  for (let i = A.length - 1; i >= 0; i--) { const a = A[i], l = a.l; if (Z.some(z => Math.abs(z.x - l.x) < z.w && Math.abs(z.y - l.y) < z.h) && O.concat(A).some(b => { if (b === a) return false; const h = hit(a, b); return h[0] > 1 && h[1] > 1; })) { l.ok = false; A.splice(i, 1); } }
  /* на узкой сцене и в сравнении остальные подписи встают только на свободное место рядом со своим предметом */
  const pt = A.map(b => ({ x: b.l.x, y: b.l.y, w: 5, h: 5 })); B.filter(b => b.op).forEach(b => { const l = b.l, q = box(l.s.i), g = (l.s.k === 'in' ? l.dy - 4 : 9), C = [[b.x - l.x, b.y - l.y], [0, g + b.h], [0, -g - b.h], [g + b.w, 0], [-g - b.w, 0], [g + b.w * .7, g + b.h], [-g - b.w * .7, g + b.h]], ok = (c, m) => { const p = { x: l.x + c[0], y: l.y + c[1], w: b.w + m, h: b.h + m }; return p.x - p.w > q[0] && p.x + p.w < q[0] + q[2] && p.y - p.h > q[1] && p.y + p.h < q[1] + q[3] && !O.concat(A, pt).some(a => { const h = hit(p, a); return h[0] > 0 && h[1] > 0; }); };
    if (l.ci == null || l.ci < 0 || !ok(C[l.ci], 0)) l.ci = C.findIndex(c => ok(c, 3)); if (l.ci < 0) { l.ok = false; return; } b.x = l.x + C[l.ci][0]; b.y = l.y + C[l.ci][1]; A.push(b); });
  B.filter(b => b.lo).forEach(b => { fit(b); if (O.concat(A).some(a => { const h = hit(a, b); return h[0] > 0 && h[1] > 0; }) || Math.hypot(b.x - b.l.x, b.y - b.l.y) > 60) b.l.ok = false; else A.push(b); });
  const pos = new Map(); A.concat(F).forEach(b => pos.set(b.l, b));
  labels.forEach(l => { const b = pos.get(l), o = b && l.ok && !hideAll ? 1 : 0; l.el.style.opacity = o; l.el.style.visibility = o ? '' : 'hidden'; if (!b) { l.w.style.opacity = 0; l.sx = null; return; } const f = l.mode || still() || l.sx == null ? 1 : .28; l.sx = l.sx == null ? b.x : l.sx + (b.x - l.sx) * f; l.sy = l.sy == null || f === 1 ? b.y : l.sy + (b.y - l.sy) * f; l.el.style.transform = `translate(${l.sx.toFixed(1)}px,${l.sy.toFixed(1)}px) translate(-50%,-50%)`;
    if (l.mode || l.s.nl || l.s.k === 'sm' || l.s.k === 'lo') { l.w.style.opacity = 0; return; } const ex = clamp(l.x, l.sx - b.w + 3, l.sx + b.w - 3), ey = clamp(l.y, l.sy - b.h + 3, l.sy + b.h - 3), far = Math.hypot(ex - l.x, ey - l.y); l.w.style.opacity = o && far > 8 ? 1 : 0; l.w.firstChild.setAttribute('d', `M${ex.toFixed(1)},${ey.toFixed(1)} L${l.x.toFixed(1)},${l.y.toFixed(1)}`); l.w.lastChild.setAttribute('cx', l.x); l.w.lastChild.setAttribute('cy', l.y); }); }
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
let whole = false; function toggleAll() { whole = !whole; if (!whole) { view(1); return; } const r = q$('.c3-cv').getBoundingClientRect(), a = r.width / r.height * (split === 1 ? .5 : split === 2 ? 2 : 1), tn = Math.tan(cam.fov / 2); goto({ t: [0, 0, .6], d: Math.max(8.3 / (tn * a), 5.4 / tn), yaw: .2, pitch: .24 }, 1); }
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
