/* Звук поезда на входной странице: всё синтезируется на месте (Web Audio), без звуковых файлов.
   Сцена на каждом кадре проезда вызывает EDUTrainSound.tick(...); кадры прекратились (вкладка скрыта, оформление выключено) — звук гаснет сам.
   Браузер не пускает звук до первого нажатия на страницу: до него показывается кнопка «Звук». Выбор «выключено» запоминается. */
(function () {
  'use strict';
  var KEY = 'edu-winter-sound', AC = window.AudioContext || window.webkitAudioContext, D = document, ctx = null, rig = null, btn = null, last = 0, timer = 0, sched = 0, ride = null;
  function off() { try { return localStorage.getItem(KEY) === 'off'; } catch (e) { return false; } }
  function setOff(v) { try { v ? localStorage.setItem(KEY, 'off') : localStorage.removeItem(KEY); } catch (e) {} }
  function Rig(c) {   // источники и шины; c — обычный или автономный контекст
    var sr = c.sampleRate, i, r = 0, nb = c.createBuffer(1, sr * 3, sr), n = nb.getChannelData(0), bb = c.createBuffer(1, sr * 3, sr), b = bb.getChannelData(0), ir = c.createBuffer(2, sr * 1.9, sr);
    for (i = 0; i < n.length; i++) { n[i] = Math.random() * 2 - 1; r = (r + 0.02 * n[i]) / 1.02; b[i] = r * 3.5; }
    for (var ch = 0; ch < 2; ch++) { var q = ir.getChannelData(ch); for (i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2) * (i < sr * 0.03 ? 0 : 1); }
    var g = function (v, to) { var x = c.createGain(); x.gain.value = v; if (to) x.connect(to); return x; }, pan = function (to) { if (!c.createStereoPanner) return g(1, to); var p = c.createStereoPanner(); p.connect(to); return p; };
    var lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.connect(c.destination); var out = g(0, lim), wet = c.createConvolver(); wet.buffer = ir; wet.connect(g(0.34, out)); var wetIn = g(1, wet);
    var pL = pan(out), pC = pan(out), loco = g(1, pL), cars = g(1, pC), horn = g(1, pL); loco.connect(g(0.35, wetIn)); horn.connect(g(0.9, wetIn));
    var noise = function (buf, t, d, to, type, f, Q, off) { var s = c.createBufferSource(), k = c.createBiquadFilter(), e = c.createGain(); s.buffer = buf; s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = Q; s.connect(k); k.connect(e); e.connect(to); s.start(t, off == null ? Math.random() * 2 : off); s.stop(t + d); return { e: e.gain, f: k.frequency }; };
    var thump = function (t, f0, f1, d, v, to) { var o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(e); e.connect(to); o.start(t); o.stop(t + d + 0.02); };
    return { out: out, pL: pL, pC: pC, c: c,
      chuff: function (t, k) { var v = (k % 4 === 0 ? 0.62 : 0.44) * (0.92 + 0.16 * Math.random()), a = noise(nb, t, 0.24, loco, 'bandpass', 620 + 90 * (k % 2), 0.7); a.e.setValueAtTime(0, t); a.e.linearRampToValueAtTime(v, t + 0.014); a.e.exponentialRampToValueAtTime(0.001, t + 0.22); a.f.setValueAtTime(980, t); a.f.exponentialRampToValueAtTime(430, t + 0.2); thump(t, 105, 52, 0.13, 0.30 * v, loco); },
      clack: function (t, v) { var a = noise(nb, t, 0.06, cars, 'bandpass', 1500 + 500 * Math.random(), 1.6); a.e.setValueAtTime(0.42 * v, t); a.e.exponentialRampToValueAtTime(0.001, t + 0.05); thump(t, 150, 62, 0.11, 0.62 * v, cars); thump(t, 385, 360, 0.05, 0.10 * v, cars); },
      rumble: function (t, d) { var a = noise(bb, t, d + 0.02, cars, 'lowpass', 190, 0.4); a.e.setValueAtTime(0, t); a.e.linearRampToValueAtTime(0.42, t + 0.05); a.e.setValueAtTime(0.42, t + d - 0.05); a.e.linearRampToValueAtTime(0, t + d); },
      whistle: function (t, d) {   // четыре голоса парового свистка (фа, ля, до, ре) с подъездом высоты и шипением
        var e = c.createGain(), lp = c.createBiquadFilter(), vib = c.createOscillator(), vg = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2500; lp.connect(e); e.connect(horn); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.5, t + 0.07); e.gain.setValueAtTime(0.5, t + d); e.gain.exponentialRampToValueAtTime(0.001, t + d + 0.22); vib.frequency.value = 5.3; vg.gain.value = 9; vib.connect(vg); vib.start(t); vib.stop(t + d + 0.3);
        [[349.2, 0.30], [440, 0.27], [523.3, 0.23], [587.3, 0.17]].forEach(function (q, j) { [[1, 1], [2, 0.22], [3, 0.10]].forEach(function (h) { var o = c.createOscillator(), a = c.createGain(), f = q[0] * h[0] * (1 + (j % 2 ? 1 : -1) * 0.0016); o.frequency.setValueAtTime(f * 0.93, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.13); o.frequency.setValueAtTime(f, t + d); o.frequency.exponentialRampToValueAtTime(f * 0.94, t + d + 0.22); vg.connect(o.detune); a.gain.value = q[1] * h[1]; o.connect(a); a.connect(lp); o.start(t); o.stop(t + d + 0.25); }); });
        var s = noise(nb, t, d + 0.25, e, 'bandpass', 1250, 0.8); s.e.setValueAtTime(0.09, t); } };
  }
  /* события проезда между секундами a и b; p = {dur, cps — выхлопов в секунду}; at(e) — время контекста */
  var HORN = [[0.5, 0.45], [1.35, 0.45], [2.2, 1.25]];
  function play(R, a, b, p, at) {
    var k, t; for (k = Math.ceil(a * p.cps); k / p.cps < b; k++) R.chuff(at(k / p.cps), k);
    var per = 1.12; for (k = Math.floor(a / per); k * per < b; k++) [[0, 1], [0.13, 0.85], [0.42, 0.72], [0.55, 0.62]].forEach(function (q) { t = k * per + q[0]; if (t >= a && t < b) R.clack(at(t), q[1]); });
    HORN.forEach(function (h) { if (h[0] >= a && h[0] < b) R.whistle(at(h[0]), h[1]); });
  }
  function level(e, dur) { return 0.85 * Math.min(1, 0.45 + e / 2.2) * Math.min(1, Math.max(0, (dur - e) / 3.2)); }
  function ensure() { if (!AC) return; if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {} ctx = new AC(); ctx.onstatechange = paint; } if (ctx.state !== 'running' && ctx.state !== 'closed') { var r = ctx.resume(); if (r && r.then) r.then(paint, function () {}); } }
  function gesture() { if (!off()) { ensure(); if (!ride && ctx) setTimeout(idle, 400); } }
  function idle() { if (!ride && ctx && ctx.state === 'running') ctx.suspend(); }
  if (AC) ['pointerup', 'touchend', 'keydown'].forEach(function (n) { D.addEventListener(n, function (e) { if (e.isTrusted && D.documentElement.classList.contains('wt-on') && !(btn && btn.contains(e.target))) gesture(); }, { capture: true, passive: true }); });
  function live() { return !!ctx && ctx.state === 'running' && !off(); }
  function paint() {
    if (!btn) return; var on = live(); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Выключить звук поезда' : 'Включить звук поезда'); btn.title = btn.getAttribute('aria-label');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' + (on ? '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>') + '</svg>' + (on ? '' : '<span>Звук</span>');
  }
  function show() {
    var host = D.querySelector('.preview'), tl = D.querySelector('.timeline'); if (btn || !host || !tl || !AC) return; btn = D.createElement('button'); btn.type = 'button'; btn.className = 'wt-snd'; btn.style.top = (tl.getBoundingClientRect().top - host.getBoundingClientRect().top - 54) + 'px';
    btn.addEventListener('click', function () { if (live()) { setOff(true); quiet(0.12); } else { setOff(false); ensure(); sched = 0; } paint(); }); host.appendChild(btn); paint();
  }
  function quiet(s) { if (rig) { var g = rig.out.gain, r = rig; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0, ctx.currentTime, s / 3); rig = null; setTimeout(function () { try { r.out.disconnect(); } catch (e) {} }, s * 1000 + 300); } }
  function stop() { clearInterval(timer); timer = 0; quiet(0.35); ride = null; sched = 0; if (btn) { btn.remove(); btn = null; } setTimeout(idle, 900); }
  window.EDUTrainSound = { Rig: Rig, play: play, level: level,
    state: function () { return { ride: !!ride, ctx: ctx && ctx.state, live: live(), rig: !!rig, gain: rig ? rig.out.gain.value : 0 }; },
    /* e — секунды от начала проезда, dur — длительность, cps — выхлопов в секунду, xl, xc — положение паровоза и середины состава, 0…1 ширины окна */
    tick: function (e, dur, cps, xl, xc) {
      if (!ride) { ride = { dur: dur, cps: cps }; if (!off()) ensure(); show(); timer = setInterval(function () { if (performance.now() - last > 350) stop(); }, 150); } last = performance.now(); if (!live()) return;
      if (!rig) { rig = Rig(ctx); sched = e; } var now = ctx.currentTime, to = Math.min(dur, e + 0.30), base = now - e; if (sched < e - 0.1) sched = e;
      if (to > sched) { play(rig, sched, to, ride, function (x) { return Math.max(now, base + x) + 0.02; }); while ((rig.rb || (rig.rb = e)) < to) { rig.rumble(Math.max(now, base + rig.rb), 1.05); rig.rb += 1; } sched = to; }
      var P = function (n, v) { if (n.pan) n.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, v * 1.6 - 0.8)), now, 0.08); }; P(rig.pL, xl); P(rig.pC, xc); rig.out.gain.setTargetAtTime(level(e, dur), now, 0.08);
    } };
})();
