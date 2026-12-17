'use strict';
/* =========================================================
   KLM Cut v1.3 — Motion: musik beat (phonk, jedag-jedug, house,
   trap, sinematik), preset gerak klip & teks, 30+ templat motion
   bertempo dengan slot media/teks/musik yang bisa diganti.
   ========================================================= */

/* ---------- musik beat tambahan ---------- */
MUSIC.push(
  { id: 'phonk', n: 'Phonk Drift', d: 32, bpm: 130, style: 'phonk' },
  { id: 'jedag', n: 'DJ Jedag-Jedug', d: 32, bpm: 128, style: 'jedag' },
  { id: 'house', n: 'Deep House', d: 32, bpm: 124, style: 'house' },
  { id: 'trap', n: 'Trap Keras', d: 32, bpm: 140, style: 'trap' },
  { id: 'cine', n: 'Sinematik Epik', d: 32, bpm: 90, style: 'cine' },
);
const MUSIC_BY = id => MUSIC.find(m => m.id === id);
function buildBeat(c, o, m) {
  const beat = 60 / m.bpm, st = beat / 4, bars = Math.floor(m.d / (beat * 4));
  const M = c.createGain(); M.gain.value = .85;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  M.connect(comp).connect(o);
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const kick = (t, v = 1, len = .35, f0 = 150) => tone(c, M, 'sine', f0, 40, t, len, .95 * v, .002);
  const clap = (t, v = 1) => { noiseHit(c, M, t, .16, 'bandpass', 1500, 0, .5 * v, .9); noiseHit(c, M, t + .012, .12, 'bandpass', 1800, 0, .35 * v, .9); };
  const hat = (t, v = 1, len = .035) => noiseHit(c, M, t, len, 'highpass', 8000, 0, .16 * v);
  const b808 = (t, n, len, glide) => {
    const os = c.createOscillator(); os.type = 'sine'; os.frequency.setValueAtTime(mtof(n), t); if (glide) os.frequency.exponentialRampToValueAtTime(mtof(glide), t + len * .6);
    const sh = c.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.2); } sh.curve = cv;
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55, t + .01); g.gain.setValueAtTime(.5, t + len * .7); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    os.connect(sh).connect(g).connect(M); os.start(t); os.stop(t + len + .05);
  };
  const stab = (t, notes, len, type = 'sawtooth', vol = .05, cut = 2200) => notes.forEach(n => {
    const os = c.createOscillator(); os.type = type; os.frequency.value = mtof(n);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(400, t + len);
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    os.connect(f).connect(g).connect(M); os.start(t); os.stop(t + len + .05);
  });
  const cowbell = (t, n) => { [1, 1.48].forEach(k => { const os = c.createOscillator(); os.type = 'square'; os.frequency.value = mtof(n) * k; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = mtof(n) * 1.2; f.Q.value = 3; const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .28); os.connect(f).connect(g).connect(M); os.start(t); os.stop(t + .3); }); };
  const pad = (t, notes, len, vol = .04) => notes.forEach(n => {
    const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(n); os.detune.value = (Math.random() - .5) * 14;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * .3); g.gain.linearRampToValueAtTime(.0001, t + len);
    os.connect(f).connect(g).connect(M); os.start(t); os.stop(t + len + .05);
  });
  const prog = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]];
  for (let b = 0; b < bars; b++) {
    const t0 = b * beat * 4, ch = prog[b % 4], root = ch[0] - 24;
    if (m.style === 'phonk') {
      [0, 6, 10].forEach(s => kick(t0 + s * st, 1, .3));
      [4, 12].forEach(s => clap(t0 + s * st));
      for (let s = 0; s < 16; s += 2) hat(t0 + s * st, s % 4 ? .7 : 1);
      b808(t0, root, beat * 1.5, root - 2); b808(t0 + 10 * st, root + 3, beat, root);
      const mel = [0, 3, 7, 10, 7, 3, 12, 10]; [0, 3, 6, 8, 10, 11, 13, 14].forEach((s, i) => cowbell(t0 + s * st, 72 + mel[(i + b) % 8]));
    } else if (m.style === 'jedag') {
      for (let i = 0; i < 4; i++) { kick(t0 + i * beat, 1, .28, 170); stab(t0 + i * beat + beat / 2, [root + 12], beat * .45, 'sawtooth', .16, 900); }
      [4, 12].forEach(s => clap(t0 + s * st, 1.1));
      for (let s = 0; s < 16; s++) hat(t0 + s * st, s % 2 ? .55 : .9);
      if (b % 2 === 1) [2, 6, 10, 14].forEach(s => stab(t0 + s * st, ch.map(n => n + 12), st * 1.6, 'square', .035, 3000));
      if (b % 4 === 3) noiseHit(c, M, t0, beat * 4, 'bandpass', 300, 6000, .25, 2);
    } else if (m.style === 'house') {
      for (let i = 0; i < 4; i++) { kick(t0 + i * beat, .95, .3); noiseHit(c, M, t0 + i * beat + beat / 2, .12, 'highpass', 6000, 0, .22); tone(c, M, 'sawtooth', mtof(root + 12), 0, t0 + i * beat + beat / 2, beat * .4, .12, .01); }
      [4, 12].forEach(s => clap(t0 + s * st, .9));
      [3, 6, 11, 14].forEach(s => stab(t0 + s * st, ch.map(n => n + 12), st * 2, 'sawtooth', .04, 2600));
    } else if (m.style === 'trap') {
      [0, 7, 10].forEach(s => kick(t0 + s * st, 1, .25));
      clap(t0 + 8 * st, 1.2);
      for (let s = 0; s < 16; s++) { hat(t0 + s * st, .8); if (s === 14 || s === 6) { hat(t0 + s * st + st / 3, .6); hat(t0 + s * st + st * 2 / 3, .6); } }
      b808(t0, root, beat * 2, b % 2 ? root + 5 : 0); b808(t0 + 10 * st, root + 7, beat * 1.2, root);
      if (b % 2 === 0) pad(t0, ch.map(n => n + 12), beat * 4, .025);
    } else if (m.style === 'cine') {
      pad(t0, [...ch, ch[0] - 12], beat * 4, .05);
      tone(c, M, 'sine', 70, 35, t0, beat * 2, .9, .004); noiseHit(c, M, t0, 1.4, 'lowpass', 900, 120, .45);
      if (b % 2 === 1) for (let i = 0; i < 4; i++) tone(c, M, 'triangle', mtof(ch[i % 3] + 24), 0, t0 + i * beat, beat * .8, .06);
      if (b % 4 === 3) { noiseHit(c, M, t0 + beat * 2, beat * 2, 'bandpass', 200, 5000, .3, 1.5); for (let i = 0; i < 8; i++) kick(t0 + beat * 2 + i * beat / 4, .3 + i * .08, .12, 120); }
    }
  }
}
(() => { const orig = buildMusic; window.buildMusic = buildMusic = function (c, o, m) { return m.style ? buildBeat(c, o, m) : orig(c, o, m); }; })();

/* =========================================================
   PRESET GERAK — satu klik untuk klip video/foto
   ========================================================= */
const MP = {
  kf(c, prop, pts) { c.kf = c.kf || {}; const D = c.dur; c.kf[prop] = pts.map(([u, v]) => ({ t: clamp(u, 0, 1) * D, v })); },
  kfAbs(c, prop, pts) { c.kf = c.kf || {}; c.kf[prop] = pts.filter(([t]) => t <= c.dur + 1e-3).map(([t, v]) => ({ t: clamp(t, 0, c.dur), v })); },
  fx(c, id, int = 1, speed = 1) { c.fx = (c.fx || []).filter(f => f.id !== id); c.fx.push({ id, int, speed }); },
  hit(id, start, dur, int = 1) { const c = newClip('effect', { fxId: id, start, dur, int, name: (EFFECTS.find(e => e.id === id) || {}).n }); c.trackId = freeTrackFor('effect', start, start + dur).id; P().clips.push(c); return c; },
  wobble(c, amt, n = 10, seed = 1) { const pts = []; for (let i = 0; i <= n; i++) pts.push([i / n, (Math.sin(i * 12.9898 * seed) * 43758.5453 % 1) * amt]); return pts; },
  curve(c, pts, id) { if (c.type === 'video') { Pro.setCurve(c, pts, id); return true; } return false; },
};
const MOTION_PRESETS = [
  /* Zoom */
  { id: 'zoom3d', cat: 'Zoom', n: '3D Zoom', css: 'm-zoom', f: c => { MP.kf(c, 'scale', [[0, 1], [1, 1.34]]); MP.kf(c, 'rotation', [[0, 0], [1, -2.5]]); MP.kf(c, 'y', [[0, .01], [1, -.02]]); MP.fx(c, 'tiltshift', .35); } },
  { id: 'punch', cat: 'Zoom', n: 'Zoom Hentak', css: 'm-pop', f: c => { MP.kfAbs(c, 'scale', [[0, 1.32], [.22, 1.0], [c.dur, 1.04]]); MP.fx(c, 'zoomPunch', .8, 1.2); } },
  { id: 'beatZoom', cat: 'Zoom', n: 'Zoom Detak', css: 'm-pulse', f: c => Smart.autoZoom(c, 'pulse', .14, true) },
  { id: 'crash', cat: 'Zoom', n: 'Crash Zoom', css: 'm-zoom', f: c => { MP.kf(c, 'scale', [[0, 1], [.8, 1.06], [1, 1.9]]); MP.fx(c, 'zoomblur', .25); } },
  { id: 'reveal', cat: 'Zoom', n: 'Mundur Pelan', css: 'm-zoomout', f: c => MP.kf(c, 'scale', [[0, 1.45], [1, 1]]) },
  { id: 'dolly', cat: 'Zoom', n: 'Dolly Vertigo', css: 'm-zoom', f: c => { MP.kf(c, 'scale', [[0, 1], [1, 1.28]]); MP.fx(c, 'fisheye', .3); } },
  /* Kecepatan */
  { id: 'velocity', cat: 'Kecepatan', n: 'Velocity', css: 'm-speed', f: c => { if (!MP.curve(c, [3, .35, .35, 3, .4], 'velocity')) MP.kf(c, 'scale', [[0, 1.25], [.3, 1], [.7, 1.02], [1, 1.3]]); MP.fx(c, 'motionblur', .35); } },
  { id: 'velocity2', cat: 'Kecepatan', n: 'Velocity Ganda', css: 'm-speed', f: c => { if (!MP.curve(c, [.4, 3, .4, 3, .4], 'velocity2')) MP.kf(c, 'scale', [[0, 1], [.25, 1.2], [.5, 1], [.75, 1.2], [1, 1]]); } },
  { id: 'smoothslow', cat: 'Kecepatan', n: 'Slow-mo Mulus', css: 'm-float', f: c => { if (!MP.curve(c, [1, .5, .3, .5, 1], 'smoothslow')) MP.kf(c, 'scale', [[0, 1], [1, 1.12]]); MP.fx(c, 'dreamy', .3); } },
  { id: 'hero', cat: 'Kecepatan', n: 'Momen Pahlawan', css: 'm-pop', f: c => { if (!MP.curve(c, SPEED_CURVES[1].pts, 'pahlawan')) { } MP.kf(c, 'scale', [[0, 1], [.45, 1], [.55, 1.18], [1, 1.1]]); } },
  { id: 'ramp', cat: 'Kecepatan', n: 'Ramp Kilat', css: 'm-speed', f: c => { if (!MP.curve(c, SPEED_CURVES[4].pts, 'kilatMasuk')) MP.kf(c, 'scale', [[0, 1.5], [.25, 1]]); } },
  /* Guncang */
  { id: 'shakeBeat', cat: 'Guncang', n: 'Guncang Beat', css: 'm-shake', f: c => { Smart.autoZoom(c, 'pulse', .1, true); MP.fx(c, 'shake', .55); } },
  { id: 'quake', cat: 'Guncang', n: 'Gempa', css: 'm-shake', f: c => MP.fx(c, 'quake', 1) },
  { id: 'handheld', cat: 'Guncang', n: 'Kamera Genggam', css: 'm-float', f: c => { c.scale = 1.08; MP.kf(c, 'x', MP.wobble(c, .012, 14, 1.3)); MP.kf(c, 'y', MP.wobble(c, .01, 14, 2.7)); MP.kf(c, 'rotation', MP.wobble(c, 1, 10, 4.1)); c.kfEase = 'smooth'; } },
  /* Putar */
  { id: 'spinIn', cat: 'Putar', n: 'Putar Masuk', css: 'm-spin', f: c => { MP.kfAbs(c, 'rotation', [[0, -120], [.35, 0]]); MP.kfAbs(c, 'scale', [[0, .2], [.35, 1]]); MP.kfAbs(c, 'opacity', [[0, 0], [.2, 1]]); } },
  { id: 'spin360', cat: 'Putar', n: 'Putar 360°', css: 'm-spin', f: c => { MP.kf(c, 'rotation', [[0, 0], [1, 360]]); c.scale = Math.max(c.scale || 1, 1.45); } },
  { id: 'swing', cat: 'Putar', n: 'Ayun', css: 'm-swing', f: c => { const pts = []; for (let i = 0; i <= 8; i++) pts.push([i / 8, i % 2 ? 4 : -4]); MP.kf(c, 'rotation', pts); c.scale = Math.max(c.scale || 1, 1.12); } },
  { id: 'tilt', cat: 'Putar', n: 'Naik Miring', css: 'm-float', f: c => { MP.kf(c, 'rotation', [[0, 3], [1, 0]]); MP.kf(c, 'y', [[0, .05], [1, -.03]]); MP.kf(c, 'scale', [[0, 1.12], [1, 1.12]]); } },
  /* Kilat */
  { id: 'flashIn', cat: 'Kilat', n: 'Flash Putih', css: 'm-flash', f: c => MP.hit('flash', c.start, .3, 1) },
  { id: 'glitchHit', cat: 'Kilat', n: 'Glitch Hit', css: 'm-glitch', f: c => { MP.hit('glitch', c.start, .35, 1); MP.hit('rgbsplit', c.start, .5, 1); } },
  { id: 'chroma', cat: 'Kilat', n: 'Zoom Kromatik', css: 'm-glitch', f: c => MP.fx(c, 'chromazoom', 1) },
  { id: 'strobe', cat: 'Kilat', n: 'Strobo H/P', css: 'm-flash', f: c => MP.fx(c, 'bwflash', 1) },
  /* Sinematik */
  { id: 'kenburns', cat: 'Sinematik', n: 'Ken Burns', css: 'm-zoom', f: c => Smart.autoZoom(c, 'ken', .2, true) },
  { id: 'float', cat: 'Sinematik', n: 'Melayang', css: 'm-float', f: c => { c.scale = 1.1; MP.kf(c, 'y', [[0, .015], [.5, -.015], [1, .015]]); c.kfEase = 'smooth'; } },
  { id: 'parallax', cat: 'Sinematik', n: 'Geser Parallax', css: 'm-slide', f: c => { MP.kf(c, 'scale', [[0, 1.18], [1, 1.22]]); MP.kf(c, 'x', [[0, .06], [1, -.06]]); } },
  { id: 'sweep', cat: 'Sinematik', n: 'Kilau Cahaya', css: 'm-flash', f: c => { MP.fx(c, 'lightsweep', .9); MP.kf(c, 'scale', [[0, 1], [1, 1.08]]); } },
  /* Masuk */
  { id: 'popIn', cat: 'Masuk', n: 'Pop Memantul', css: 'm-pop', f: c => { c.anim = Object.assign(c.anim || {}, { in: { id: 'bounce', dur: .45 } }); } },
  { id: 'dropIn', cat: 'Masuk', n: 'Jatuh', css: 'm-drop', f: c => { c.anim = Object.assign(c.anim || {}, { in: { id: 'drop', dur: .5 } }); } },
  { id: 'blurIn', cat: 'Masuk', n: 'Blur Masuk', css: 'm-fade', f: c => { c.anim = Object.assign(c.anim || {}, { in: { id: 'blurIn', dur: .6 } }); } },
  { id: 'elastic', cat: 'Masuk', n: 'Elastis', css: 'm-pop', f: c => { c.anim = Object.assign(c.anim || {}, { in: { id: 'elastic', dur: .7 } }); } },
];
const MOTION_BY = Object.fromEntries(MOTION_PRESETS.map(m => [m.id, m]));
/* jaga durasi slot templat tetap sesuai ketukan setelah kurva/kecepatan berubah */
function fitSlotDur(c) {
  if (!c.slotDur || c.type !== 'video') return;
  const m = mediaById(c.mediaId); if (!m) return;
  const want = c.slotDur, old = c.dur;
  const avail = Math.max(.05, (m.duration - (c.in || 0)) / clipAvgSpeed(c));
  if (avail < want - 1e-3) { const k = avail / want; if (c.curve) c.curve.pts = c.curve.pts.map(v => clamp(v * k, .1, 10)); else c.speed = clamp((c.speed || 1) * k, .2, 4); }
  c.dur = want;
  if (c.kf && old > 0 && Math.abs(old - want) > 1e-4) for (const k in c.kf) c.kf[k].forEach(f => f.t *= want / old);
}
const Motion = {
  clear(c) {
    if (c.kf) { delete c.kf.scale; delete c.kf.x; delete c.kf.y; delete c.kf.rotation; delete c.kf.opacity; }
    c.fx = (c.fx || []).filter(f => !['tiltshift', 'zoomPunch', 'zoomblur', 'fisheye', 'motionblur', 'dreamy', 'shake', 'quake', 'chromazoom', 'bwflash', 'lightsweep'].includes(f.id));
    if (c.curve && /velocity|smoothslow|pahlawan|kilatMasuk/.test(c.curve.id)) Pro.setCurve(c, null);
    if (c.anim) delete c.anim.in;
    c.motion = null; c.kfEase = 'linear';
  },
  apply(c, id, o = {}) {
    const pr = MOTION_BY[id]; if (!c || !pr) return;
    if (!['video', 'image'].includes(c.type)) { toast('Preset gerak untuk klip video/foto'); return; }
    if (!o.noHist) Hist.save();
    this.clear(c);
    c.kfEase = 'smooth';
    pr.f(c);
    c.motion = id;
    if (c.slotDur) { fitSlotDur(c); compactMain(); }
    Comp.invalidate();
    if (!o.quiet) { App.changed({ tl: true, insp: true }); toast('Preset "' + pr.n + '" diterapkan', null, 1400); }
  },
  remove(c) { Hist.save(); this.clear(c); App.changed({ tl: true, insp: true }); },
};

/* ---------- preset gerak teks (kinetik) ---------- */
const TEXT_MOTIONS = [
  { id: 'pop', n: 'Pop per kata', a: { in: { id: 'wordPop', dur: 1 } } },
  { id: 'type', n: 'Mesin ketik', a: { in: { id: 'typewriter', dur: 1.4 }, out: { id: 'typeout', dur: .6 } } },
  { id: 'karaoke', n: 'Karaoke', a: { loop: { id: 'karaoke', speed: 1 } } },
  { id: 'wave', n: 'Gelombang', a: { loop: { id: 'waveText', speed: 1 } } },
  { id: 'bounce', n: 'Memantul', a: { in: { id: 'bounce', dur: .5 }, out: { id: 'zoomOut', dur: .3 } } },
  { id: 'drop', n: 'Jatuh', a: { in: { id: 'drop', dur: .5 }, out: { id: 'slideD', dur: .35 } } },
  { id: 'slam', n: 'Hantam', a: { in: { id: 'zoomOut', dur: .25 }, loop: { id: 'shake', speed: .6 }, out: { id: 'zoomIn', dur: .25 } } },
  { id: 'blur', n: 'Blur halus', a: { in: { id: 'blurIn', dur: .7 }, out: { id: 'blurOut', dur: .5 } } },
  { id: 'slide', n: 'Geser tegas', a: { in: { id: 'slideL', dur: .35 }, out: { id: 'slideR', dur: .35 } } },
  { id: 'elastic', n: 'Elastis', a: { in: { id: 'elastic', dur: .8 } } },
  { id: 'beat', n: 'Detak', a: { in: { id: 'zoomIn', dur: .3 }, loop: { id: 'heartbeat', speed: 1 } } },
  { id: 'neon', n: 'Neon kedip', a: { in: { id: 'fade', dur: .3 }, loop: { id: 'blink', speed: .5 } }, s: { glow: { on: true, color: '#00e5ff', blur: 24 } } },
  { id: 'jelly', n: 'Jeli', a: { in: { id: 'swingIn', dur: .5 }, loop: { id: 'jelly', speed: 1 } } },
  { id: 'float', n: 'Melayang', a: { in: { id: 'slideU', dur: .5 }, loop: { id: 'float', speed: .8 } } },
];
const TextMotion = {
  apply(c, id) {
    const m = TEXT_MOTIONS.find(x => x.id === id); if (!m || c.type !== 'text') return;
    Hist.save();
    c.anim = deepClone(m.a);
    if (c.anim.in && /wordPop|typewriter/.test(c.anim.in.id)) c.anim.in.dur = Math.min(c.dur * .7, Math.max(.6, c.text.length * .05));
    if (m.s) Object.assign(c.style, deepClone(m.s));
    Comp.invalidateText(); App.changed({ tl: true, insp: true });
  },
};

/* =========================================================
   TEMPLAT MOTION — slot media/teks/musik bisa diganti
   ========================================================= */
const TS = {
  big: (o = {}) => Object.assign({ font: 'Anton', size: 130, bold: false, color: '#ffffff', stroke: { on: true, color: '#000000', w: 8 } }, o),
  impact: (o = {}) => Object.assign({ font: 'Bebas Neue', size: 170, bold: false, ls: 6, shadow: { on: true, color: '#000000', blur: 18, x: 0, y: 6, a: .7 } }, o),
  clean: (o = {}) => Object.assign({ font: 'Poppins', size: 52, bold: true, shadow: { on: true, color: '#000000', blur: 14, x: 0, y: 3, a: .65 } }, o),
  serif: (o = {}) => Object.assign({ font: 'Playfair Display', size: 90, italic: true, shadow: { on: true, color: '#000000', blur: 16, x: 0, y: 4, a: .6 } }, o),
  script: (o = {}) => Object.assign({ font: 'Great Vibes', size: 130, bold: false, shadow: { on: true, color: '#000000', blur: 16, x: 0, y: 4, a: .55 } }, o),
  pill: (bg = '#ffffff', col = '#111111', o = {}) => Object.assign({ font: 'Poppins', size: 46, bold: true, color: col, bg: { on: true, color: bg, a: 1, r: 40, p: 20 } }, o),
  mono: (o = {}) => Object.assign({ font: 'Courier New', size: 40, bold: true, color: '#ff9a3c', shadow: { on: true, color: '#000000', blur: 6, x: 0, y: 2, a: .8 } }, o),
};
const A = {
  pop: { in: { id: 'bounce', dur: .45 } }, zin: { in: { id: 'zoomIn', dur: .4 } }, zout: { in: { id: 'zoomOut', dur: .3 } },
  fade: { in: { id: 'fade', dur: .5 }, out: { id: 'fade', dur: .4 } }, up: { in: { id: 'slideU', dur: .45 } }, left: { in: { id: 'slideL', dur: .4 } },
  type: { in: { id: 'typewriter', dur: 1.2 } }, word: { in: { id: 'wordPop', dur: 1 } }, blur: { in: { id: 'blurIn', dur: .8 }, out: { id: 'fade', dur: .5 } },
};
const MOTION_TEMPLATES = [
  /* ---------------- TREN ---------------- */
  { id: 'velocity', cat: 'Tren', n: 'Velocity Edit', ratio: '9:16', slots: 6, music: 'phonk', beats: [2, 2, 2, 2, 2, 4], bg: 'linear-gradient(135deg,#111827,#7c3aed)', ic: '⚡', css: 'm-speed', hint: 'Paling bagus dengan video aksi/gerak', build: T => {
    T.slots((c, i) => { c.fit = 'fill'; T.motion(c, 'velocity'); });
    T.hits('zoomPunch', .45, 1); T.hits('flash', .18, .8); T.filter('dramatis', 0, T.total(), .8);
  } },
  { id: 'jedag', cat: 'Tren', n: 'Jedag-Jedug DJ', ratio: '9:16', slots: 8, music: 'jedag', beats: [2, 2, 1, 1, 2, 2, 2, 4], bg: 'linear-gradient(135deg,#f43f5e,#7e22ce)', ic: '🔊', css: 'm-shake', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'shakeBeat'); });
    T.hits('zoomPunch', .4, 1); T.hits('chromazoom', .5, 1);
    T.text('JEDAG JEDUG', 0, T.beat(4), TS.impact({ size: 150, color: '#ffe14b' }), { y: -.32, anim: { in: { id: 'zoomOut', dur: .25 }, loop: { id: 'heartbeat', speed: 1 } }, label: 'Judul' });
  } },
  { id: 'zoom3d', cat: 'Tren', n: '3D Zoom Foto', ratio: '9:16', slots: 5, music: 'cine', beats: [4, 4, 4, 4, 4], bg: 'linear-gradient(135deg,#0ea5e9,#1e3a8a)', ic: '🌀', css: 'm-zoom', hint: 'Cocok untuk foto liburan', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'zoom3d'); }, 'crosszoom', .5);
    T.text('momen terbaik', T.beat(1), T.beat(6), TS.serif({ size: 80 }), { y: .3, anim: A.blur, label: 'Teks' });
  } },
  { id: 'photodump', cat: 'Tren', n: 'Photo Dump', ratio: '9:16', slots: 10, music: 'house', beats: [1, 1, 1, 1, 1, 1, 1, 1, 2, 4], bg: 'linear-gradient(135deg,#fde68a,#f472b6)', ic: '📷', css: 'm-flick', build: T => {
    T.slots((c, i) => { c.fit = 'fit'; c.scale = .82; c.rotation = [-4, 3, -2, 5, -3, 2, -5, 4, -1, 0][i % 10]; });
    T.project(p => { p.bg = Object.assign(p.bg || {}, { type: 'color', color: '#f5efe6' }); });
    T.text('photo dump ✨', 0, T.total(), TS.clean({ font: 'Pacifico', bold: false, size: 70, color: '#2b2b2b', shadow: { on: false } }), { y: -.42, anim: A.pop, label: 'Judul' });
    T.text('desember 2026', 0, T.total(), TS.clean({ size: 34, bold: false, color: '#555555', shadow: { on: false } }), { y: .43, anim: A.fade, label: 'Keterangan' });
  } },
  { id: 'beforeafter', cat: 'Tren', n: 'Sebelum & Sesudah', ratio: '9:16', slots: 2, labels: ['Sebelum', 'Sesudah'], durs: [2.6, 3.6], music: 'house', bg: 'linear-gradient(90deg,#64748b 50%,#f59e0b 50%)', ic: '↔️', css: 'm-wipe', build: T => {
    T.slots(c => { c.fit = 'fill'; }, 'wipeR', .5);
    T.hits('flash', .3, 1);
    T.text('SEBELUM', .1, 2.5, TS.pill('#111111', '#ffffff', { size: 44 }), { x: -.24, y: -.4, anim: A.left, label: 'Label 1' });
    T.text('SESUDAH ✨', 2.7, 3.5, TS.pill('#ffc93c', '#111111', { size: 44 }), { x: .2, y: -.4, anim: A.pop, label: 'Label 2' });
  } },
  { id: 'pov', cat: 'Tren', n: 'POV Story', ratio: '9:16', slots: 3, music: 'lofi', durs: [3, 3, 3], bg: 'linear-gradient(135deg,#475569,#0f172a)', ic: '👀', css: 'm-fade', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'handheld'); }, 'fade', .4);
    T.effect('grain', 0, T.total(), .5);
    T.text('POV: akhirnya liburan juga', .2, T.total() - .2, TS.clean({ size: 56, bg: { on: true, color: '#000000', a: .55, r: 12, p: 16 } }), { y: -.34, anim: A.type, label: 'Teks POV' });
  } },
  { id: 'dayinlife', cat: 'Tren', n: 'A Day in My Life', ratio: '9:16', slots: 6, music: 'house', beats: [4, 4, 4, 4, 4, 4], bg: 'linear-gradient(135deg,#fbbf24,#fb7185)', ic: '☀️', css: 'm-slide', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'parallax'); }, 'slideBlur', .35);
    const times = ['06.30', '08.00', '12.00', '15.30', '19.00', '22.00'];
    T.each((c, i) => T.text(times[i % times.length] + ' ☁️', c.start + .1, c.dur - .2, TS.mono({ size: 54, color: '#ffffff' }), { x: -.25, y: -.38, anim: A.left, label: 'Jam ' + (i + 1) }));
    T.text('a day in my life', 0, T.beat(4), TS.script({ size: 110 }), { anim: A.blur, label: 'Judul' });
  } },
  { id: 'glitch', cat: 'Tren', n: 'Glitch Beat', ratio: '9:16', slots: 6, music: 'trap', beats: [2, 2, 2, 2, 2, 4], bg: 'linear-gradient(135deg,#06b6d4,#a21caf)', ic: '📺', css: 'm-glitch', build: T => {
    T.slots(c => { c.fit = 'fill'; }, (i) => ['glitch', 'rgbT', 'pixel'][i % 3], .3);
    T.hits('rgbsplit', .4, 1); T.filter('siber', 0, T.total(), .8); T.effect('vhs', 0, T.total(), .4);
    T.text('GLITCH MODE', T.beat(8), T.beat(4), TS.impact({ color: '#00e5ff', shadow: { on: true, color: '#ff00c8', blur: 0, x: 6, y: 0, a: 1 } }), { anim: { in: { id: 'shakeIn', dur: .4 } }, label: 'Judul' });
  } },
  { id: 'filmcam', cat: 'Tren', n: 'Kamera Jadul', ratio: '9:16', slots: 5, music: 'lofi', beats: [4, 4, 4, 4, 4], bg: 'linear-gradient(135deg,#a16207,#451a03)', ic: '📼', css: 'm-fade', build: T => {
    T.slots(c => { c.fit = 'fill'; }, 'fade', .3);
    T.filter('filmklasik', 0, T.total(), 1); T.effect('grain', 0, T.total(), .7); T.effect('lightleak', 0, T.total(), .5);
    T.text("17 12 '26", 0, T.total(), TS.mono({ size: 46 }), { x: .26, y: .42, label: 'Tanggal' });
    T.text('● REC', 0, T.total(), TS.mono({ size: 36, color: '#ff3b3b' }), { x: -.32, y: -.43, anim: { loop: { id: 'blink', speed: 1 } }, label: 'Label' });
  } },
  { id: 'y2k', cat: 'Tren', n: 'Y2K Retro', ratio: '9:16', slots: 4, music: 'house', beats: [4, 4, 4, 4], bg: 'linear-gradient(135deg,#c084fc,#22d3ee)', ic: '💿', css: 'm-spin', build: T => {
    T.slots(c => { c.fit = 'fill'; }, 'spin', .4);
    T.effect('vhs', 0, T.total(), .6); T.effect('crt', 0, T.total(), .4);
    T.text('Y2K VIBES', 0, T.total(), TS.impact({ grad: { on: true, c1: '#e0e7ff', c2: '#a855f7' }, stroke: { on: true, color: '#1e1b4b', w: 6 } }), { y: .32, anim: { in: { id: 'flip', dur: .5 }, loop: { id: 'float', speed: .8 } }, label: 'Judul' });
  } },
  { id: 'countdown', cat: 'Tren', n: 'Top 5 Countdown', ratio: '9:16', slots: 5, music: 'house', beats: [6, 6, 6, 6, 6], bg: 'linear-gradient(135deg,#f97316,#be123c)', ic: '🏆', css: 'm-pop', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'kenburns'); }, 'pushU', .35);
    T.each((c, i) => {
      T.text('#' + (5 - i), c.start, c.dur, TS.big({ size: 200, color: '#ffc93c' }), { x: -.28, y: -.33, anim: { in: { id: 'zoomOut', dur: .3 } }, label: 'Nomor ' + (5 - i) });
      T.text('Tulis item ke-' + (5 - i), c.start + .3, c.dur - .3, TS.clean({ size: 56 }), { y: .34, anim: A.up, label: 'Item ' + (5 - i) });
    });
    T.hits('flash', .2, .7);
  } },
  { id: 'spin', cat: 'Tren', n: 'Spin Transisi', ratio: '9:16', slots: 6, music: 'house', beats: [2, 2, 2, 2, 2, 4], bg: 'linear-gradient(135deg,#34d399,#0ea5e9)', ic: '🌪️', css: 'm-spin', build: T => {
    T.slots(c => { c.fit = 'fill'; }, (i) => i % 2 ? 'twist' : 'spin', .45);
    T.hits('zoomPunch', .4, .8);
  } },
  { id: 'love', cat: 'Tren', n: 'Detak Cinta', ratio: '9:16', slots: 4, music: 'lofi', beats: [4, 4, 4, 4], bg: 'linear-gradient(135deg,#fb7185,#be185d)', ic: '💗', css: 'm-pulse', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'beatZoom'); }, 'heart', .6);
    T.filter('pink', 0, T.total(), .6); T.effect('bokeh', 0, T.total(), .5);
    T.sticker({ type: 'svg', v: 'heart' }, 0, T.total(), { x: .3, y: -.35, scale: .45, anim: { loop: { id: 'heartbeat', speed: 1 } } });
    T.text('Kamu & Aku', T.beat(1), T.total() - T.beat(1), TS.script({ size: 120 }), { y: .3, anim: A.blur, label: 'Judul' });
  } },
  /* ---------------- BEAT / MONTASE ---------------- */
  { id: 'gaming', cat: 'Beat', n: 'Montase Gaming', ratio: '16:9', slots: 6, music: 'phonk', beats: [2, 2, 2, 2, 4, 4], bg: 'linear-gradient(135deg,#22c55e,#0f172a)', ic: '🎮', css: 'm-speed', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'velocity'); });
    T.hits('rgbsplit', .35, 1); T.hits('zoomPunch', .4, 1);
    T.text('GG 🔥', T.total() - T.beat(4), T.beat(4), TS.impact({ size: 220 }), { anim: { in: { id: 'zoomOut', dur: .25 }, loop: { id: 'shake', speed: .5 } }, label: 'Penutup' });
  } },
  { id: 'sportbeat', cat: 'Beat', n: 'Highlight Atlet', ratio: '9:16', slots: 6, music: 'trap', beats: [2, 2, 2, 2, 2, 6], bg: 'linear-gradient(135deg,#2563eb,#020617)', ic: '🏀', css: 'm-shake', build: T => {
    T.slots((c, i) => { c.fit = 'fill'; T.motion(c, i === 5 ? 'hero' : 'shakeBeat'); }, 'zoomIn', .25);
    T.filter('dramatis', 0, T.total(), .9); T.hits('flash', .2, .9);
    T.text('NAMA ATLET', T.total() - T.beat(6), T.beat(6), TS.impact({ shadow: { on: true, color: '#2563eb', blur: 0, x: 8, y: 8, a: 1 } }), { y: .3, anim: A.zout, label: 'Nama' });
    T.text('#10', T.total() - T.beat(5), T.beat(5), TS.big({ size: 110, color: '#ffc93c' }), { y: .42, anim: A.pop, label: 'Nomor' });
  } },
  { id: 'ootd', cat: 'Beat', n: 'OOTD Fashion', ratio: '9:16', slots: 6, music: 'house', beats: [2, 2, 2, 2, 2, 4], bg: 'linear-gradient(135deg,#e7e5e4,#57534e)', ic: '👗', css: 'm-flick', build: T => {
    T.slots(c => { c.fit = 'fill'; }, (i) => i % 2 ? 'slideBlur' : 'flash', .25);
    T.text('OOTD', 0, T.total(), TS.serif({ size: 190, italic: false, font: 'Playfair Display', bold: true, color: '#ffffff', shadow: { on: false } }), { y: -.36, anim: A.fade, label: 'Judul' });
    T.text('gaya hari ini · 17.12', 0, T.total(), TS.clean({ size: 36, bold: false, shadow: { on: false } }), { y: -.24, label: 'Keterangan' });
  } },
  { id: 'travel', cat: 'Beat', n: 'Travel Vlog', ratio: '16:9', slots: 6, music: 'house', beats: [4, 4, 4, 4, 4, 4], bg: 'linear-gradient(135deg,#14b8a6,#1d4ed8)', ic: '✈️', css: 'm-slide', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'parallax'); }, (i) => ['slideBlur', 'pushL', 'crosszoom'][i % 3], .4);
    T.filter('tropis', 0, T.total(), .7);
    const loc = ['Bali', 'Lombok', 'Labuan Bajo', 'Raja Ampat', 'Bromo', 'Yogyakarta'];
    T.each((c, i) => { T.sticker({ type: 'svg', v: 'pin' }, c.start + .1, c.dur - .2, { x: -.43, y: .33, scale: .25, anim: A.pop }); T.text(loc[i % 6], c.start + .15, c.dur - .3, TS.clean({ size: 54, align: 'left' }), { x: -.29, y: .33, anim: A.left, label: 'Lokasi ' + (i + 1) }); });
    T.text('TRAVEL DIARY', 0, T.beat(4), TS.impact({ size: 150 }), { anim: A.zin, label: 'Judul' });
  } },
  { id: 'flick', cat: 'Beat', n: 'Kilat Cepat', ratio: '9:16', slots: 12, music: 'jedag', beats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4], bg: 'linear-gradient(135deg,#facc15,#dc2626)', ic: '💥', css: 'm-flick', build: T => {
    T.slots(c => { c.fit = 'fill'; });
    T.hits('zoomPunch', .3, 1); T.hits('flash', .12, .6);
  } },
  { id: 'split3', cat: 'Beat', n: 'Split 3 Layar', ratio: '9:16', slots: 3, music: 'house', durs: [8], layout: 'split3', bg: 'linear-gradient(180deg,#f43f5e 33%,#f59e0b 33% 66%,#10b981 66%)', ic: '🔳', css: 'm-slide', build: T => {
    T.layout3();
    T.text('3 IN 1', 0, T.total(), TS.impact({ size: 110 }), { y: 0, anim: A.pop, label: 'Judul' });
  } },
  /* ---------------- BISNIS ---------------- */
  { id: 'flashsale', cat: 'Bisnis', n: 'Flash Sale', ratio: '9:16', slots: 4, music: 'jedag', beats: [4, 4, 4, 4], bg: 'linear-gradient(135deg,#ef4444,#f97316)', ic: '🔥', css: 'm-shake', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'punch'); }, 'pushU', .3);
    T.text('FLASH SALE', 0, T.total(), TS.big({ size: 150, color: '#ffe14b', stroke: { on: true, color: '#7f1d1d', w: 12 } }), { y: -.34, anim: { in: { id: 'zoomOut', dur: .3 }, loop: { id: 'shake', speed: .4 } }, label: 'Judul' });
    T.text('DISKON 50%', T.beat(2), T.total() - T.beat(2), TS.pill('#ffffff', '#dc2626', { size: 64 }), { y: .22, anim: A.pop, label: 'Diskon' });
    T.text('Rp49.000', T.beat(4), T.total() - T.beat(4), TS.big({ size: 96, color: '#ffffff' }), { y: .34, anim: A.up, label: 'Harga' });
    T.sticker({ type: 'svg', v: 'bolt' }, 0, T.total(), { x: .36, y: -.45, scale: .4, anim: { loop: { id: 'wobble', speed: 1 } } });
  } },
  { id: 'showcase', cat: 'Bisnis', n: 'Showcase Produk', ratio: '9:16', slots: 4, music: 'house', beats: [6, 6, 6, 8], bg: 'linear-gradient(135deg,#0f172a,#ca8a04)', ic: '💎', css: 'm-zoom', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'zoom3d'); MP.fx(c, 'lightsweep', .6); }, 'crosszoom', .4);
    T.text('NAMA PRODUK', 0, T.slotEnd(0), TS.impact({ size: 140 }), { y: .3, anim: A.zin, label: 'Nama produk' });
    ['✓ Keunggulan pertama', '✓ Keunggulan kedua'].forEach((s, k) => T.text(s, T.slotStart(k + 1) + .2, T.slotDur(k + 1) - .3, TS.pill('#ffffff', '#111111', { size: 48 }), { y: .32, anim: A.left, label: 'Keunggulan ' + (k + 1) }));
    T.text('Pesan sekarang 👉', T.slotStart(3) + .3, T.slotDur(3) - .3, TS.pill('#ffc93c', '#111111', { size: 56 }), { y: .34, anim: { in: { id: 'bounce', dur: .5 }, loop: { id: 'pulse', speed: 1 } }, label: 'Ajakan' });
  } },
  { id: 'kuliner', cat: 'Bisnis', n: 'Menu Kuliner', ratio: '9:16', slots: 5, music: 'house', beats: [4, 4, 4, 4, 4], bg: 'linear-gradient(135deg,#f59e0b,#b91c1c)', ic: '🍜', css: 'm-pop', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'kenburns'); }, 'pushU', .35);
    T.filter('makanan', 0, T.total(), .8);
    T.text('MENU ANDALAN', 0, T.total(), TS.big({ size: 96, color: '#fff7ed', stroke: { on: true, color: '#7c2d12', w: 8 } }), { y: -.4, anim: A.pop, label: 'Judul' });
    T.each((c, i) => T.text(['Nasi Goreng · 25rb', 'Mie Ayam · 18rb', 'Sate · 30rb', 'Es Teh · 5rb', 'Pisang Goreng · 10rb'][i % 5], c.start + .2, c.dur - .3, TS.pill('#ffffff', '#7c2d12', { size: 50 }), { y: .34, anim: A.left, label: 'Menu ' + (i + 1) }));
  } },
  { id: 'testi', cat: 'Bisnis', n: 'Testimoni Pelanggan', ratio: '9:16', slots: 2, music: 'lofi', durs: [5, 5], bg: 'linear-gradient(135deg,#a7f3d0,#047857)', ic: '⭐', css: 'm-fade', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'float'); }, 'fade', .6);
    T.filter('lembut', 0, T.total(), .6);
    T.text('⭐⭐⭐⭐⭐', .3, T.total() - .3, TS.clean({ size: 64 }), { y: -.2, anim: A.pop, label: 'Bintang' });
    T.text('"Produknya bagus banget,\npengiriman cepat!"', .6, T.total() - .6, TS.serif({ size: 62 }), { y: 0, anim: A.type, label: 'Testimoni' });
    T.text('— Rina, Bandung', 1.6, T.total() - 1.6, TS.clean({ size: 40, color: '#d1fae5' }), { y: .14, anim: A.fade, label: 'Nama' });
  } },
  { id: 'opening', cat: 'Bisnis', n: 'Grand Opening', ratio: '9:16', slots: 3, music: 'house', beats: [6, 6, 8], bg: 'linear-gradient(135deg,#dc2626,#facc15)', ic: '🎊', css: 'm-pop', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'zoom3d'); }, 'circleOpen', .6);
    T.effect('confetti', 0, T.total(), .9);
    T.text('GRAND OPENING', 0, T.total(), TS.big({ size: 110, color: '#ffe14b', stroke: { on: true, color: '#7f1d1d', w: 10 } }), { y: -.33, anim: A.pop, label: 'Judul' });
    T.text('Sabtu, 20 Desember · 10.00', T.slotStart(1), T.total() - T.slotStart(1), TS.pill('#ffffff', '#b91c1c', { size: 44 }), { y: .3, anim: A.up, label: 'Tanggal' });
    T.text('Jl. Merdeka No. 1', T.slotStart(2), T.slotDur(2), TS.clean({ size: 44 }), { y: .38, anim: A.fade, label: 'Alamat' });
  } },
  /* ---------------- INTRO ---------------- */
  { id: 'logo', cat: 'Intro', n: 'Intro Logo', ratio: '16:9', slots: 1, labels: ['Logo'], durs: [5], music: 'cine', bg: 'linear-gradient(135deg,#1f2937,#000000)', ic: '🔷', css: 'm-spin', hint: 'Pakai logo PNG transparan', build: T => {
    T.project(p => { p.bg = Object.assign(p.bg || {}, { type: 'color', color: '#0b0b10' }); });
    T.slots(c => { c.fit = 'fit'; c.scale = .45; c.y = -.06; c.kfEase = 'smooth'; MP.kfAbs(c, 'scale', [[0, .1], [.6, .5], [1.2, .45]]); MP.kfAbs(c, 'rotation', [[0, -90], [.6, 0]]); MP.fx(c, 'lightsweep', 1); c.anim = { out: { id: 'fade', dur: .5 } }; });
    T.hit('flash', .55, .4, 1); T.effect('glow', .5, 4.5, .6);
    T.text('NAMA CHANNEL', 1.2, 3.8, TS.clean({ size: 64, ls: 10 }), { y: .26, anim: { in: { id: 'blurIn', dur: .7 }, out: { id: 'fade', dur: .5 } }, label: 'Nama' });
  } },
  { id: 'ytintro', cat: 'Intro', n: 'Intro YouTube', ratio: '16:9', slots: 4, music: 'house', beats: [2, 2, 2, 4], bg: 'linear-gradient(135deg,#ef4444,#111827)', ic: '▶️', css: 'm-flick', build: T => {
    T.slots(c => { c.fit = 'fill'; }, 'zoomIn', .3); T.hits('flash', .2, .8);
    T.text('SELAMAT DATANG', 0, T.beat(4), TS.impact({ size: 150 }), { anim: A.zout, label: 'Sapaan' });
    T.text('di channel saya', T.beat(1), T.beat(3), TS.clean({ size: 56 }), { y: .14, anim: A.up, label: 'Sub' });
    T.sticker({ type: 'svg', v: 'follow' }, T.total() - T.beat(4), T.beat(4), { y: .3, scale: .8, anim: { in: { id: 'bounce', dur: .5 }, loop: { id: 'pulse', speed: 1 } } });
  } },
  { id: 'podcast', cat: 'Intro', n: 'Klip Podcast', ratio: '9:16', slots: 1, labels: ['Video podcast'], durs: [30], bg: 'linear-gradient(135deg,#334155,#020617)', ic: '🎙️', css: 'm-pulse', hint: 'Lalu buat subtitle otomatis di Alat AI', build: T => {
    T.project(p => { p.bg = Object.assign(p.bg || {}, { type: 'blur', blur: .8 }); });
    T.slots(c => { c.fit = 'fit'; c.scale = .96; c.y = -.04; });
    T.text('Judul Episode Podcast', 0, T.total(), TS.clean({ size: 60, bg: { on: true, color: '#000000', a: .6, r: 16, p: 18 } }), { y: -.38, anim: A.fade, label: 'Judul' });
    T.dyn('bars', 0, T.total(), { y: .32, scale: .9 }); T.dyn('progress', 0, T.total(), { y: .46 });
  } },
  { id: 'news', cat: 'Intro', n: 'Breaking News', ratio: '16:9', slots: 2, durs: [5, 5], music: 'cine', bg: 'linear-gradient(135deg,#b91c1c,#1e3a8a)', ic: '📰', css: 'm-slide', build: T => {
    T.slots(c => { c.fit = 'fill'; }, 'pushL', .4);
    T.sticker({ type: 'shape', v: 'bar', color: '#b91c1c', aw: 3.2, ah: .3 }, .2, T.total() - .2, { x: -.18, y: .33, anim: A.left });
    T.text('BREAKING NEWS', .3, T.total() - .3, TS.impact({ size: 76, shadow: { on: false } }), { x: -.28, y: .33, anim: A.left, label: 'Label' });
    T.text('Tulis judul berita di sini', .6, T.total() - .6, TS.clean({ size: 44, bg: { on: true, color: '#ffffff', a: 1, r: 0, p: 14 }, color: '#111111', shadow: { on: false } }), { x: -.08, y: .43, anim: A.up, label: 'Judul berita' });
  } },
  /* ---------------- STORY & TEKS ---------------- */
  { id: 'lyrics', cat: 'Teks', n: 'Lirik Kinetik', ratio: '9:16', slots: 2, music: 'lofi', beats: [16, 16], bg: 'linear-gradient(135deg,#6366f1,#0f172a)', ic: '🎵', css: 'm-type', build: T => {
    T.slots(c => { c.fit = 'fill'; MP.fx(c, 'blur', .5); }, 'fade', .8);
    T.filter('malam', 0, T.total(), .8);
    const lines = ['di bawah langit malam', 'kita bicara pelan', 'tentang mimpi yang', 'belum selesai'];
    const seg = T.total() / lines.length;
    lines.forEach((l, i) => T.text(l, i * seg + .1, seg - .2, TS.clean({ size: 70, hlColor: '#ffd400' }), { y: 0, anim: i % 2 ? { in: { id: 'wordPop', dur: seg * .5 } } : { loop: { id: 'karaoke', speed: 1 } }, label: 'Lirik ' + (i + 1) }));
  } },
  { id: 'motivasi', cat: 'Teks', n: 'Kata Motivasi', ratio: '9:16', slots: 3, music: 'cine', beats: [4, 4, 8], bg: 'linear-gradient(135deg,#78350f,#0c0a09)', ic: '💪', css: 'm-zoomout', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'reveal'); }, 'fade', .5);
    T.effect('vignette', 0, T.total(), .9); T.filter('moody', 0, T.total(), .8);
    T.text('JANGAN', 0, T.slotEnd(0), TS.impact({ size: 220 }), { anim: A.zout, label: 'Kata 1' });
    T.text('BERHENTI', T.slotStart(1), T.slotDur(1), TS.impact({ size: 200 }), { anim: A.zout, label: 'Kata 2' });
    T.text('sebelum\nkamu bangga', T.slotStart(2), T.slotDur(2), TS.serif({ size: 100 }), { anim: A.blur, label: 'Kata 3' });
  } },
  { id: 'polaroid', cat: 'Slideshow', n: 'Polaroid Kenangan', ratio: '1:1', slots: 6, music: 'lofi', beats: [4, 4, 4, 4, 4, 4], bg: 'linear-gradient(135deg,#fef3c7,#d6d3d1)', ic: '🖼️', css: 'm-drop', build: T => {
    T.project(p => { p.bg = Object.assign(p.bg || {}, { type: 'color', color: '#e7e2d8' }); });
    T.slots((c, i) => { c.fit = 'fit'; c.scale = .68; c.y = -.04; c.rotation = [-5, 4, -3, 6, -4, 2][i % 6]; c.anim = { in: { id: 'drop', dur: .5 } }; MP.fx(c, 'border', 1.6); });
    T.text('kenangan kita', 0, T.total(), TS.clean({ font: 'Caveat', bold: true, size: 64, color: '#3f3f46', shadow: { on: false } }), { y: .4, label: 'Tulisan' });
  } },
  { id: 'family', cat: 'Slideshow', n: 'Album Keluarga', ratio: '16:9', slots: 8, music: 'cine', beats: [6, 6, 6, 6, 6, 6, 6, 6], bg: 'linear-gradient(135deg,#fcd34d,#92400e)', ic: '👨‍👩‍👧', css: 'm-zoom', build: T => {
    T.slots((c, i) => { c.fit = 'fill'; T.motion(c, i % 2 ? 'reveal' : 'kenburns'); }, 'fade', 1);
    T.filter('hangat', 0, T.total(), .7);
    T.text('Keluarga Kecilku', .3, T.beat(6) - .3, TS.script({ size: 140 }), { anim: A.blur, label: 'Judul' });
    T.text('Terima kasih sudah selalu ada', T.total() - T.beat(6) + .3, T.beat(6) - .6, TS.serif({ size: 70 }), { anim: A.blur, label: 'Penutup' });
  } },
  { id: 'wisuda', cat: 'Acara', n: 'Wisuda', ratio: '9:16', slots: 4, music: 'cine', beats: [4, 4, 4, 8], bg: 'linear-gradient(135deg,#1e3a8a,#ca8a04)', ic: '🎓', css: 'm-pop', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'zoom3d'); }, 'dipWhite', .6);
    T.effect('confetti', T.slotStart(3), T.slotDur(3), .9); T.effect('sparkle', 0, T.total(), .5);
    T.text('Selamat Wisuda', .2, T.total() - .2, TS.script({ size: 120, color: '#fde68a' }), { y: -.3, anim: A.blur, label: 'Judul' });
    T.text('Nama Lengkap, S.Kom', T.slotStart(1), T.total() - T.slotStart(1), TS.clean({ size: 50 }), { y: .32, anim: A.up, label: 'Nama' });
  } },
  { id: 'nikahan', cat: 'Acara', n: 'Save the Date', ratio: '9:16', slots: 4, music: 'lofi', beats: [6, 6, 6, 6], bg: 'linear-gradient(135deg,#fecdd3,#fef3c7)', ic: '💌', css: 'm-fade', build: T => {
    T.slots(c => { c.fit = 'fill'; T.motion(c, 'float'); }, 'dipWhite', .8);
    T.filter('lembut', 0, T.total(), .7); T.effect('bokeh', 0, T.total(), .4);
    T.text('save the date', .3, T.total() - .3, TS.script({ size: 110 }), { y: -.3, anim: A.blur, label: 'Judul' });
    T.text('Rizky & Nabila', T.slotStart(1), T.total() - T.slotStart(1), TS.serif({ size: 80, italic: false }), { y: .22, anim: A.fade, label: 'Nama' });
    T.text('14 · 02 · 2027', T.slotStart(2), T.total() - T.slotStart(2), TS.clean({ size: 46, ls: 6 }), { y: .32, anim: A.up, label: 'Tanggal' });
  } },
];
for (const t of MOTION_TEMPLATES) { t.motion = true; TEMPLATES.push(t); }
TEMPLATES.forEach(t => { if (!t.cat) t.cat = 'Klasik'; });
const TPL_CATS = ['Semua', 'Tren', 'Beat', 'Bisnis', 'Intro', 'Teks', 'Slideshow', 'Acara', 'Klasik'];

/* ---------- mesin templat baru ---------- */
Object.assign(Templates, {
  cat: 'Semua', q: '',
  slotDurs(tpl) {
    const bpm = tpl.music && MUSIC_BY(tpl.music) ? MUSIC_BY(tpl.music).bpm : 120;
    const out = [];
    for (let i = 0; i < tpl.slots; i++) {
      if (tpl.beats) out.push(tpl.beats[i % tpl.beats.length] * 60 / bpm);
      else if (tpl.durs) out.push(tpl.durs[i % tpl.durs.length]);
      else out.push(tpl.dur || 2.5);
    }
    return out;
  },
  async placeholders(tpl) {
    const p = P(), out = [];
    const cols = (tpl.bg.match(/#[0-9a-f]{6}/gi) || ['#333333', '#111111']);
    const n = Math.min(tpl.slots, 12);
    for (let i = 0; i < n; i++) {
      const c = document.createElement('canvas'); c.width = Math.min(960, p.width); c.height = Math.round(c.width * p.height / p.width);
      const g = c.getContext('2d'), W = c.width, H = c.height;
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, cols[i % cols.length]); gr.addColorStop(1, cols[(i + 1) % cols.length]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalAlpha = .12; g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(W * ((k * 37 + i * 13) % 100) / 100, H * ((k * 61 + i * 29) % 100) / 100, Math.min(W, H) * (.08 + k * .03), 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `800 ${Math.round(Math.min(W, H) / 3.2)}px sans-serif`; g.fillText(String(i + 1), W / 2, H * .45);
      g.font = `600 ${Math.round(Math.min(W, H) / 18)}px sans-serif`; g.fillText((tpl.labels && tpl.labels[i]) || 'Ganti dengan media Anda', W / 2, H * .66);
      out.push(await Media.addBlob(await canvasToBlob(c, 'image/jpeg', .88), `Slot ${i + 1} - ${tpl.n}.jpg`, 'image'));
    }
    out.forEach(m => m.tplPh = true);
    return out;
  },
  async use(tpl) {
    const files = await pickFiles('video/*,image/*', true);
    if (App.view === 'editor') await App.closeProject();
    await App.newProject({ ratio: tpl.ratio, noPick: true, silent: true });
    let ms = files.length ? (await Media.importFiles(files.slice(0, 30), { toast: false })).filter(m => m.type !== 'audio') : [];
    const ph = ms.length ? [] : await this.placeholders(tpl);
    const src = ms.length ? ms : ph;
    Hist.save();
    const p = P(), mt = mainTrack(), sd = this.slotDurs(tpl);
    const bpm = tpl.music && MUSIC_BY(tpl.music) ? MUSIC_BY(tpl.music).bpm : 120;
    const ids = []; for (let i = 0; i < tpl.slots; i++) ids.push(src[i % src.length].id);
    if (src.length > tpl.slots && !tpl.layout) for (let i = tpl.slots; i < src.length; i++) ids.push(src[i].id);
    let total = 0; const pend = [];
    const slotClips = () => p.clips.filter(c => c.slot).sort((a, b) => a.slot - b.slot);
    const place = (c, i, d) => { const m = mediaById(c.mediaId); if (m.type === 'video' && m.duration < d) c.speed = clamp(m.duration / d, .3, 1); return c; };
    const T = {
      total: () => total, beat: n => n * 60 / bpm, cuts: () => clipsOn(mt.id).slice(1).map(c => c.start),
      project: fn => fn(p),
      slotStart: i => (slotClips()[i] || {}).start || 0, slotDur: i => (slotClips()[i] || {}).dur || 0, slotEnd: i => { const c = slotClips()[i]; return c ? clipEnd(c) : 0; },
      slots: (each, trans, tdur) => {
        let t = 0;
        ids.forEach((id, i) => {
          const m = mediaById(id), d = sd[Math.min(i, sd.length - 1)];
          const c = newClip(m.type, { mediaId: id, start: t, dur: d, name: m.name, trackId: mt.id });
          c.slot = i + 1; c.slotLabel = (tpl.labels && tpl.labels[i]) || null; c.slotDur = d;
          place(c, i, d);
          const tr = typeof trans === 'function' ? trans(i) : trans;
          if (tr && i > 0) c.trans = { id: tr, dur: Math.min(tdur || .4, d * .45) };
          p.clips.push(c);
          if (each) each(c, i);
          t += c.dur;
        });
        total = t;
      },
      mainAll: (trans, tdur, each) => T.slots(each, trans, tdur),
      each: fn => slotClips().forEach((c, i) => fn(c, i)),
      motion: (c, id) => { const pr = MOTION_BY[id]; if (!pr) return; c.kfEase = 'smooth'; pr.f(c); c.motion = id; fitSlotDur(c); },
      text: (text, start, dur, st, o = {}) => {
        const c = newClip('text', { text, style: makeTextStyle(st), start, dur: Math.max(.2, dur), x: o.x || 0, y: o.y || 0, anim: o.anim ? deepClone(o.anim) : {} });
        c.tplText = o.label || text.split('\n')[0].slice(0, 24);
        c.trackId = freeTrackFor('text', start, start + c.dur).id; p.clips.push(c); Fonts.ensure(c.style.font); return c;
      },
      sticker: (sk, start, dur, o = {}) => {
        const c = newClip('sticker', { sk, start, dur, x: o.x || 0, y: o.y || 0, scale: o.scale || 1, rotation: o.rotation || 0, anim: o.anim ? deepClone(o.anim) : {} });
        c.trackId = freeTrackFor('sticker', start, start + dur).id; p.clips.push(c); return c;
      },
      effect: (id, start, dur, int) => MP.hit(id, start, dur, int),
      hit: (id, start, dur, int) => MP.hit(id, start, dur, int),
      hits: (id, dur, int) => T.cuts().forEach(t => MP.hit(id, t, dur, int)),
      filter: (id, start, dur, int) => { const c = newClip('filter', { filterId: id, start, dur, int }); c.trackId = freeTrackFor('filter', start, start + dur).id; p.clips.push(c); },
      dyn: (kind, start, dur, o = {}) => { const k = DYN_BY[kind]; const c = newClip('sticker', { sk: { type: 'dyn', v: kind, aw: k.aw, ah: k.ah, color: '#ffc93c', color2: '#ffffff', gain: 1 }, start, dur, x: o.x || 0, y: o.y || 0, scale: o.scale || 1, name: k.n }); c.trackId = freeTrackFor('sticker', start, start + dur).id; p.clips.push(c); },
      layout3: () => {
        const d = sd[0]; total = d;
        ids.slice(0, 3).forEach((id, i) => {
          const m = mediaById(id);
          const tr = i === 0 ? mt : addTrack('video');
          const c = newClip(m.type, { mediaId: id, start: 0, dur: d, name: m.name, trackId: tr.id });
          c.slot = i + 1; c.slotDur = d; c.cell = Pro.LAYOUTS['3v'][i]; place(c, i, d);
          p.clips.push(c); Templates.fitCell(c);
        });
      },
      music: id => pend.push(id),
    };
    tpl.build(T);
    if (tpl.music) pend.push(tpl.music);
    for (const id of pend.slice(0, 1)) await this.addMusic(id, total);
    p.tpl = { id: tpl.id, n: tpl.n };
    p.name = tpl.n + ' ' + new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
    $('#proj-name').value = p.name;
    App.changed({ tl: true, insp: true, ratio: true });
    TL.fit(); Engine.seek(0);
    if (document.body.classList.contains('is-m')) App.openPanel('tplEdit'); else Panels.show('tplEdit');
    toast(files.length ? 'Templat diterapkan — ganti teks & media di panel "Ganti bahan"' : 'Templat dibuat dengan slot bernomor. Ganti dengan foto/video Anda di panel "Ganti bahan".', null, 4500);
  },
  async addMusic(id, total) {
    const m0 = MUSIC_BY(id); if (!m0 || total <= 0) return;
    const key = 'm:' + id;
    if (!Panels.synthCache[key]) Panels.synthCache[key] = await synthAudio(m0.d, (c, o) => buildMusic(c, o, m0));
    const ex = P().media.find(m => m.synth === key);
    const m = ex || await Media.addBlob(Panels.synthCache[key], m0.n + '.wav', 'audio');
    m.synth = key;
    let t = 0; const tr = addTrack('audio');
    while (t < total - .05) {
      const d = Math.min(m.duration || m0.d, total - t);
      const c = newClip('audio', { mediaId: m.id, start: t, dur: d, name: m0.n, trackId: tr.id, volume: .8 });
      c.tplMusic = true; if (t + d >= total - .05) c.fadeOut = Math.min(1.2, d * .3);
      P().clips.push(c); t += d;
    }
    App.onMediaChanged();
  },
  /* galeri dengan kategori + pratinjau bergerak */
  gallery(root, onPick) {
    const chips = h('div', { class: 'chips tpl-cats' });
    const grid = h('div', { class: 'tiles lg tpl-grid' });
    const search = h('input', { class: 'inp', type: 'search', placeholder: 'Cari templat… (velocity, promo, lirik)' });
    search.value = this.q;
    search.addEventListener('keydown', e => e.stopPropagation());
    const draw = () => {
      grid.innerHTML = '';
      const q = this.q.toLowerCase().trim();
      const list = TEMPLATES.filter(t => (this.cat === 'Semua' || t.cat === this.cat) && (!q || (t.n + ' ' + t.cat + ' ' + (t.music || '')).toLowerCase().includes(q)));
      for (const t of list) {
        const ar = t.ratio === '9:16' ? '9/14' : t.ratio === '1:1' ? '1/1' : t.ratio === '4:5' ? '4/5' : '16/10';
        const durT = this.slotDurs(t).reduce((s, d) => s + d, 0);
        const th = h('div', { class: 'th tpl-th ' + (t.css || 'm-zoom'), style: { aspectRatio: ar } },
          h('div', { class: 'tpl-bg', style: { background: t.bg } }), h('span', { class: 'emo' }, t.ic),
          h('span', { class: 'badge' }, t.ratio + ' · ' + t.slots + ' media'),
          t.motion ? h('span', { class: 'tpl-new' }, t.music ? '♫ ' + MUSIC_BY(t.music).n : 'BARU') : null,
          h('span', { class: 'tpl-dur' }, fmtDur(t.layout ? this.slotDurs(t)[0] : durT)));
        const tile = h('div', { class: 'tile', title: t.hint || '' }, th, h('div', { class: 'nm' }, t.n));
        tile.onclick = () => { if (onPick) onPick(); this.use(t); };
        grid.append(tile);
      }
      if (!list.length) grid.append(h('p', { class: 'hint' }, 'Tidak ada templat yang cocok.'));
    };
    TPL_CATS.forEach(cat => { const b = h('button', { class: 'chip' + (cat === this.cat ? ' on' : ''), type: 'button' }, cat); b.onclick = () => { this.cat = cat; $$('.chip', chips).forEach(x => x.classList.toggle('on', x === b)); draw(); }; chips.append(b); });
    search.addEventListener('input', () => { this.q = search.value; draw(); });
    root.append(search, chips, grid);
    draw();
  },
  async open() {
    const body = h('div', { class: 'tpl-modal' });
    body.append(h('p', { class: 'hint' }, `${TEMPLATES.length} templat motion. Pilih satu, lalu pilih foto/video Anda (boleh dilewati — slot bernomor bisa diganti nanti). Musik, ketukan, teks, dan efek sudah tersusun.`));
    let close;
    this.gallery(body, () => close && close());
    modal({ title: 'Templat motion', body, wide: true, buttons: [{ label: 'Tutup', cls: 'ghost', value: null }], onOpen: (b, c) => close = c });
  },
  /* ganti media di satu slot, durasi slot dipertahankan */
  async replaceSlot(c, file) {
    const f = file ? [file] : await pickFiles('video/*,image/*', false); if (!f.length) return;
    const ms = await Media.importFiles(f, { toast: false }); const m = ms[0]; if (!m || m.type === 'audio') return;
    Hist.save(); this.setSlotMedia(c, m); compactMain();
    App.changed({ tl: true, insp: true }); Panels.refresh();
  },
  fitCell(c) {
    const cell = c.cell, m = mediaById(c.mediaId), p = P(); if (!cell || !m) return;
    const W = p.width, H = p.height, cw = cell[2] * W, chh = cell[3] * H, cx = (cell[0] + cell[2] / 2) * W, cy = (cell[1] + cell[3] / 2) * H;
    const ar = cw / chh, sar = m.w / m.h;
    if (sar > ar) { const k = ar / sar; c.crop = { l: (1 - k) / 2, r: (1 - k) / 2, t: 0, b: 0 }; } else { const k = sar / ar; c.crop = { l: 0, r: 0, t: (1 - k) / 2, b: (1 - k) / 2 }; }
    const cw0 = m.w * (1 - c.crop.l - c.crop.r), ch0 = m.h * (1 - c.crop.t - c.crop.b);
    c.fit = 'fit'; c.scale = cw / (cw0 * Math.min(W / cw0, H / ch0)); c.x = (cx - W / 2) / W; c.y = (cy - H / 2) / H; c.rotation = 0;
  },
  setSlotMedia(c, m) {
    const d = c.slotDur || c.dur, motion = c.motion;
    const keep = { kf: c.kf, fx: c.fx, anim: c.anim, trans: c.trans, scale: c.scale, x: c.x, y: c.y, rotation: c.rotation, fit: c.fit, crop: c.crop, kfEase: c.kfEase };
    const old = mediaById(c.mediaId);
    c.mediaId = m.id; c.type = m.type; c.name = m.name; c.curve = null;
    if (m.type === 'image') { delete c.in; delete c.speed; }
    else Object.assign(c, { in: 0, speed: 1, volume: c.volume == null ? 1 : c.volume, fadeIn: 0, fadeOut: 0, voice: c.voice || 'none', keepPitch: true, muted: P().clips.some(x => x.tplMusic) });
    c.dur = d; Object.assign(c, keep);
    if (c.cell) this.fitCell(c);
    if (m.type === 'video' && m.duration < d) c.speed = clamp(m.duration / d, .3, 1);
    if (motion && MOTION_BY[motion]) { const an = c.anim; Motion.apply(c, motion, { noHist: true, quiet: true }); if (an && an.in && !c.anim.in) c.anim.in = an.in; }
    fitSlotDur(c);
    Engine.dropClip(c.id);
    if (old && old.tplPh && !P().clips.some(x => x.mediaId === old.id)) old.hidden = true;
  },
  async replaceAll() {
    const fs = await pickFiles('video/*,image/*', true); if (!fs.length) return;
    const ms = (await Media.importFiles(fs.slice(0, 30), { toast: false })).filter(m => m.type !== 'audio'); if (!ms.length) return;
    Hist.save();
    const slots = P().clips.filter(c => c.slot).sort((a, b) => a.slot - b.slot);
    slots.forEach((c, i) => this.setSlotMedia(c, ms[i % ms.length]));
    if (!slots.some(c => c.cell)) compactMain();
    App.changed({ tl: true, insp: true }); Panels.refresh();
    toast(`${Math.min(ms.length, slots.length)} slot diganti`);
  },
  async replaceMusic(builtinId) {
    const p = P(); const old = p.clips.filter(c => c.tplMusic || (c.type === 'audio' && c.trackId === (p.clips.find(x => x.tplMusic) || {}).trackId));
    const total = Math.max(projDuration(), 1);
    if (builtinId) { Hist.save(); p.clips = p.clips.filter(c => !old.includes(c)); await this.addMusic(builtinId, clipsOn(mainTrack().id).reduce((s, c) => Math.max(s, clipEnd(c)), 0) || total); }
    else {
      const f = await pickFiles('audio/*,video/*', false); if (!f.length) return;
      const ms = await Media.importFiles(f, { toast: false }); const m = ms[0]; if (!m || !m.hasAudio) { toast('File tidak berisi audio', 'err'); return; }
      Hist.save(); p.clips = p.clips.filter(c => !old.includes(c));
      const tr = addTrack('audio'); const end = clipsOn(mainTrack().id).reduce((s, c) => Math.max(s, clipEnd(c)), 0) || total;
      const c = newClip('audio', { mediaId: m.id, type: 'audio', start: 0, dur: Math.min(end, m.duration), name: m.name, trackId: tr.id, volume: 1, fadeOut: 1 });
      c.tplMusic = true; p.clips.push(c); App.onMediaChanged();
    }
    removeEmptyTracks(); App.changed({ tl: true }); Panels.refresh(); toast('Musik diganti');
  },
});

/* ---------- panel "Ganti bahan" ---------- */
Object.assign(Panels, {
  p_tplEdit(root, opts) {
    const p = P();
    const slots = p.clips.filter(c => c.slot).sort((a, b) => a.slot - b.slot);
    const texts = p.clips.filter(c => c.tplText && c.type === 'text').sort((a, b) => a.start - b.start || a.y - b.y);
    if (!slots.length && !texts.length) {
      root.append(h('p', { class: 'hint box' }, 'Proyek ini belum memakai templat. Pilih templat motion, lalu ganti foto, video, teks, dan musiknya di sini.'));
      root.append(h('button', { class: 'btn accent block', type: 'button', onclick: () => Templates.open() }, icon('grid'), 'Buka templat motion'));
      return;
    }
    this.title(root, p.tpl ? p.tpl.n : 'Templat', h('span', { class: 'tag ac' }, slots.length + ' slot'));
    root.append(h('div', { class: 'btn-row' }, UI.btn('Ganti semua media', 'replace', () => Templates.replaceAll(), 'accent'), UI.btn('Templat lain', 'grid', () => Templates.open())));
    const grid = h('div', { class: 'tiles slot-grid' });
    for (const c of slots) {
      const m = mediaById(c.mediaId) || {}, rt = Media.get(c.mediaId) || {};
      const th = h('div', { class: 'th' });
      if (rt.thumbs) { th.style.backgroundImage = `url(${rt.thumbs.url})`; th.style.backgroundSize = `${rt.thumbs.n * 100}% 100%`; th.style.backgroundPosition = '0 0'; }
      else if (m.type === 'image' && rt.url) th.style.backgroundImage = `url(${rt.url})`;
      else if (!this._tplRetry) { this._tplRetry = setTimeout(() => { this._tplRetry = null; if ($('.slot-grid')) this.refresh(); }, 1800); }
      th.append(h('span', { class: 'slot-n' }, String(c.slot)), h('span', { class: 'badge' }, (Math.round(c.dur * 10) / 10).toLocaleString('id-ID') + ' dtk'));
      if (m.tplPh) th.append(h('span', { class: 'slot-ph' }, icon('plus')));
      const tile = h('div', { class: 'tile' + (m.tplPh ? ' empty' : ''), title: 'Klik untuk mengganti' }, th, h('div', { class: 'nm' }, c.slotLabel || (m.tplPh ? 'Kosong' : clipName(c))));
      tile.onclick = () => { Engine.seek(c.start + .01); Templates.replaceSlot(c); };
      grid.append(tile);
    }
    root.append(grid, h('p', { class: 'hint' }, 'Klik slot untuk mengganti foto/video. Durasi, gerak, dan transisi ikut menyesuaikan.'));
    if (texts.length) {
      this.title(root, 'Teks');
      for (const c of texts) {
        const ta = h('textarea', { class: 'inp tpl-ta', rows: Math.min(3, (c.text.match(/\n/g) || []).length + 1) });
        ta.value = c.text;
        let saved = false;
        ta.addEventListener('keydown', e => e.stopPropagation());
        ta.addEventListener('focus', () => { Engine.seek(c.start + Math.min(c.dur * .6, 1.2)); App.select([c.id]); });
        ta.addEventListener('input', () => { if (!saved) { Hist.save(); saved = true; } c.text = ta.value; if (c.kw) c.kw = CapStyles.keywords(c.text); Comp.invalidateText(); Engine.requestRender(); });
        ta.addEventListener('change', () => { saved = false; App.changed({ tl: true }); });
        root.append(h('label', { class: 'tpl-lbl' }, c.tplText), ta);
      }
    }
    this.title(root, 'Musik');
    const cur = p.clips.find(c => c.tplMusic);
    root.append(h('p', { class: 'hint' }, cur ? 'Sekarang: ' + clipName(cur) : 'Belum ada musik.'));
    const mrow = h('div', { class: 'chips' });
    MUSIC.forEach(m => { const b = h('button', { class: 'chip' + (cur && cur.name === m.n ? ' on' : ''), type: 'button' }, m.n); b.onclick = () => Templates.replaceMusic(m.id); mrow.append(b); });
    root.append(mrow, UI.btn('Pakai musik dari perangkat', 'music', () => Templates.replaceMusic(null)));
    void opts;
  },
});
PANELS.splice(PANELS.findIndex(x => x.id === 'templates') + 1, 0, { id: 'tplEdit', n: 'Ganti bahan', ic: 'replace' });

/* ---------- inspektor: preset gerak & teks kinetik ---------- */
Object.assign(Insp, {
  s_motion(c, flat) {
    const out = [];
    let cat = null, grid = null;
    for (const m of MOTION_PRESETS) {
      if (m.cat !== cat) { cat = m.cat; out.push(h('div', { class: 'sub-t' }, cat)); grid = h('div', { class: 'tiles sm mo-grid' }); out.push(grid); }
      const th = h('div', { class: 'th mo-th ' + m.css }, h('div', { class: 'mo-box' }));
      const t = h('div', { class: 'tile' + (c.motion === m.id ? ' on' : '') }, th, h('div', { class: 'nm' }, m.n));
      t.onclick = () => Motion.apply(c, m.id);
      grid.append(t);
    }
    if (c.motion) out.unshift(h('div', { class: 'btn-row' }, UI.btn('Hapus preset gerak', 'close', () => Motion.remove(c))));
    out.push(h('p', { class: 'hint' }, 'Preset kecepatan (Velocity, Slow-mo) memakai kurva kecepatan pada video; pada foto diganti gerak zoom.'));
    return this.wrap('Preset gerak', out, flat);
  },
  s_textmotion(c, flat) {
    const grid = h('div', { class: 'tiles sm mo-grid' });
    TEXT_MOTIONS.forEach(m => { const t = h('div', { class: 'tile' }, h('div', { class: 'th mo-th txt' }, h('b', null, 'Aa')), h('div', { class: 'nm' }, m.n)); t.onclick = () => TextMotion.apply(c, m.id); grid.append(t); });
    return this.wrap('Teks kinetik', [grid], flat);
  },
});
(() => {
  const add = (type, tab, sec, front) => { const tb = TABS[type]; if (!tb) return; let t = tb.find(x => x[0] === tab); if (!t) { t = [tab, []]; tb.splice(1, 0, t); } if (!t[1].includes(sec)) front ? t[1].unshift(sec) : t[1].push(sec); };
  add('video', 'Gerak', 'motion'); add('image', 'Gerak', 'motion'); add('text', 'Animasi', 'textmotion', true);
})();
