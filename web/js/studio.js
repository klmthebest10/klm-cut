'use strict';
/* =========================================================
   KLM Cut v1.2 — Studio: grading warna (kurva, HSL, LUT, look sinematik),
   lapisan dinamis (progress bar, visualizer audio), alat pintar (hapus jeda,
   deteksi adegan, edit transkrip, short otomatis, zoom otomatis), pelacakan
   gerak, gaya subtitle viral, kamera + teleprompter, rekam layar, ekspor GIF,
   palet perintah, dan pusat alat di beranda.
   ========================================================= */

/* =========================================================
   GRADE — LUT 3D dibangun dari kurva + HSL + LUT impor + look
   ========================================================= */
const HSL_BANDS = [
  { id: 'red', n: 'Merah', hue: 0, col: '#ff4b4b' }, { id: 'orange', n: 'Oranye', hue: 30, col: '#ff9a3c' },
  { id: 'yellow', n: 'Kuning', hue: 58, col: '#ffe14b' }, { id: 'green', n: 'Hijau', hue: 120, col: '#4bd66b' },
  { id: 'aqua', n: 'Toska', hue: 180, col: '#3fd8d8' }, { id: 'blue', n: 'Biru', hue: 225, col: '#4b7bff' },
  { id: 'purple', n: 'Ungu', hue: 275, col: '#a35bff' }, { id: 'magenta', n: 'Magenta', hue: 315, col: '#ff4bc8' },
];
const LOOKS = [
  { id: 'teal', n: 'Teal & Oranye', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; const k = smooth01(l); return [mixf(r * .85, r * 1.12 + .03, k), mixf(g * .98 + .02, g * 1.0, k), mixf(b * 1.12 + .04, b * .82, k)]; } },
  { id: 'film', n: 'Film Hangat', f: (r, g, b) => [.06 + r * .9 + .02, .05 + g * .86, .04 + b * .78].map(v => sCurve(v, .25)) },
  { id: 'bleach', n: 'Bleach Bypass', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; return [mixf(r, l, .55), mixf(g, l, .55), mixf(b, l, .55)].map(v => sCurve(v, .7)); } },
  { id: 'cyber', n: 'Cyberpunk', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; return [r * .9 + l * .25 * (1 - l) * 2, g * .78, b * 1.05 + (1 - l) * .12].map(v => sCurve(v, .3)); } },
  { id: 'moody', n: 'Hijau Muram', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; return [mixf(r, l, .35) * .9, mixf(g, l, .3) * .97 + .02, mixf(b, l, .3) * .92 + .03].map(v => sCurve(v * .95, .35)); } },
  { id: 'golden', n: 'Senja Emas', f: (r, g, b) => [r * 1.08 + .04, g * 1.0 + .02, b * .8].map(v => sCurve(v, .15)) },
  { id: 'noir', n: 'Noir', f: (r, g, b) => { const l = sCurve(.25 * r + .65 * g + .1 * b, .9); return [l, l, l]; } },
  { id: 'pastel', n: 'Pastel', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; return [mixf(r, l, .3) * .85 + .15, mixf(g, l, .3) * .85 + .14, mixf(b, l, .3) * .85 + .16]; } },
  { id: 'vintage', n: 'Vintage', f: (r, g, b) => [.1 + r * .85, .08 + g * .78, .12 + b * .6].map(v => sCurve(v, -.1)) },
  { id: 'arctic', n: 'Dingin Arktik', f: (r, g, b) => [r * .88, g * .98 + .01, b * 1.1 + .04].map(v => sCurve(v, .2)) },
  { id: 'vivid', n: 'Super Vivid', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; return [l + (r - l) * 1.55, l + (g - l) * 1.55, l + (b - l) * 1.55].map(v => sCurve(v, .25)); } },
  { id: 'night', n: 'Malam Biru', f: (r, g, b) => { const l = .3 * r + .59 * g + .11 * b; return [l * .55 + r * .1, l * .7 + g * .1, l * .95 + b * .2 + .03]; } },
];
const LOOK_BY = Object.fromEntries(LOOKS.map(l => [l.id, l]));
function mixf(a, b, t) { return a + (b - a) * t; }
function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function sCurve(v, k) { v = clamp(v, 0, 1); const s = v * v * (3 - 2 * v); return clamp(v + (s - v) * k * 1.4, 0, 1); }

/* kurva monoton (Fritsch–Carlson) → tabel 256 */
function curveTable(pts) {
  const P2 = (pts && pts.length >= 2 ? pts : [[0, 0], [1, 1]]).slice().sort((a, b) => a[0] - b[0]);
  const n = P2.length, xs = P2.map(p => p[0]), ys = P2.map(p => p[1]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-9) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  const T = new Float32Array(256);
  for (let k = 0; k < 256; k++) {
    const x = k / 255;
    if (x <= xs[0]) { T[k] = ys[0]; continue; }
    if (x >= xs[n - 1]) { T[k] = ys[n - 1]; continue; }
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const hh = xs[i + 1] - xs[i], t = (x - xs[i]) / hh, t2 = t * t, t3 = t2 * t;
    T[k] = clamp((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hh * m[i + 1], 0, 1);
  }
  return T;
}
const isIdentityCurve = pts => !pts || pts.length < 2 || (pts.length === 2 && pts[0][0] === 0 && pts[0][1] === 0 && pts[1][0] === 1 && pts[1][1] === 1);
function rgb2hsl(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  let hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hh * 60, s, l];
}
function hsl2rgb(hh, s, l) {
  if (s <= 0) return [l, l, l];
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const H = hh / 360; return [f(H + 1 / 3), f(H), f(H - 1 / 3)];
}

const Grade = {
  cache: {},
  active(g) {
    if (!g) return false;
    if (g.look && LOOK_BY[g.look]) return true;
    if (g.lut && g.lut.b64) return true;
    if (g.curves && ['m', 'r', 'g', 'b'].some(k => !isIdentityCurve(g.curves[k]))) return true;
    if (g.hsl && Object.values(g.hsl).some(v => v && (v.h || v.s || v.l))) return true;
    return false;
  },
  key(g) { return JSON.stringify([g.look || '', g.lut ? g.lut.id : '', g.curves || null, g.hsl || null]); },
  build(g) {
    if (!this.active(g)) return null;
    const key = this.key(g);
    if (this.cache[key]) return this.cache[key];
    const N = 33, data = new Uint8Array(N * N * N * 4);
    const cv = g.curves || {};
    const Tm = isIdentityCurve(cv.m) ? null : curveTable(cv.m), Tr = isIdentityCurve(cv.r) ? null : curveTable(cv.r),
      Tg = isIdentityCurve(cv.g) ? null : curveTable(cv.g), Tb = isIdentityCurve(cv.b) ? null : curveTable(cv.b);
    const look = g.look && LOOK_BY[g.look] ? LOOK_BY[g.look].f : null;
    const ext = g.lut && g.lut.b64 ? this.decodeLut(g.lut) : null;
    const hsl = g.hsl && Object.values(g.hsl).some(v => v && (v.h || v.s || v.l)) ? g.hsl : null;
    const ct = (T, v) => { if (!T) return v; const x = clamp(v, 0, 1) * 255, i = Math.floor(x), f = x - i; return i >= 255 ? T[255] : T[i] + (T[i + 1] - T[i]) * f; };
    for (let gi = 0; gi < N; gi++) for (let bi = 0; bi < N; bi++) for (let ri = 0; ri < N; ri++) {
      let r = ri / (N - 1), gg = gi / (N - 1), b = bi / (N - 1);
      if (look) [r, gg, b] = look(r, gg, b).map(v => clamp(v, 0, 1));
      if (ext) [r, gg, b] = this.sample(ext, r, gg, b);
      if (hsl) {
        let [hh, s, l] = rgb2hsl(r, gg, b);
        if (s > .02) {
          let dh = 0, ds = 0, dl = 0;
          for (const B of HSL_BANDS) {
            const v = hsl[B.id]; if (!v) continue;
            let dist = Math.abs(hh - B.hue); if (dist > 180) dist = 360 - dist;
            const w = Math.max(0, 1 - dist / 42); if (!w) continue;
            const ww = w * w * (3 - 2 * w);
            dh += (v.h || 0) * ww * .6; ds += (v.s || 0) / 100 * ww; dl += (v.l || 0) / 100 * ww;
          }
          hh = (hh + dh + 360) % 360; s = clamp(s * (1 + ds), 0, 1); l = clamp(l + dl * .35 * Math.min(1, s * 2.5), 0, 1);
          [r, gg, b] = hsl2rgb(hh, s, l);
        }
      }
      r = ct(Tm, r); gg = ct(Tm, gg); b = ct(Tm, b);
      r = ct(Tr, r); gg = ct(Tg, gg); b = ct(Tb, b);
      const o = (gi * N * N + bi * N + ri) * 4;
      data[o] = clamp(r, 0, 1) * 255 + .5; data[o + 1] = clamp(gg, 0, 1) * 255 + .5; data[o + 2] = clamp(b, 0, 1) * 255 + .5; data[o + 3] = 255;
    }
    const keys = Object.keys(this.cache); if (keys.length > 40) delete this.cache[keys[0]];
    return (this.cache[key] = { N, data, key: key.length > 120 ? hashStr(key) : key });
  },
  decodeLut(l) {
    if (l._d) return l._d;
    const bin = atob(l.b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    Object.defineProperty(l, '_d', { value: { n: l.n, u }, enumerable: false, configurable: true });
    return l._d;
  },
  sample(L, r, g, b) {
    const n = L.n, u = L.u, f = v => clamp(v, 0, 1) * (n - 1);
    const x = f(r), y = f(g), z = f(b), x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z);
    const x1 = Math.min(n - 1, x0 + 1), y1 = Math.min(n - 1, y0 + 1), z1 = Math.min(n - 1, z0 + 1), fx = x - x0, fy = y - y0, fz = z - z0;
    const at = (i, j, k, c) => u[((k * n + j) * n + i) * 3 + c] / 255;
    const out = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      const c00 = mixf(at(x0, y0, z0, c), at(x1, y0, z0, c), fx), c10 = mixf(at(x0, y1, z0, c), at(x1, y1, z0, c), fx);
      const c01 = mixf(at(x0, y0, z1, c), at(x1, y0, z1, c), fx), c11 = mixf(at(x0, y1, z1, c), at(x1, y1, z1, c), fx);
      out[c] = mixf(mixf(c00, c10, fy), mixf(c01, c11, fy), fz);
    }
    return out;
  },
  /* .cube (Adobe/Resolve) → LUT 17³ ringkas (base64) */
  parseCube(txt, name) {
    let size = 0; const vals = []; let dmin = [0, 0, 0], dmax = [1, 1, 1];
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.trim(); if (!line || line[0] === '#') continue;
      const up = line.toUpperCase();
      if (up.startsWith('LUT_3D_SIZE')) { size = parseInt(line.split(/\s+/)[1]); continue; }
      if (up.startsWith('DOMAIN_MIN')) { dmin = line.split(/\s+/).slice(1, 4).map(Number); continue; }
      if (up.startsWith('DOMAIN_MAX')) { dmax = line.split(/\s+/).slice(1, 4).map(Number); continue; }
      if (/^[A-Z_]/.test(up)) continue;
      const p = line.split(/\s+/).map(Number); if (p.length >= 3 && p.every(v => isFinite(v))) vals.push(p[0], p[1], p[2]);
    }
    if (!size || vals.length < size * size * size * 3) throw new Error('file .cube tidak valid (butuh LUT 3D)');
    const src = { n: size, u: null };
    const f = new Float32Array(vals.slice(0, size * size * size * 3));
    for (let i = 0; i < f.length; i++) { const c = i % 3; f[i] = (f[i] - dmin[c]) / ((dmax[c] - dmin[c]) || 1); }
    const n = 17, u = new Uint8Array(n * n * n * 3);
    const at = (i, j, k, c) => f[((k * size + j) * size + i) * 3 + c];
    for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * (size - 1), y = j / (n - 1) * (size - 1), z = k / (n - 1) * (size - 1);
      const x0 = Math.floor(x), y0 = Math.floor(y), z0 = Math.floor(z), x1 = Math.min(size - 1, x0 + 1), y1 = Math.min(size - 1, y0 + 1), z1 = Math.min(size - 1, z0 + 1);
      const fx = x - x0, fy = y - y0, fz = z - z0;
      for (let c = 0; c < 3; c++) {
        const v = mixf(mixf(mixf(at(x0, y0, z0, c), at(x1, y0, z0, c), fx), mixf(at(x0, y1, z0, c), at(x1, y1, z0, c), fx), fy),
          mixf(mixf(at(x0, y0, z1, c), at(x1, y0, z1, c), fx), mixf(at(x0, y1, z1, c), at(x1, y1, z1, c), fx), fy), fz);
        u[((k * n + j) * n + i) * 3 + c] = clamp(v, 0, 1) * 255 + .5;
      }
    }
    void src;
    let bin = ''; for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
    return { id: uid('lut'), name: name || 'LUT', n, b64: btoa(bin) };
  },
  ensure(c) { c.grade = c.grade || { int: 1, curves: { m: [[0, 0], [1, 1]], r: [[0, 0], [1, 1]], g: [[0, 0], [1, 1]], b: [[0, 0], [1, 1]] }, hsl: {}, look: null, lut: null }; if (c.grade.int == null) c.grade.int = 1; return c.grade; },
  changed() { Comp.invalidate(); Engine.requestRender(); },
  /* pratinjau look di atas gambar contoh */
  preview(cv, lookId) {
    const img = this._img || (this._img = Object.assign(new Image(), { src: sampleImage() }));
    if (!img.complete || !img.naturalWidth) { img.addEventListener('load', () => this.preview(cv, lookId), { once: true }); return; }
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, cv.width, cv.height);
    if (!lookId) return;
    const id = g.getImageData(0, 0, cv.width, cv.height), d = id.data, f = LOOK_BY[lookId].f;
    for (let i = 0; i < d.length; i += 4) { const o = f(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); d[i] = clamp(o[0], 0, 1) * 255; d[i + 1] = clamp(o[1], 0, 1) * 255; d[i + 2] = clamp(o[2], 0, 1) * 255; }
    g.putImageData(id, 0, 0);
  },
};
function fmtCut(d) { return d < 60 ? (Math.round(d * 10) / 10).toLocaleString('id-ID') + ' dtk' : fmtDur(d); }
function hashStr(s) { let h1 = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h1 ^= s.charCodeAt(i); h1 = Math.imul(h1, 0x01000193); } return 'h' + (h1 >>> 0).toString(36) + s.length; }

/* =========================================================
   DYN — lapisan dinamis: progress bar & visualizer audio
   ========================================================= */
const DYN_KINDS = [
  { id: 'progress', n: 'Progress bar', aw: 6, ah: .22 },
  { id: 'progressDot', n: 'Progress titik', aw: 6, ah: .3 },
  { id: 'bars', n: 'Batang spektrum', aw: 3, ah: 1 },
  { id: 'mirror', n: 'Spektrum cermin', aw: 3, ah: 1 },
  { id: 'circle', n: 'Lingkar audio', aw: 1.6, ah: 1.6 },
  { id: 'wave', n: 'Gelombang', aw: 3.4, ah: .8 },
  { id: 'timer', n: 'Hitung waktu', aw: 2.2, ah: .6 },
];
const DYN_BY = Object.fromEntries(DYN_KINDS.map(k => [k.id, k]));
const Dyn = {
  ver: 0, fps: 30, bands: 32, data: null, frames: 0, sig: null, busy: false,
  sigOf() {
    const p = P(); if (!p) return '';
    return JSON.stringify(p.clips.filter(c => (c.type === 'video' || c.type === 'audio') && hasMediaAudio(c)).map(c => [c.mediaId, c.start, c.dur, c.in, c.speed, c.volume, c.muted, c.curve ? 1 : 0]));
  },
  needed() { const p = P(); return !!p && p.clips.some(c => c.type === 'sticker' && c.sk && c.sk.type === 'dyn' && !/progress|timer/.test(c.sk.v)); },
  async ensure() {
    if (!this.needed()) return;
    const sig = this.sigOf();
    if (sig === this.sig && this.data) return;
    if (this.busy) { while (this.busy) await sleep(60); return this.ensure(); }
    this.busy = true;
    try {
      const sr = 22050;
      const buf = await AudioMix.render({ sr, ch: 1 });
      const x = buf.getChannelData(0), hop = Math.round(sr / this.fps), N = 1024, B = this.bands;
      const frames = Math.max(1, Math.ceil(x.length / hop));
      const out = new Float32Array(frames * B);
      const re = new Float64Array(N), im = new Float64Array(N), win = new Float32Array(N);
      for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
      const edges = []; for (let b = 0; b <= B; b++) edges.push(Math.round(2 * Math.pow(N / 2 / 2, b / B)));
      const mx = new Float32Array(B).fill(1e-6);
      for (let f = 0; f < frames; f++) {
        const o = f * hop - N / 2;
        for (let i = 0; i < N; i++) { re[i] = (x[o + i] || 0) * win[i]; im[i] = 0; }
        fft(re, im, false);
        for (let b = 0; b < B; b++) {
          let s = 0; const a = edges[b], e = Math.max(a + 1, edges[b + 1]);
          for (let k = a; k < e && k < N / 2; k++) s += Math.hypot(re[k], im[k]);
          const v = Math.log10(1 + s / (e - a) * 4); out[f * B + b] = v; if (v > mx[b]) mx[b] = v;
        }
      }
      let gmx = 0; for (let b = 0; b < B; b++) gmx = Math.max(gmx, mx[b]);
      for (let f = 0; f < frames; f++) for (let b = 0; b < B; b++) { const i = f * B + b; out[i] = clamp(out[i] / (mx[b] * .55 + gmx * .45), 0, 1); }
      for (let b = 0; b < B; b++) for (let f = 1; f < frames; f++) { const i = f * B + b, pv = out[i - B]; if (out[i] < pv) out[i] = pv * .82 + out[i] * .18; }
      this.data = out; this.frames = frames; this.sig = sig; this.ver++;
      Comp.invalidateText(); Engine.requestRender();
    } catch (e) { console.warn('dyn', e); }
    this.busy = false;
  },
  soon: debounce(() => Dyn.ensure(), 700),
  levels(t) {
    const B = this.bands; const out = new Float32Array(B);
    if (!this.data) { for (let b = 0; b < B; b++) out[b] = .08 + .06 * Math.sin(b * .9 + t * 4) ** 2; return out; }
    const f = clamp(Math.floor(t * this.fps), 0, this.frames - 1);
    for (let b = 0; b < B; b++) out[b] = this.data[f * B + b];
    return out;
  },
  draw(g, sk, W, H, t) {
    const c1 = sk.color || '#ffc93c', c2 = sk.color2 || '#ffffff';
    if (this.sig !== this.sigOf() && this.needed()) this.soon();
    const dur = Math.max(.001, projDuration());
    const rr = (x, y, w, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hh, r); else g.rect(x, y, w, hh); };
    if (sk.v === 'progress' || sk.v === 'progressDot') {
      const p = clamp(t / dur, 0, 1), th = sk.v === 'progress' ? H * .7 : H * .32, y = (H - th) / 2, r = sk.round === false ? 0 : th / 2;
      g.fillStyle = rgba(c2, .28); rr(0, y, W, th, r); g.fill();
      g.fillStyle = c1; rr(0, y, Math.max(th, W * p), th, r); g.fill();
      if (sk.v === 'progressDot') { g.beginPath(); g.arc(clamp(W * p, H / 2, W - H / 2), H / 2, H * .46, 0, Math.PI * 2); g.fillStyle = c2; g.fill(); }
      return;
    }
    if (sk.v === 'timer') {
      const cur = fmtDur(t), tot = fmtDur(dur);
      g.font = `700 ${Math.round(H * .58)}px ${Fonts.css('Poppins')}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = rgba('#000000', .45); rr(0, 0, W, H, H * .3); g.fill();
      g.fillStyle = c1; g.fillText(cur + ' / ' + tot, W / 2, H * .54);
      return;
    }
    const L = this.levels(t), B = L.length, gain = sk.gain == null ? 1 : sk.gain;
    const grad = g.createLinearGradient(0, H, 0, 0); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
    g.fillStyle = grad; g.strokeStyle = grad;
    if (sk.v === 'bars' || sk.v === 'mirror') {
      const n = B, gap = W / n * .28, bw = W / n - gap;
      for (let i = 0; i < n; i++) {
        const v = clamp(L[i] * gain, .03, 1), bh = v * (sk.v === 'mirror' ? H * .5 : H);
        const x = i * (bw + gap) + gap / 2;
        if (sk.v === 'mirror') rr(x, H / 2 - bh, bw, bh * 2, Math.min(bw / 2, bh)); else rr(x, H - bh, bw, bh, Math.min(bw / 2, bh / 2));
        g.fill();
      }
    } else if (sk.v === 'circle') {
      const cx = W / 2, cy = H / 2, r0 = Math.min(W, H) * .28, n = B * 2;
      g.lineWidth = Math.max(2, Math.min(W, H) * .018); g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const v = clamp(L[i < B ? i : n - 1 - i] * gain, .04, 1), a = i / n * Math.PI * 2 - Math.PI / 2;
        const r1 = r0 + v * Math.min(W, H) * .2;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      }
      g.beginPath(); g.arc(cx, cy, r0 * .9, 0, Math.PI * 2); g.lineWidth = Math.max(2, Math.min(W, H) * .012); g.stroke();
    } else {
      g.lineWidth = Math.max(2, H * .06); g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath();
      const n = 64;
      for (let i = 0; i <= n; i++) {
        const b = Math.floor(i / n * (B - 1)), v = clamp(L[b] * gain, 0, 1);
        const y = H / 2 + Math.sin(i * .55 + t * 9) * v * H * .42;
        if (i) g.lineTo(i / n * W, y); else g.moveTo(0, y);
      }
      g.stroke();
    }
  },
  add(kind) {
    if (!P()) return;
    const k = DYN_BY[kind] || DYN_KINDS[0];
    const isProg = /progress|timer/.test(kind);
    const sk = { type: 'dyn', v: k.id, aw: k.aw, ah: k.ah, color: '#ffc93c', color2: '#ffffff', gain: 1 };
    Hist.save();
    const dur = isProg ? Math.max(1, projDuration()) : Math.max(1, projDuration() - S.time);
    const c = newClip('sticker', { sk, start: isProg ? 0 : S.time, dur, scale: kind === 'circle' ? .8 : 1, y: isProg ? (kind === 'timer' ? -.4 : .46) : .25, name: k.n });
    c.trackId = freeTrackFor('sticker', c.start, clipEnd(c)).id;
    P().clips.push(c);
    App.select([c.id]); App.changed({ tl: true, insp: true });
    this.ensure();
    toast(k.n + ' ditambahkan');
  },
};

/* =========================================================
   SMART — alat edit pintar
   ========================================================= */
const Smart = {
  /* hapus rentang [a,b] dari timeline dan rapatkan (ripple) */
  cutRange(a, b, o = {}) {
    const p = P(), eps = 1e-3, d = b - a;
    if (d <= eps) return;
    const mt = mainTrack();
    const affect = c => o.allTracks !== false || c.trackId === mt.id || c.cap;
    for (const c of [...p.clips]) {
      if (!affect(c) || c.start >= b - eps || clipEnd(c) <= a + eps) continue;
      if (b < clipEnd(c) - eps && b > c.start + eps) Act.splitClip(c, b);
      if (a > c.start + eps && a < clipEnd(c) - eps) Act.splitClip(c, a);
    }
    const gone = new Set(p.clips.filter(c => affect(c) && c.start >= a - eps && clipEnd(c) <= b + eps).map(c => c.id));
    p.clips = p.clips.filter(c => !gone.has(c.id));
    gone.forEach(id => Engine.dropClip(id));
    for (const c of p.clips) if (c.start >= b - eps) c.start = Math.max(0, c.start - d);
    p.markers = (p.markers || []).filter(m => m.t < a || m.t > b).map(m => (m.t >= b ? Object.assign(m, { t: m.t - d }) : m));
  },
  cutRanges(ranges, o) {
    const rs = ranges.filter(r => r[1] - r[0] > .02).sort((x, y) => y[0] - x[0]);
    for (const [a, b] of rs) this.cutRange(a, b, o);
    S.sel.clear(); compactMain(); removeEmptyTracks();
    return rs.reduce((s, r) => s + r[1] - r[0], 0);
  },
  rms(x, sr, win = .02) {
    const n = Math.round(sr * win), m = Math.floor(x.length / n), out = new Float32Array(m);
    for (let i = 0; i < m; i++) { let s = 0; const o = i * n; for (let j = 0; j < n; j += 2) s += x[o + j] * x[o + j]; out[i] = 10 * Math.log10(s / (n / 2) + 1e-10); }
    return out;
  },
  /* ---------- hapus jeda (silence) ---------- */
  async findSilences(o) {
    const p = P(), mt = mainTrack(), sr = 16000, win = .02, out = [];
    for (const c of clipsOn(mt.id)) {
      if (c.type !== 'video' || c.curve || !hasMediaAudio(c)) continue;
      const buf = await Media.decode(c.mediaId, sr); if (!buf) continue;
      const x = buf.getChannelData(0), spd = c.speed || 1;
      const a = Math.floor(c.in * sr), len = Math.min(x.length - a, Math.ceil(c.dur * spd * sr));
      if (len <= 0) continue;
      const db = this.rms(x.subarray(a, a + len), sr, win);
      const sorted = Array.from(db).sort((u, v) => u - v);
      const loud = sorted[Math.floor(sorted.length * .95)] || -20;
      const thr = o.auto ? Math.max(-55, Math.min(o.db, loud - 26)) : o.db;
      let run = -1;
      const flush = (i) => {
        const s0 = run * win, s1 = i * win;
        if ((s1 - s0) / spd >= o.min) {
          const ta = c.start + (s0 + o.pad) / spd, tb = c.start + (s1 - o.pad) / spd;
          if (tb - ta > .05) out.push([Math.max(c.start, ta), Math.min(clipEnd(c), tb)]);
        }
      };
      for (let i = 0; i < db.length; i++) {
        if (db[i] < thr) { if (run < 0) run = i; }
        else if (run >= 0) { flush(i); run = -1; }
      }
      if (run >= 0) flush(db.length);
    }
    void p;
    return out;
  },
  async removeSilence() {
    if (!P() || !clipsOn(mainTrack().id).some(c => c.type === 'video' && hasMediaAudio(c))) { toast('Butuh klip video bersuara di trek utama'); return; }
    const o = this.silOpt || (this.silOpt = { db: -40, min: .6, pad: .12, auto: true, allTracks: true });
    let found = null;
    const info = h('div', { class: 'hint box' }, 'Tekan "Analisis" untuk mencari bagian hening.');
    const analyse = async () => {
      info.textContent = 'Menganalisis audio…';
      found = await this.findSilences(o);
      const tot = found.reduce((s, r) => s + r[1] - r[0], 0);
      info.textContent = found.length ? `Ditemukan ${found.length} jeda, total ${fmtCut(tot)} akan dihapus.` : 'Tidak ada jeda yang memenuhi pengaturan.';
      Markers.show(found);
    };
    const body = h('div', null,
      h('p', { class: 'hint' }, 'Memotong bagian tanpa suara (jeda, napas, "ehm") di video trek utama secara otomatis — cocok untuk vlog, tutorial, dan podcast.'),
      UI.row('Ambang otomatis', h('div', { class: 'grow' }), UI.toggle(o.auto, v => o.auto = v)),
      UI.slider({ label: 'Ambang (dB)', min: -60, max: -20, step: 1, value: o.db, onInput: v => o.db = v }),
      UI.slider({ label: 'Jeda minimal (dtk)', min: .2, max: 3, step: .1, value: o.min, onInput: v => o.min = v }),
      UI.slider({ label: 'Sisakan tepi (dtk)', min: 0, max: .5, step: .02, value: o.pad, onInput: v => o.pad = v }),
      UI.row('Potong semua trek', h('div', { class: 'grow' }), UI.toggle(o.allTracks, v => o.allTracks = v)),
      h('p', { class: 'hint' }, 'Jika "Potong semua trek" aktif, subtitle & lapisan lain ikut terpotong agar tetap sinkron.'),
      info);
    const r = await modal({ title: 'Hapus jeda otomatis', body, buttons: [{ label: 'Batal', value: null, cls: 'ghost' }, { label: 'Analisis', cls: 'ghost', onClick: async () => { await analyse(); return false; } }, { label: 'Hapus jeda', value: 'go', cls: 'accent' }] });
    Markers.clear();
    if (r !== 'go') return;
    if (!found) await analyse();
    if (!found.length) { toast('Tidak ada jeda yang dihapus'); return; }
    Hist.save();
    const tot = this.cutRanges(found, { allTracks: o.allTracks });
    App.changed({ tl: true, insp: true }); TL.fit();
    toast(`${found.length} jeda dihapus (−${fmtCut(tot)})`, null, 3500);
  },
  /* ---------- deteksi adegan ---------- */
  async detectScenes(c) {
    c = c || Act.one() || clipsOn(mainTrack().id).find(x => x.type === 'video');
    if (!c || c.type !== 'video') { toast('Pilih klip video'); return; }
    const m = mediaById(c.mediaId);
    const prog = Pro.progress('Deteksi adegan', 'Mencari pergantian adegan…');
    try {
      const AW = 64, AH = Math.max(8, Math.round(AW * m.h / m.w)), sf = 6;
      const cv = h('canvas', { width: AW, height: AH }), g = cv.getContext('2d', { willReadFrequently: true });
      const hist = () => { const d = g.getImageData(0, 0, AW, AH).data, hst = new Float32Array(48); for (let i = 0; i < d.length; i += 4) { hst[d[i] >> 4]++; hst[16 + (d[i + 1] >> 4)]++; hst[32 + (d[i + 2] >> 4)]++; } const n = AW * AH; for (let i = 0; i < 48; i++) hst[i] /= n; return hst; };
      const diffs = []; let prev = null;
      const N = Math.max(2, Math.floor(c.dur * sf));
      await withVideo(m.id, async v => {
        for (let k = 0; k <= N && !prog.cancelled; k++) {
          const lt = Math.min(c.dur - .02, k / sf);
          await seekVideo(v, clamp(Engine.mediaTime(c, c.start + lt), 0, m.duration - .05));
          g.drawImage(v, 0, 0, AW, AH);
          const cur = hist();
          if (prev) { let s = 0; for (let i = 0; i < 48; i++) s += Math.abs(cur[i] - prev[i]); diffs.push({ lt, d: s / 3 }); }
          prev = cur; prog.set(k / N);
        }
      });
      if (prog.cancelled) { prog.close(); return; }
      const mean = diffs.reduce((s, x) => s + x.d, 0) / Math.max(1, diffs.length);
      const sd = Math.sqrt(diffs.reduce((s, x) => s + (x.d - mean) ** 2, 0) / Math.max(1, diffs.length));
      const thr = Math.max(.32, mean + sd * 3);
      const cuts = []; let last = -9;
      for (let i = 0; i < diffs.length; i++) {
        const x = diffs[i];
        if (x.d > thr && x.d >= (diffs[i - 1] || { d: 0 }).d && x.d >= (diffs[i + 1] || { d: 0 }).d && x.lt - last > .6 && x.lt > .3 && x.lt < c.dur - .3) { cuts.push(x.lt - .5 / sf); last = x.lt; }
      }
      prog.close();
      if (!cuts.length) { toast('Tidak ditemukan pergantian adegan'); return; }
      Hist.save();
      let cur = c; const made = [c.id];
      for (const lt of cuts) { const r = Act.splitClip(cur, c.start + lt); if (r) { made.push(r.id); cur = r; } }
      App.select(made); App.changed({ tl: true, insp: true });
      toast(`Dipotong menjadi ${made.length} adegan`, null, 3000);
    } catch (e) { prog.close(); toast('Gagal: ' + e.message, 'err'); }
  },
  /* ---------- zoom otomatis (Ken Burns / punch) ---------- */
  ZOOMS: [
    { id: 'in', n: 'Perbesar pelan' }, { id: 'out', n: 'Perkecil pelan' }, { id: 'punch', n: 'Hentak (punch-in)' },
    { id: 'panL', n: 'Geser kiri' }, { id: 'panR', n: 'Geser kanan' }, { id: 'ken', n: 'Ken Burns' }, { id: 'pulse', n: 'Denyut ketukan' }, { id: 'off', n: 'Hapus zoom' },
  ],
  autoZoom(c, kind, amt = .18, quiet) {
    if (!c || !['video', 'image'].includes(c.type)) { toast('Pilih klip video/foto'); return; }
    if (!quiet) Hist.save();
    c.kf = c.kf || {}; const D = c.dur, s0 = c.scale || 1;
    delete c.kf.scale; delete c.kf.x; delete c.kf.y;
    const K = (arr) => arr.map(([t, v]) => ({ t: clamp(t, 0, D), v }));
    if (kind === 'in') c.kf.scale = K([[0, s0], [D, s0 * (1 + amt)]]);
    else if (kind === 'out') c.kf.scale = K([[0, s0 * (1 + amt)], [D, s0]]);
    else if (kind === 'punch') { const t1 = Math.min(D * .35, 1.2); c.kf.scale = K([[0, s0], [t1, s0], [t1 + .12, s0 * (1 + amt * 1.4)], [D, s0 * (1 + amt * 1.4)]]); }
    else if (kind === 'panL' || kind === 'panR') { const z = s0 * (1 + amt); c.kf.scale = K([[0, z], [D, z]]); const dx = amt * .45 * (kind === 'panL' ? 1 : -1); c.kf.x = K([[0, dx], [D, -dx]]); }
    else if (kind === 'ken') { c.kf.scale = K([[0, s0 * 1.04], [D, s0 * (1.04 + amt)]]); c.kf.x = K([[0, -amt * .2], [D, amt * .2]]); c.kf.y = K([[0, amt * .12], [D, -amt * .12]]); }
    else if (kind === 'pulse') {
      const beats = (P().markers || []).map(m => m.t - c.start).filter(t => t > 0 && t < D);
      const ts = beats.length ? beats : Array.from({ length: Math.floor(D / .5) }, (_, i) => (i + 1) * .5);
      const arr = [[0, s0]]; for (const t of ts) { arr.push([t - .01, s0], [t + .06, s0 * (1 + amt * .6)], [t + .3, s0]); }
      arr.push([D, s0]); c.kf.scale = K(arr.sort((a, b) => a[0] - b[0]));
    }
    for (const k of ['scale', 'x', 'y']) if (c.kf[k] && !c.kf[k].length) delete c.kf[k];
    c.kfEase = 'smooth';
    if (quiet) return;
    App.changed({ tl: true, insp: true });
    toast(kind === 'off' ? 'Zoom dihapus' : 'Zoom otomatis diterapkan', null, 1500);
  },
  /* ---------- short otomatis dari video panjang ---------- */
  async autoShort() {
    const p = P(); if (!p) return;
    const vids = p.media.filter(m => m.type === 'video' && m.duration > 8);
    if (!vids.length) { toast('Impor video panjang (lebih dari 8 detik) dulu'); return; }
    const o = this.shortOpt || (this.shortOpt = { media: vids.sort((a, b) => b.duration - a.duration)[0].id, len: 30, mode: 'best', ratio: '9:16', reframe: true, caps: false });
    if (!vids.find(m => m.id === o.media)) o.media = vids[0].id;
    const body = h('div', null,
      h('p', { class: 'hint' }, 'AI memilih bagian paling menarik (suara paling hidup + pergantian adegan) dan menyusunnya menjadi video pendek vertikal di proyek baru. Proyek ini tidak diubah.'),
      UI.row('Sumber', UI.select(vids.map(m => ({ value: m.id, label: m.name + ' (' + fmtDur(m.duration) + ')' })), o.media, v => o.media = v)),
      UI.row('Durasi', UI.seg([{ value: 15, label: '15 dtk' }, { value: 30, label: '30 dtk' }, { value: 60, label: '60 dtk' }], o.len, v => o.len = v)),
      UI.row('Gaya', UI.seg([{ value: 'best', label: 'Satu bagian terbaik' }, { value: 'montage', label: 'Montase sorotan' }], o.mode, v => o.mode = v)),
      UI.row('Format', UI.seg([{ value: '9:16', label: '9:16' }, { value: '1:1', label: '1:1' }, { value: '4:5', label: '4:5' }], o.ratio, v => o.ratio = v)),
      UI.row('Bingkai ulang AI', h('div', { class: 'grow' }), UI.toggle(o.reframe, v => o.reframe = v)),
      UI.row('Subtitle otomatis', h('div', { class: 'grow' }), UI.toggle(o.caps, v => o.caps = v)),
      h('p', { class: 'hint' }, 'Bingkai ulang & subtitle butuh internet saat pertama dipakai (unduh model AI).'));
    if (await modal({ title: 'Short otomatis', body, buttons: [{ label: 'Batal', value: null, cls: 'ghost' }, { label: 'Buat short', value: 'go', cls: 'accent' }] }) !== 'go') return;
    const m = mediaById(o.media);
    const prog = Pro.progress('Short otomatis', 'Menganalisis audio…');
    try {
      const sr = 16000, buf = m.hasAudio !== false ? await Media.decode(m.id, sr) : null;
      const secs = Math.floor(m.duration), score = new Float32Array(secs);
      if (buf) {
        const db = this.rms(buf.getChannelData(0), sr, .05), per = 20;
        for (let s = 0; s < secs; s++) {
          let mean = 0, v2 = 0, n = 0;
          for (let i = s * per; i < Math.min(db.length, (s + 1) * per); i++) { mean += db[i]; v2 += db[i] * db[i]; n++; }
          if (!n) continue; mean /= n; const sd = Math.sqrt(Math.max(0, v2 / n - mean * mean));
          score[s] = clamp((mean + 50) / 40, 0, 1) * .7 + clamp(sd / 12, 0, 1) * .3;
        }
      }
      prog.text('Mencari pergantian adegan…'); prog.set(.3);
      const AW = 48, AH = Math.max(8, Math.round(AW * m.h / m.w));
      const cv = h('canvas', { width: AW, height: AH }), g = cv.getContext('2d', { willReadFrequently: true });
      let prevH = null; const step = Math.max(1, Math.round(secs / 240));
      await withVideo(m.id, async v => {
        for (let s = 0; s < secs && !prog.cancelled; s += step) {
          await seekVideo(v, Math.min(m.duration - .05, s + .5)); g.drawImage(v, 0, 0, AW, AH);
          const d = g.getImageData(0, 0, AW, AH).data, hst = new Float32Array(16); for (let i = 0; i < d.length; i += 4) hst[(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) >> 4]++;
          if (prevH) { let df = 0; for (let i = 0; i < 16; i++) df += Math.abs(hst[i] - prevH[i]) / (AW * AH); for (let k = s; k < Math.min(secs, s + step); k++) score[k] += clamp(df, 0, 1) * .35; }
          prevH = hst; prog.set(.3 + .5 * s / secs);
        }
      });
      if (prog.cancelled) { prog.close(); return; }
      const L = Math.min(o.len, secs);
      let segs = [];
      if (o.mode === 'best' || secs <= L + 2) {
        let best = -1, bi = 0, acc = 0;
        for (let s = 0; s < secs; s++) { acc += score[s]; if (s >= L) acc -= score[s - L]; if (s >= L - 1 && acc > best) { best = acc; bi = s - L + 1; } }
        segs = [[bi, bi + L]];
      } else {
        const seg = o.len <= 15 ? 3 : 5, cand = [];
        for (let s = 0; s + seg <= secs; s++) { let a = 0; for (let k = s; k < s + seg; k++) a += score[k]; cand.push([a, s]); }
        cand.sort((x, y) => y[0] - x[0]);
        for (const [, s] of cand) { if (segs.length * seg >= L) break; if (segs.every(([a, b]) => s + seg <= a - 1 || s >= b + 1)) segs.push([s, s + seg]); }
        segs.sort((x, y) => x[0] - y[0]);
      }
      prog.text('Menyusun proyek baru…'); prog.set(.85);
      // proyek baru dengan salinan media
      const np = newProject({ ratio: o.ratio, res: p.res, fps: p.fps, name: 'Short — ' + m.name.replace(/\.\w+$/, '') });
      const nid = uid('m'), blob = await DB.get('blobs', m.id);
      await DB.put('blobs', blob, nid); await Store.addMediaKey(np.id, nid);
      const der = await DB.get('derived', m.id); if (der) await DB.put('derived', der, nid);
      np.media.push(Object.assign(deepClone(m), { id: nid }));
      const mt = np.tracks[0]; let t = 0;
      for (const [a, b] of segs) { const c = newClip('video', { mediaId: nid, in: a, dur: b - a, start: t, name: m.name, fit: 'fill', trackId: mt.id }); np.clips.push(c); t += b - a; }
      await DB.put('projects', np);
      prog.close();
      await App.openProject(np.id);
      toast(`Short ${fmtDur(t)} dibuat dari ${segs.length} bagian`, null, 3500);
      if (o.reframe) for (const c of clipsOn(mainTrack().id)) await Pro.autoReframe(c);
      if (o.caps) await Captions.auto({ lang: (Panels.capOpts || {}).lang || 'indonesian', model: 'base' });
      if (o.caps) CapStyles.applyAll('pop');
    } catch (e) { console.error(e); prog.close(); toast('Gagal membuat short: ' + (e.message || e), 'err'); }
  },
  /* ---------- edit lewat transkrip ---------- */
  FILLER: /^(e+h*m*|h*m+|uh+m*|um+|ah+|anu|apa namanya|gitu|kayak|eh+|em+)[.,!?…\s]*$/i,
  transcript() {
    const caps = P().clips.filter(c => c.cap && c.type === 'text').sort((a, b) => a.start - b.start);
    const mark = new Set();
    const list = h('div', { class: 'tr-list' });
    const cnt = h('b', null, '0');
    const upd = () => { cnt.textContent = mark.size; };
    const renderList = q => {
      list.innerHTML = '';
      for (const c of caps) {
        if (q && !c.text.toLowerCase().includes(q)) continue;
        const it = h('div', { class: 'tr-item' + (mark.has(c.id) ? ' del' : '') },
          h('span', { class: 'tr-t' }, fmtDur(c.start)), h('span', { class: 'tr-x' }, c.text));
        it.onclick = () => { if (mark.has(c.id)) mark.delete(c.id); else mark.add(c.id); it.classList.toggle('del'); upd(); };
        it.ondblclick = () => Engine.seek(c.start + .01);
        list.append(it);
      }
      if (!caps.length) list.append(h('div', { class: 'hint box' }, 'Belum ada transkrip. Buat subtitle otomatis dulu (panel Subtitle), lalu buka lagi.'));
    };
    const search = h('input', { class: 'inp', placeholder: 'Cari kata…', type: 'search' });
    search.addEventListener('input', () => renderList(search.value.toLowerCase().trim()));
    search.addEventListener('keydown', e => e.stopPropagation());
    renderList('');
    const body = h('div', null,
      h('p', { class: 'hint' }, 'Edit video seperti mengedit dokumen: klik kalimat yang ingin dibuang (tercoret merah), lalu tekan "Hapus dari video". Klik dua kali untuk melompat ke kalimat itu.'),
      h('div', { class: 'btn-row' }, search, UI.btn('Tandai kata pengisi', 'ai', () => { caps.forEach(c => { if (this.FILLER.test(c.text.trim())) mark.add(c.id); }); renderList(search.value.toLowerCase().trim()); upd(); toast(mark.size + ' kalimat ditandai'); })),
      list, h('p', { class: 'hint' }, h('span', null, 'Ditandai: '), cnt));
    modal({ title: 'Edit lewat transkrip', wide: true, body, buttons: [{ label: 'Tutup', value: null, cls: 'ghost' }, { label: 'Hapus dari video', cls: 'accent', onClick: () => {
      if (!mark.size) { toast('Belum ada yang ditandai'); return false; }
      Hist.save();
      const rs = caps.filter(c => mark.has(c.id)).map(c => [c.start, clipEnd(c)]);
      const merged = []; for (const r of rs) { const l = merged[merged.length - 1]; if (l && r[0] - l[1] < .05) l[1] = r[1]; else merged.push(r.slice()); }
      const tot = this.cutRanges(merged, { allTracks: true });
      App.changed({ tl: true, insp: true }); Panels.refresh();
      toast(`${mark.size} kalimat dihapus (−${fmtCut(tot)})`, null, 3000);
    } }] });
  },
};
/* penanda sementara untuk pratinjau hasil analisis */
const Markers = {
  shown: null,
  show(ranges) { this.clear(); const p = P(); this.shown = ranges.map(r => ({ t: r[0], tmp: true, color: '#ff5d62' })); p.markers = [...(p.markers || []), ...this.shown]; TL.render(); },
  clear() { if (!this.shown || !P()) return; P().markers = (P().markers || []).filter(m => !m.tmp); this.shown = null; TL.render(); },
};

/* =========================================================
   TRACKER — pelacakan gerak (teks/stiker/hamparan mengikuti objek)
   ========================================================= */
const Tracker = {
  targetFor(c) {
    const p = P(), t = S.time;
    const order = p.tracks.map(tr => tr.id);
    const myIdx = order.indexOf(c.trackId);
    let best = null;
    for (const v of p.clips) {
      if (v === c || v.type !== 'video' || t < v.start || t >= clipEnd(v)) continue;
      const tr = trackById(v.trackId); if (!tr || tr.hidden) continue;
      const i = order.indexOf(v.trackId);
      if (myIdx >= 0 && i >= myIdx && c.type !== 'video') continue;
      if (!best || i > order.indexOf(best.trackId)) best = v;
    }
    return best;
  },
  async run(c, o = {}) {
    if (!c || !['text', 'sticker', 'image', 'video'].includes(c.type)) { toast('Pilih teks, stiker, atau hamparan yang ingin dilacak'); return; }
    if (S.time < c.start || S.time >= clipEnd(c)) { toast('Pindahkan playhead ke dalam klip'); return; }
    const vc = this.targetFor(c);
    if (!vc) { toast('Tidak ada video di bawah klip ini pada posisi playhead'); return; }
    const p = P(), m = mediaById(vc.mediaId), W = p.width, H = p.height;
    const t0 = S.time, tEnd = Math.min(clipEnd(c), clipEnd(vc)) - .01;
    const G0 = Comp.geom(vc, t0), C0 = Comp.geom(c, t0);
    const toVid = (G, px, py) => [(px - (G.cx - G.w / 2)) / G.w, (py - (G.cy - G.h / 2)) / G.h];
    const toProj = (G, u, v) => [G.cx - G.w / 2 + u * G.w, G.cy - G.h / 2 + v * G.h];
    let [u, v] = toVid(G0, C0.cx, C0.cy);
    if (u < 0 || u > 1 || v < 0 || v > 1) { toast('Letakkan klip tepat di atas objek yang ingin dilacak', 'err'); return; }
    const prog = Pro.progress('Pelacakan gerak', 'Mengikuti objek…');
    try {
      const AW = 256, AH = Math.max(32, Math.round(AW * m.h / m.w)), sf = o.fps || 15;
      const cv = h('canvas', { width: AW, height: AH }), g = cv.getContext('2d', { willReadFrequently: true });
      const gray = () => { const d = g.getImageData(0, 0, AW, AH).data, out = new Float32Array(AW * AH); for (let i = 0, j = 0; i < d.length; i += 4, j++) out[j] = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return out; };
      const R = Math.round(clamp(o.size || 12, 6, 30)), S2 = 18;
      let tpl = null, px = u * AW, py = v * AH;
      const pts = [];
      const N = Math.max(1, Math.floor((tEnd - t0) * sf));
      await withVideo(m.id, async vid => {
        for (let k = 0; k <= N && !prog.cancelled; k++) {
          const t = Math.min(tEnd, t0 + k / sf);
          await seekVideo(vid, clamp(Engine.mediaTime(vc, t), 0, m.duration - .05));
          g.drawImage(vid, 0, 0, AW, AH);
          const f = gray();
          const patch = (cx, cy) => { const a = new Float32Array((2 * R + 1) ** 2); let i = 0; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) a[i++] = f[clamp(Math.round(cy + y), 0, AH - 1) * AW + clamp(Math.round(cx + x), 0, AW - 1)]; return a; };
          if (!tpl) tpl = patch(px, py);
          else {
            let best = 1e18, bx = px, by = py;
            const tm = tpl.reduce((s, x) => s + x, 0) / tpl.length;
            for (let dy = -S2; dy <= S2; dy++) for (let dx = -S2; dx <= S2; dx++) {
              const cx = Math.round(px + dx), cy = Math.round(py + dy);
              if (cx - R < 0 || cy - R < 0 || cx + R >= AW || cy + R >= AH) continue;
              let mean = 0; for (let y = -R; y <= R; y += 2) for (let x = -R; x <= R; x += 2) mean += f[(cy + y) * AW + cx + x];
              mean /= ((R + 1) ** 2);
              let sad = 0, i = 0;
              for (let y = -R; y <= R; y++) { for (let x = -R; x <= R; x++, i++) if (!((x | y) & 1)) sad += Math.abs((f[(cy + y) * AW + cx + x] - mean) - (tpl[i] - tm)); if (sad > best) break; }
              if (sad < best) { best = sad; bx = cx; by = cy; }
            }
            px = bx; py = by;
            const np2 = patch(px, py); for (let i = 0; i < tpl.length; i++) tpl[i] = tpl[i] * .85 + np2[i] * .15;
          }
          pts.push({ t, u: px / AW, v: py / AH });
          prog.set(k / N);
        }
      });
      if (prog.cancelled || pts.length < 2) { prog.close(); return; }
      Hist.save();
      const sm = pts.map((q, i) => { let a = 0, b = 0, n = 0; for (let j = Math.max(0, i - 1); j <= Math.min(pts.length - 1, i + 1); j++) { a += pts[j].u; b += pts[j].v; n++; } return { t: q.t, u: a / n, v: b / n }; });
      const off = [C0.cx - toProj(G0, sm[0].u, sm[0].v)[0], C0.cy - toProj(G0, sm[0].u, sm[0].v)[1]];
      c.kf = c.kf || {};
      const keep = (arr, prop) => { const before = (arr || []).filter(f => f.t < t0 - c.start - 1e-3); if (before.length) return before; return t0 - c.start > .01 ? [{ t: 0, v: Comp.kfVal(c, prop, 0) }] : []; };
      const kx = keep(c.kf.x, 'x'), ky = keep(c.kf.y, 'y');
      for (const q of sm) {
        const G = Comp.geom(vc, q.t), [X, Y] = toProj(G, q.u, q.v);
        kx.push({ t: q.t - c.start, v: (X + off[0] - W / 2) / W }); ky.push({ t: q.t - c.start, v: (Y + off[1] - H / 2) / H });
      }
      c.kf.x = kx; c.kf.y = ky; c.kfEase = 'linear'; c.tracked = { target: vc.id, at: t0 };
      prog.close();
      App.changed({ tl: true, insp: true });
      toast('Pelacakan selesai — klip mengikuti objek', null, 3000);
    } catch (e) { console.error(e); prog.close(); toast('Pelacakan gagal: ' + e.message, 'err'); }
  },
  clear(c) { if (!c || !c.kf) return; Hist.save(); const x = Comp.kfVal(c, 'x', S.time - c.start), y = Comp.kfVal(c, 'y', S.time - c.start); delete c.kf.x; delete c.kf.y; c.x = x; c.y = y; c.tracked = null; App.changed({ tl: true, insp: true }); },
};

/* =========================================================
   CAPSTYLES — gaya subtitle viral + sorot kata kunci
   ========================================================= */
const CAP_PRESETS = [
  { id: 'pop', n: 'Pop Tegas', s: { font: 'Montserrat', bold: true, size: 64, upper: true, color: '#ffffff', stroke: { on: true, color: '#000000', w: 9 }, shadow: { on: true, color: '#000000', a: .6, blur: 0, x: 0, y: 6 }, hlColor: '#ffd400', kwColor: '#3ddc97' }, anim: { in: 'wordPop' }, kw: true },
  { id: 'karaoke', n: 'Karaoke Kuning', s: { font: 'Poppins', bold: true, size: 58, upper: false, color: '#ffffff', stroke: { on: true, color: '#000000', w: 7 }, hlColor: '#ffd400' }, anim: { loop: 'karaoke' } },
  { id: 'neon', n: 'Neon Malam', s: { font: 'Poppins', bold: true, size: 56, color: '#ffffff', stroke: { on: false }, glow: { on: true, color: '#00e5ff', blur: 22 }, kwColor: '#ff4bc8' }, anim: { in: 'fade' }, kw: true },
  { id: 'box', n: 'Kotak Gelap', s: { font: 'Kanit', bold: true, size: 50, color: '#ffffff', stroke: { on: false }, bg: { on: true, color: '#000000', a: .72, p: 18, r: 14 }, kwColor: '#ffc93c' }, anim: { in: 'fade' }, kw: true },
  { id: 'minimal', n: 'Minimal Bersih', s: { font: 'Montserrat', bold: false, size: 46, color: '#ffffff', stroke: { on: false }, shadow: { on: true, color: '#000000', a: .7, blur: 12, x: 0, y: 2 } }, anim: { in: 'fade' } },
  { id: 'comic', n: 'Komik Ceria', s: { font: 'Bangers', bold: false, size: 70, upper: true, color: '#ffe14b', stroke: { on: true, color: '#1a1a1a', w: 10 }, kwColor: '#ff5d62' }, anim: { in: 'wordPop' }, kw: true },
  { id: 'type', n: 'Mesin Ketik', s: { font: 'Courier New', bold: true, size: 46, color: '#ffffff', stroke: { on: false }, bg: { on: true, color: '#111111', a: .8, p: 14, r: 6 } }, anim: { in: 'typewriter' } },
  { id: 'gradient', n: 'Gradasi Sunset', s: { font: 'Montserrat', bold: true, size: 62, upper: true, grad: { on: true, c1: '#ffd36b', c2: '#ff5d8f' }, stroke: { on: true, color: '#1b0b16', w: 8 } }, anim: { in: 'wordPop' } },
];
const CAP_BY = Object.fromEntries(CAP_PRESETS.map(c => [c.id, c]));
const STOP = new Set('yang dan di ke dari ini itu untuk dengan pada adalah akan juga atau tidak bisa ada saya kamu kita kami mereka dia aku nya lah kah pun the a an of to in on is are and or for with this that it you we they be as at by was were has have'.split(' '));
const CapStyles = {
  keywords(text) {
    const ws = (text.match(/\S+/g) || []).map(w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
    const cand = ws.filter(w => !STOP.has(w) && (w.length >= 6 || /\d/.test(w)));
    cand.sort((a, b) => (/\d/.test(b) ? 99 : b.length) - (/\d/.test(a) ? 99 : a.length));
    return cand.slice(0, ws.length > 6 ? 2 : 1);
  },
  apply(c, id) {
    const pr = CAP_BY[id]; if (!pr || c.type !== 'text') return;
    c.style = makeTextStyle(Object.assign({}, CAPTION_STYLE, pr.s));
    Fonts.ensure(c.style.font);
    c.anim = {};
    if (pr.anim.in) c.anim.in = { id: pr.anim.in, dur: pr.anim.in === 'typewriter' || pr.anim.in === 'wordPop' ? Math.min(c.dur * .7, 1.5) : .3 };
    if (pr.anim.loop) c.anim.loop = { id: pr.anim.loop, speed: 1 };
    c.kw = pr.kw ? this.keywords(c.text) : null;
  },
  applyAll(id) {
    const caps = P().clips.filter(c => c.cap && c.type === 'text');
    if (!caps.length) { toast('Belum ada subtitle'); return; }
    Hist.save(); caps.forEach(c => this.apply(c, id));
    Comp.invalidateText(); App.changed({ tl: true, insp: true });
    toast('Gaya "' + CAP_BY[id].n + '" diterapkan ke ' + caps.length + ' subtitle');
  },
  /* pecah subtitle panjang jadi potongan pendek 2–4 kata (gaya short) */
  chunkAll(maxWords = 3) {
    const caps = P().clips.filter(c => c.cap && c.type === 'text');
    if (!caps.length) { toast('Belum ada subtitle'); return; }
    Hist.save(); let made = 0;
    for (const c of caps) {
      const ws = c.text.split(/\s+/).filter(Boolean); if (ws.length <= maxWords) continue;
      const groups = []; for (let i = 0; i < ws.length; i += maxWords) groups.push(ws.slice(i, i + maxWords).join(' '));
      const tot = groups.reduce((s, g) => s + g.length, 0); let t = c.start;
      P().clips = P().clips.filter(x => x !== c);
      groups.forEach(g => { const d = c.dur * g.length / tot; const n = deepClone(c); n.id = uid('c'); n.text = g; n.start = t; n.dur = Math.max(.15, d); n.kw = c.kw ? this.keywords(g) : null; P().clips.push(n); t += d; made++; });
    }
    App.changed({ tl: true, insp: true }); Panels.refresh();
    toast(made ? 'Subtitle dipecah menjadi ' + made + ' potongan pendek' : 'Subtitle sudah pendek');
  },
  preview(cv, pr) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#2a3346'); grd.addColorStop(1, '#151820'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const s = makeTextStyle(Object.assign({}, CAPTION_STYLE, pr.s));
    Fonts.ensure(s.font);
    const txt = s.upper ? 'INI KEREN' : 'Ini keren';
    g.font = `${s.bold ? 700 : 400} ${Math.round(H * .34)}px ${Fonts.css(s.font)}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const w = g.measureText(txt).width;
    if (s.bg.on) { g.fillStyle = rgba(s.bg.color, s.bg.a); g.beginPath(); if (g.roundRect) g.roundRect(W / 2 - w / 2 - 10, H * .26, w + 20, H * .48, 8); g.fill(); }
    if (s.glow.on) { g.shadowColor = s.glow.color; g.shadowBlur = 14; }
    if (s.stroke.on) { g.strokeStyle = s.stroke.color; g.lineWidth = Math.max(3, s.stroke.w * .6); g.strokeText(txt, W / 2, H / 2); }
    if (s.grad && s.grad.on) { const gr = g.createLinearGradient(0, H * .3, 0, H * .7); gr.addColorStop(0, s.grad.c1); gr.addColorStop(1, s.grad.c2); g.fillStyle = gr; }
    else g.fillStyle = s.color;
    g.fillText(txt, W / 2, H / 2);
    if (pr.kw || pr.anim.loop) { const parts = txt.split(' '); const w0 = g.measureText(parts[0] + ' ').width; g.fillStyle = pr.anim.loop ? s.hlColor : (s.kwColor || '#3ddc97'); g.textAlign = 'left'; g.fillText(parts[1], W / 2 - w / 2 + w0, H / 2); }
    g.shadowBlur = 0;
  },
};

/* =========================================================
   CAMREC — kamera + teleprompter & rekam layar
   ========================================================= */
const CamRec = {
  mime(video = true) {
    const list = video ? ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'] : ['audio/webm;codecs=opus', 'audio/webm'];
    return list.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
  },
  async ensureProject() { if (App.view !== 'editor' || !P()) await App.newProject({ silent: true, noPick: true }); },
  async save(chunks, mime, label) {
    const blob = new Blob(chunks, { type: mime || 'video/webm' });
    const ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
    const m = await Media.addBlob(blob, label + ' ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.') + '.' + ext, 'video');
    App.onMediaChanged();
    App.addMediaClip(m.id, P().clips.length ? { atPlayhead: true } : {});
    toast(label + ' ditambahkan ke timeline');
  },
  async camera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Kamera tidak didukung di browser ini', 'err'); return; }
    await this.ensureProject();
    let facing = 'user', stream = null, rec = null, chunks = [], t0 = 0, raf = 0, scrollY = 0, last = 0;
    const o = this.tp || (this.tp = { text: 'Tulis naskah Anda di sini.\nTeleprompter akan bergulir pelan saat merekam, jadi Anda bisa membaca sambil menatap kamera.', speed: 40, size: 30, mirror: true, on: true });
    const vid = h('video', { class: 'cam-v', autoplay: true, muted: true, playsInline: true });
    vid.setAttribute('playsinline', '');
    const tpText = h('div', { class: 'tp-text' });
    const tpBox = h('div', { class: 'tp-box' }, tpText);
    const time = h('div', { class: 'cam-time' }, '00:00');
    const stage = h('div', { class: 'cam-stage' }, vid, tpBox, time);
    const ta = h('textarea', { class: 'inp', rows: 4 }); ta.value = o.text;
    ta.addEventListener('keydown', e => e.stopPropagation());
    const applyTp = () => { tpText.textContent = o.text; tpText.style.fontSize = o.size + 'px'; tpBox.classList.toggle('hidden', !o.on); vid.style.transform = o.mirror && facing === 'user' ? 'scaleX(-1)' : ''; };
    ta.addEventListener('input', () => { o.text = ta.value; applyTp(); });
    const start = async () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { toast('Izin kamera/mikrofon ditolak', 'err'); return false; }
      vid.srcObject = stream; applyTp(); return true;
    };
    if (!(await start())) return;
    const loop = now => {
      raf = requestAnimationFrame(loop);
      const dt = last ? (now - last) / 1000 : 0; last = now;
      if (rec && rec.state === 'recording') { time.textContent = fmtDur((performance.now() - t0) / 1000); scrollY += dt * o.speed; tpText.style.transform = `translateY(${-scrollY}px)`; }
    };
    raf = requestAnimationFrame(loop);
    const body = h('div', { class: 'cam-ui' }, stage,
      h('div', { class: 'btn-row' }, UI.btn('Balik kamera', 'rotate', async () => { facing = facing === 'user' ? 'environment' : 'user'; await start(); }), UI.btn('Gulir ulang', 'undo', () => { scrollY = 0; tpText.style.transform = ''; })),
      UI.row('Teleprompter', h('div', { class: 'grow' }), UI.toggle(o.on, v => { o.on = v; applyTp(); })),
      ta,
      UI.slider({ label: 'Kecepatan gulir', min: 5, max: 120, step: 1, value: o.speed, onInput: v => o.speed = v }),
      UI.slider({ label: 'Ukuran huruf', min: 16, max: 60, step: 1, value: o.size, onInput: v => { o.size = v; applyTp(); } }),
      UI.row('Cermin pratinjau', h('div', { class: 'grow' }), UI.toggle(o.mirror, v => { o.mirror = v; applyTp(); })));
    const res = await modal({ title: 'Kamera + teleprompter', wide: true, body, dismiss: false, buttons: [
      { label: 'Batal', value: 'cancel', cls: 'ghost' },
      { label: 'Mulai rekam', cls: 'accent', onClick: () => {
        if (rec && rec.state === 'recording') { rec.stop(); return true; }
        const mime = this.mime(true);
        rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8e6 } : undefined);
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        rec.start(500); t0 = performance.now(); scrollY = 0; stage.classList.add('rec');
        const b = $$('.modal .m-f .btn').pop(); if (b) b.textContent = 'Selesai & simpan';
        return false;
      } }] });
    cancelAnimationFrame(raf);
    if (rec && rec.state === 'recording') await new Promise(r => { rec.onstop = r; rec.stop(); });
    else if (rec && rec.state !== 'inactive') await new Promise(r => { rec.onstop = r; });
    stream.getTracks().forEach(t => t.stop());
    if (res !== 'cancel' && chunks.length) await this.save(chunks, rec.mimeType, 'Kamera');
  },
  async screen() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { toast('Rekam layar hanya tersedia di Chrome/Edge PC', 'err', 4000); return; }
    await this.ensureProject();
    let useMic = true;
    const ok = await modal({ title: 'Rekam layar', body: h('div', null, h('p', { class: 'hint' }, 'Pilih layar, jendela, atau tab yang ingin direkam. Hentikan dengan tombol "Berhenti berbagi" dari browser atau tombol di bawah.'), UI.row('Sertakan mikrofon', h('div', { class: 'grow' }), UI.toggle(true, v => useMic = v))), buttons: [{ label: 'Batal', value: null, cls: 'ghost' }, { label: 'Pilih layar', value: 'go', cls: 'accent' }] });
    if (ok !== 'go') return;
    let disp, mic = null;
    try { disp = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true }); } catch (e) { return; }
    if (useMic) try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { }
    let tracks = [...disp.getVideoTracks()], ac = null;
    const auds = [...disp.getAudioTracks(), ...(mic ? mic.getAudioTracks() : [])];
    if (auds.length > 1) { ac = new AudioContext(); const dst = ac.createMediaStreamDestination(); if (disp.getAudioTracks().length) ac.createMediaStreamSource(new MediaStream(disp.getAudioTracks())).connect(dst); if (mic) ac.createMediaStreamSource(mic).connect(dst); tracks.push(...dst.stream.getAudioTracks()); }
    else tracks.push(...auds);
    const mime = this.mime(true), chunks = [];
    const rec = new MediaRecorder(new MediaStream(tracks), mime ? { mimeType: mime, videoBitsPerSecond: 10e6 } : undefined);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const t0 = performance.now(); const tm = h('div', { class: 'rec-time' }, '00:00');
    const iv = setInterval(() => tm.textContent = fmtDur((performance.now() - t0) / 1000), 500);
    const done = new Promise(r => rec.onstop = r);
    disp.getVideoTracks()[0].addEventListener('ended', () => { if (rec.state === 'recording') rec.stop(); });
    rec.start(500);
    const pill = h('div', { class: 'rec-pill' }, h('span', { class: 'rec-dot on' }), tm, h('button', { class: 'btn danger sm', type: 'button', onclick: () => { if (rec.state === 'recording') rec.stop(); } }, 'Berhenti'));
    document.body.append(pill);
    await done; clearInterval(iv); pill.remove();
    disp.getTracks().forEach(t => t.stop()); if (mic) mic.getTracks().forEach(t => t.stop()); if (ac) ac.close();
    if (chunks.length) await this.save(chunks, rec.mimeType, 'Rekaman layar');
  },
};

/* =========================================================
   GIF — encoder GIF89a (palet 6×7×6 + dither Bayer) & ekspor
   ========================================================= */
const Gif = {
  palette() {
    if (this._pal) return this._pal;
    const p = new Uint8Array(256 * 3); let i = 0;
    for (let r = 0; r < 6; r++) for (let g = 0; g < 7; g++) for (let b = 0; b < 6; b++) { p[i++] = Math.round(r * 255 / 5); p[i++] = Math.round(g * 255 / 6); p[i++] = Math.round(b * 255 / 5); }
    return (this._pal = p);
  },
  index(rgba, w, hh) {
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], out = new Uint8Array(w * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, d = (B[(y & 3) * 4 + (x & 3)] / 16 - .5);
      const r = clamp(Math.round(rgba[i] / 255 * 5 + d), 0, 5), g = clamp(Math.round(rgba[i + 1] / 255 * 6 + d), 0, 6), b = clamp(Math.round(rgba[i + 2] / 255 * 5 + d), 0, 5);
      out[y * w + x] = r * 42 + g * 6 + b;
    }
    return out;
  },
  lzw(px) {
    const minCode = 8, clear = 256, eoi = 257, out = []; let cur = 0, nbits = 0;
    let size = minCode + 1, next = 258, dict = new Map();
    const emit = c => { cur |= c << nbits; nbits += size; while (nbits >= 8) { out.push(cur & 255); cur >>>= 8; nbits -= 8; } };
    emit(clear);
    let w = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = px[i], key = w * 256 + k, f = dict.get(key);
      if (f !== undefined) { w = f; continue; }
      emit(w);
      if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; }
      else { emit(clear); dict = new Map(); size = minCode + 1; next = 258; }
      w = k;
    }
    emit(w); emit(eoi);
    if (nbits > 0) out.push(cur & 255);
    return out;
  },
  encode(frames, w, hh, delayCs) {
    const bytes = [];
    const str = s => { for (const ch of s) bytes.push(ch.charCodeAt(0)); };
    const u16 = v => bytes.push(v & 255, (v >> 8) & 255);
    str('GIF89a'); u16(w); u16(hh); bytes.push(0xF7, 0, 0);
    const pal = this.palette(); for (let i = 0; i < 768; i++) bytes.push(pal[i]);
    bytes.push(0x21, 0xFF, 11); str('NETSCAPE2.0'); bytes.push(3, 1, 0, 0, 0);
    for (const f of frames) {
      bytes.push(0x21, 0xF9, 4, 0, delayCs & 255, delayCs >> 8, 0, 0);
      bytes.push(0x2C); u16(0); u16(0); u16(w); u16(hh); bytes.push(0);
      bytes.push(8);
      const data = this.lzw(f);
      for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); bytes.push(n); for (let j = 0; j < n; j++) bytes.push(data[i + j]); }
      bytes.push(0);
    }
    bytes.push(0x3B);
    return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
  },
  async export() {
    const p = P(); if (!p || !projDuration()) { toast('Timeline masih kosong'); return; }
    const o = this.opt || (this.opt = { width: 480, fps: 12, from: 0, to: Math.min(projDuration(), 10) });
    o.to = Math.min(o.to || 10, projDuration());
    const body = h('div', null,
      h('p', { class: 'hint' }, 'Ubah bagian video menjadi GIF animasi (untuk chat, presentasi, atau meme). Disarankan maksimal 15 detik.'),
      UI.row('Lebar', UI.seg([{ value: 320, label: '320' }, { value: 480, label: '480' }, { value: 640, label: '640' }], o.width, v => o.width = v)),
      UI.row('FPS', UI.seg([{ value: 8, label: '8' }, { value: 12, label: '12' }, { value: 15, label: '15' }], o.fps, v => o.fps = v)),
      UI.slider({ label: 'Mulai (dtk)', min: 0, max: Math.max(.1, projDuration()), step: .1, value: o.from, onInput: v => o.from = v }),
      UI.slider({ label: 'Selesai (dtk)', min: .1, max: projDuration(), step: .1, value: o.to, onInput: v => o.to = v }));
    if (await modal({ title: 'Ekspor GIF', body, buttons: [{ label: 'Batal', value: null, cls: 'ghost' }, { label: 'Buat GIF', value: 'go', cls: 'accent' }] }) !== 'go') return;
    const a = Math.min(o.from, o.to - .1), b = Math.max(o.to, a + .1);
    const W = Math.round(o.width / 2) * 2, H = Math.round(W * p.height / p.width / 2) * 2;
    const n = Math.min(600, Math.max(1, Math.round((b - a) * o.fps)));
    const prog = Pro.progress('Membuat GIF', 'Merender frame…');
    const prev = S.time;
    Engine.pause(); App.select([]);
    Engine.exporting = true; Renderer.resize(W, H); Comp.invalidateText();
    await Dyn.ensure();
    const cv = h('canvas', { width: W, height: H }), g = cv.getContext('2d', { willReadFrequently: true });
    const frames = [];
    try {
      for (let i = 0; i < n && !prog.cancelled; i++) {
        await Engine.renderAt(a + i / o.fps);
        g.drawImage(Renderer.canvas, 0, 0, W, H);
        frames.push(this.index(g.getImageData(0, 0, W, H).data, W, H));
        prog.set(i / n * .85);
      }
    } finally { Engine.exporting = false; Comp.invalidateText(); Preview.layout(); Engine.seek(prev); }
    if (prog.cancelled) { prog.close(); return; }
    prog.text('Mengompres…'); await sleep(20);
    const blob = this.encode(frames, W, H, Math.round(100 / o.fps));
    prog.close();
    await saveBlob(blob, p.name + '.gif', { picker: true });
    toast('GIF ' + fmtBytes(blob.size) + ' siap', null, 2500);
  },
};

/* =========================================================
   PALETTE — palet perintah (Ctrl+K)
   ========================================================= */
const Palette = {
  items() {
    const ed = App.view === 'editor' && !!P();
    const c = ed ? Act.one() : null;
    const vis = c && (c.type === 'video' || c.type === 'image');
    const L = [];
    const add = (n, ic, fn, kw = '', ok = true) => { if (ok) L.push({ n, ic, fn, kw: (n + ' ' + kw).toLowerCase() }); };
    add('Proyek baru', 'plus', () => App.newProject(), 'new buat');
    add('Kamera + teleprompter', 'record', () => CamRec.camera(), 'rekam webcam naskah prompter');
    add('Rekam layar', 'media', () => CamRec.screen(), 'screen capture');
    add('Templat motion', 'grid', () => Templates.open(), 'template viral velocity jedag');
    TEMPLATES.forEach(t => add('Templat: ' + t.n, 'grid', () => Templates.use(t), 'template ' + (t.cat || '')));
    if (ed) {
      add('Impor media', 'upload', () => App.importDialog(), 'tambah file video foto');
      add('Ekspor video', 'upload', () => Exporter.open(), 'render simpan mp4');
      add('Ekspor GIF', 'image', () => Gif.export(), 'animasi meme');
      add('Hapus jeda otomatis', 'scissors', () => Smart.removeSilence(), 'silence diam hening cut');
      add('Edit lewat transkrip', 'cc', () => Smart.transcript(), 'teks dokumen kalimat');
      add('Short otomatis dari video panjang', 'ai', () => Smart.autoShort(), 'highlight reels tiktok shorts');
      add('Deteksi adegan & potong', 'split', () => Smart.detectScenes(), 'scene');
      add('Subtitle otomatis', 'cc', () => App.openPanel('captions'), 'caption teks ai whisper');
      add('Progress bar', 'minus', () => Dyn.add('progress'), 'bilah kemajuan');
      add('Visualizer audio', 'beat', () => Dyn.add('bars'), 'spektrum musik');
      add('Tambah teks', 'text', () => App.addTextClip(), 'judul');
      add('Rekam suara (voice-over)', 'mic', () => Recorder.open(), 'mikrofon');
      add('Potong di playhead', 'split', () => Act.split(), 'split');
      add('Tambah penanda', 'marker', () => Act.addMarker(), 'marker');
      add('Urungkan', 'undo', () => Hist.doUndo(), 'undo');
      add('Ulangi', 'redo', () => Hist.doRedo(), 'redo');
      CAP_PRESETS.forEach(pr => add('Gaya subtitle: ' + pr.n, 'cc', () => CapStyles.applyAll(pr.id), 'caption viral'));
      if (c) {
        add('Lacak gerak klip ini', 'fit', () => Tracker.run(c), 'tracking ikuti objek');
        add('Duplikat klip', 'duplicate', () => Act.duplicate());
        add('Hapus klip', 'trash', () => Act.del());
      }
      if (vis) {
        MOTION_PRESETS.forEach(m => add('Gerak: ' + m.n, 'anim', () => Motion.apply(c, m.id), 'preset motion ' + m.cat));
        Smart.ZOOMS.forEach(z => add('Zoom: ' + z.n, 'zoomIn', () => Smart.autoZoom(c, z.id), 'ken burns'));
        LOOKS.forEach(l => add('Look sinematik: ' + l.n, 'filter', () => { Hist.save(); Grade.ensure(c).look = l.id; Grade.changed(); App.changed({ insp: true }); }, 'lut grading warna'));
        add('Kurva warna', 'adjust', () => App.openSection('curves', c), 'curves rgb');
        add('HSL warna', 'adjust', () => App.openSection('hsl', c), 'hue saturasi');
        add('Hapus latar AI', 'ai', () => App.openSection('ai', c), 'background remove');
        add('Stabilkan video', 'anim', () => Pro.stabilize(c, .6), 'stabilizer', c.type === 'video');
        add('Video mundur', 'reverse', () => Pro.reverse(c), 'reverse', c.type === 'video');
      }
      EFFECTS.forEach(e => add('Efek: ' + e.n, 'effects', () => { const cc = Act.one(); if (cc && (cc.type === 'video' || cc.type === 'image')) Act.addClipFx(cc, e.id); else App.addEffectClip(e.id); }, 'effect'));
      FILTERS.forEach(f => add('Filter: ' + f.n, 'filter', () => { const cc = Act.one(); if (cc && (cc.type === 'video' || cc.type === 'image')) Act.setClipFilter(cc, f.id); else App.addFilterClip(f.id); }, 'filter'));
      TRANSITIONS.forEach(t => add('Transisi: ' + t.n, 'transition', () => { const cc = Act.one() || Comp.activeOn(mainTrack().id, S.time); if (cc) Act.applyTransitionNear(cc, t.id, S.time); else toast('Arahkan playhead ke klip'); }, 'transition'));
    }
    add('Pintasan keyboard', 'keyboard', () => App.showHelp(), 'help bantuan');
    add('Pengaturan', 'settings', () => App.settingsDlg(), 'settings');
    return L;
  },
  open() {
    if ($('.pal-box')) return;
    const all = this.items();
    const inp = h('input', { class: 'pal-in', placeholder: 'Cari perintah, efek, filter, transisi, alat AI…', spellcheck: false });
    const list = h('div', { class: 'pal-list' });
    let sel = 0, shown = [];
    const run = it => { box.close(null); setTimeout(() => { try { it.fn(); } catch (e) { console.error(e); toast('Gagal: ' + e.message, 'err'); } }, 30); };
    const render = () => {
      const q = inp.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      shown = all.filter(it => q.every(w => it.kw.includes(w))).slice(0, 60);
      sel = clamp(sel, 0, Math.max(0, shown.length - 1));
      list.innerHTML = '';
      shown.forEach((it, i) => { const r = h('div', { class: 'pal-it' + (i === sel ? ' on' : '') }, icon(it.ic || 'dot'), h('span', null, it.n)); r.onclick = () => run(it); r.onpointerenter = () => { sel = i; $$('.pal-it', list).forEach((x, j) => x.classList.toggle('on', j === i)); }; list.append(r); });
      if (!shown.length) list.append(h('div', { class: 'hint', style: { padding: '14px' } }, 'Tidak ada yang cocok.'));
    };
    inp.addEventListener('input', () => { sel = 0; render(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); render(); list.children[sel] && list.children[sel].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); list.children[sel] && list.children[sel].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); if (shown[sel]) run(shown[sel]); }
    });
    let box;
    modal({ title: 'Palet perintah', body: h('div', { class: 'pal-box' }, inp, list), buttons: false, onOpen: b => { box = b; setTimeout(() => inp.focus(), 40); } });
    render();
  },
};

/* =========================================================
   HUB — pusat alat di beranda
   ========================================================= */
const HUB_TOOLS = [
  { id: 'captions', n: 'Subtitle otomatis', d: 'Suara jadi teks, 10+ bahasa', ic: 'cc', tag: 'AI', grad: ['#7b5cff', '#4b9dff'] },
  { id: 'silence', n: 'Hapus jeda', d: 'Buang diam & "ehm" sekali klik', ic: 'scissors', tag: 'AI', grad: ['#ff6b6b', '#ff9a3c'] },
  { id: 'short', n: 'Short otomatis', d: 'Video panjang → klip viral 9:16', ic: 'ai', tag: 'AI', grad: ['#ff4bc8', '#a35bff'] },
  { id: 'cutout', n: 'Hapus latar', d: 'Tanpa layar hijau', ic: 'bg', tag: 'AI', grad: ['#3ddc97', '#1fa2a6'] },
  { id: 'camera', n: 'Kamera + teleprompter', d: 'Rekam sambil baca naskah', ic: 'record', tag: 'BARU', grad: ['#ffb020', '#ff7a1f'] },
  { id: 'screen', n: 'Rekam layar', d: 'Tutorial & presentasi (PC)', ic: 'media', tag: 'BARU', grad: ['#4b7bff', '#3fd8d8'] },
  { id: 'denoise', n: 'Peredam bising', d: 'Suara jernih seperti studio', ic: 'wave', tag: 'PRO', grad: ['#22c1c3', '#3d7bff'] },
  { id: 'gif', n: 'Video ke GIF', d: 'Meme & animasi ringan', ic: 'image', tag: 'BARU', grad: ['#ffd36b', '#ff5d8f'] },
];
const Hub = {
  render() {
    const root = $('#hub'); if (!root) return;
    root.innerHTML = '';
    for (const t of HUB_TOOLS) {
      const card = h('button', { class: 'hub-card', type: 'button' },
        h('span', { class: 'hub-ic', style: { background: `linear-gradient(135deg,${t.grad[0]},${t.grad[1]})` } }, icon(t.ic)),
        h('span', { class: 'hub-tx' }, h('b', null, t.n), h('small', null, t.d)),
        h('span', { class: 'hub-tag t-' + t.tag.toLowerCase() }, t.tag));
      card.onclick = () => this.run(t.id);
      root.append(card);
    }
  },
  async withMedia(kind = 'video') {
    const fs = await pickFiles(kind === 'video' ? 'video/*' : 'video/*,audio/*,image/*', true);
    if (!fs.length) return false;
    await App.newProject({ silent: true, noPick: true });
    const ms = await Media.importFiles(fs);
    for (const m of ms) App.addMediaClip(m.id, {});
    await sleep(150);
    return ms.length > 0;
  },
  async run(id) {
    if (id === 'camera') return CamRec.camera();
    if (id === 'screen') return CamRec.screen();
    if (!(await this.withMedia('video'))) return;
    const first = clipsOn(mainTrack().id)[0];
    if (id === 'captions') App.openPanel('captions');
    else if (id === 'silence') Smart.removeSilence();
    else if (id === 'short') Smart.autoShort();
    else if (id === 'cutout' && first) { App.select([first.id]); Pro.setCutout(first, true); App.openSection('ai', first); }
    else if (id === 'denoise' && first) { App.select([first.id]); Pro.processAudio(first, 'denoise'); }
    else if (id === 'gif') Gif.export();
  },
};

/* =========================================================
   Inspektor: bagian baru (kurva, HSL, LUT/look, lacak, zoom, dinamis)
   ========================================================= */
Object.assign(Insp, {
  curveCh: 'm', hslBand: 'red',
  s_looks(c, flat) {
    const g = c.grade || {};
    const grid = h('div', { class: 'tiles' });
    const mk = (id, n) => {
      const cv = h('canvas', { width: 120, height: 75 });
      const tile = h('div', { class: 'tile' + ((g.look || null) === id ? ' on' : '') }, h('div', { class: 'th' }, cv), h('div', { class: 'nm' }, n));
      Grade.preview(cv, id);
      tile.onclick = () => { Hist.save(); Grade.ensure(c).look = id; Grade.changed(); App.changed({ insp: true }); };
      grid.append(tile);
    };
    mk(null, 'Tanpa'); LOOKS.forEach(l => mk(l.id, l.n));
    const out = [grid];
    if (Grade.active(c.grade)) out.push(this.pSlider(Grade.ensure(c), 'int', { label: 'Intensitas grading', min: 0, max: 100, scale: 100, def: 1 }));
    const lut = g.lut;
    out.push(h('div', { class: 'btn-row' },
      UI.btn(lut ? 'Ganti LUT (.cube)' : 'Impor LUT (.cube)', 'upload', async () => {
        const f = await pickFiles('.cube', false); if (!f[0]) return;
        try { const L = Grade.parseCube(await f[0].text(), f[0].name.replace(/\.cube$/i, '')); Hist.save(); Grade.ensure(c).lut = L; Grade.changed(); App.changed({ insp: true }); toast('LUT "' + L.name + '" diterapkan'); }
        catch (e) { toast(e.message, 'err'); }
      }),
      lut ? UI.btn('Hapus LUT', 'close', () => { Hist.save(); c.grade.lut = null; Grade.changed(); App.changed({ insp: true }); }) : null,
      Grade.active(c.grade) ? UI.btn('Reset grading', 'undo', () => { Hist.save(); c.grade = null; Grade.changed(); App.changed({ insp: true }); }) : null));
    if (lut) out.push(h('p', { class: 'hint' }, 'LUT aktif: ' + lut.name));
    return this.wrap('Look sinematik & LUT', out, flat);
  },
  s_curves(c, flat) {
    const g = Grade.ensure(c), ch = this.curveCh;
    const COLS = { m: '#ffffff', r: '#ff5d62', g: '#3ddc97', b: '#5aa8ff' };
    const S2 = 236, cv = h('canvas', { class: 'curve-cv', width: S2 * 2, height: S2 * 2, style: { width: '100%', maxWidth: S2 + 'px', aspectRatio: '1' } });
    const ctx = cv.getContext('2d');
    const pts = () => (g.curves[ch] = g.curves[ch] && g.curves[ch].length >= 2 ? g.curves[ch] : [[0, 0], [1, 1]]);
    const draw = () => {
      const W = cv.width; ctx.clearRect(0, 0, W, W);
      ctx.fillStyle = '#121217'; ctx.fillRect(0, 0, W, W);
      ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * W / 4, 0); ctx.lineTo(i * W / 4, W); ctx.moveTo(0, i * W / 4); ctx.lineTo(W, i * W / 4); ctx.stroke(); }
      ctx.strokeStyle = '#3a3a46'; ctx.beginPath(); ctx.moveTo(0, W); ctx.lineTo(W, 0); ctx.stroke();
      for (const k of ['m', 'r', 'g', 'b']) {
        if (k === ch || isIdentityCurve(g.curves[k])) continue;
        const T = curveTable(g.curves[k]); ctx.strokeStyle = rgba(COLS[k], .35); ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i < 256; i++) { const x = i / 255 * W, y = W - T[i] * W; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      }
      const T = curveTable(pts()); ctx.strokeStyle = COLS[ch]; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 256; i++) { const x = i / 255 * W, y = W - T[i] * W; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      for (const [x, y] of pts()) { ctx.beginPath(); ctx.arc(x * W, W - y * W, 9, 0, Math.PI * 2); ctx.fillStyle = '#0d0d10'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = COLS[ch]; ctx.stroke(); }
    };
    let drag = -1, saved = false;
    const pos = e => { const r = cv.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp(1 - (e.clientY - r.top) / r.height, 0, 1)]; };
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const [x, y] = pos(e), P2 = pts();
      let i = P2.findIndex(q => Math.hypot(q[0] - x, q[1] - y) < .06);
      if (i < 0) { Hist.save(); saved = true; P2.push([x, y]); P2.sort((a, b) => a[0] - b[0]); i = P2.findIndex(q => q[0] === x && q[1] === y); }
      drag = i;
      if (!saved) { Hist.save(); saved = true; }
      draw();
    });
    cv.addEventListener('pointermove', e => {
      if (drag < 0) return;
      const [x, y] = pos(e), P2 = pts();
      const lo = drag > 0 ? P2[drag - 1][0] + .01 : 0, hi = drag < P2.length - 1 ? P2[drag + 1][0] - .01 : 1;
      P2[drag] = [drag === 0 ? Math.min(x, hi) : drag === P2.length - 1 ? Math.max(x, lo) : clamp(x, lo, hi), y];
      draw(); Grade.changed();
    });
    const up = () => { if (drag >= 0) { drag = -1; saved = false; App.changed({}); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', e => { const [x, y] = pos(e), P2 = pts(); const i = P2.findIndex(q => Math.hypot(q[0] - x, q[1] - y) < .06); if (i > 0 && i < P2.length - 1) { Hist.save(); P2.splice(i, 1); draw(); Grade.changed(); App.changed({}); } });
    draw();
    const tabs = UI.seg([{ value: 'm', label: 'RGB' }, { value: 'r', label: 'Merah' }, { value: 'g', label: 'Hijau' }, { value: 'b', label: 'Biru' }], ch, v => { this.curveCh = v; App.changed({ insp: true }); if (App.sheetPanel) App.reopenSheet(); });
    const presets = h('div', { class: 'btn-row' },
      UI.btn('Kontras S', null, () => { Hist.save(); g.curves.m = [[0, 0], [.25, .18], [.75, .84], [1, 1]]; Grade.changed(); App.changed({ insp: true }); }),
      UI.btn('Pudar film', null, () => { Hist.save(); g.curves.m = [[0, .08], [.5, .52], [1, .95]]; Grade.changed(); App.changed({ insp: true }); }),
      UI.btn('Reset kanal', 'undo', () => { Hist.save(); g.curves[ch] = [[0, 0], [1, 1]]; Grade.changed(); App.changed({ insp: true }); }));
    return this.wrap('Kurva warna', [tabs, h('div', { style: { display: 'flex', justifyContent: 'center', margin: '10px 0' } }, cv), presets, h('p', { class: 'hint' }, 'Klik untuk menambah titik, seret untuk mengubah, klik dua kali untuk menghapus titik.')], flat);
  },
  s_hsl(c, flat) {
    const g = Grade.ensure(c), b = this.hslBand;
    g.hsl = g.hsl || {}; g.hsl[b] = g.hsl[b] || { h: 0, s: 0, l: 0 };
    const dots = h('div', { class: 'hsl-dots' });
    HSL_BANDS.forEach(B => { const v = g.hsl[B.id]; const d = h('button', { class: 'hsl-dot' + (B.id === b ? ' on' : '') + (v && (v.h || v.s || v.l) ? ' set' : ''), type: 'button', title: B.n, style: { background: B.col } }); d.onclick = () => { this.hslBand = B.id; App.changed({ insp: true }); if (App.sheetPanel) App.reopenSheet(); }; dots.append(d); });
    const name = HSL_BANDS.find(x => x.id === b).n;
    return this.wrap('HSL (per warna)', [dots, h('p', { class: 'hint' }, 'Warna: ' + name),
      this.pSlider(g.hsl[b], 'h', { label: 'Rona', min: -60, max: 60, def: 0 }),
      this.pSlider(g.hsl[b], 's', { label: 'Saturasi', min: -100, max: 100, def: 0 }),
      this.pSlider(g.hsl[b], 'l', { label: 'Kecerahan', min: -100, max: 100, def: 0 }),
      UI.btn('Reset semua HSL', 'undo', () => { Hist.save(); g.hsl = {}; Grade.changed(); App.changed({ insp: true }); })], flat);
  },
  s_track(c, flat) {
    const tgt = Tracker.targetFor(c);
    let size = 12;
    const out = [h('p', { class: 'hint' }, 'Letakkan klip ini tepat di atas objek (wajah, produk, mobil…) pada posisi playhead, lalu tekan Lacak. Klip akan mengikuti gerakan objek sampai akhir.'),
      h('p', { class: 'hint' }, tgt ? 'Video sumber: ' + clipName(tgt) : 'Belum ada video di bawah klip ini pada posisi playhead.'),
      UI.slider({ label: 'Ukuran area lacak', min: 6, max: 30, step: 1, value: size, onInput: v => size = v }),
      h('div', { class: 'btn-row' }, UI.btn('Lacak gerak', 'fit', () => Tracker.run(c, { size }), 'accent'), c.tracked ? UI.btn('Hapus pelacakan', 'close', () => Tracker.clear(c)) : null)];
    return this.wrap('Pelacakan gerak', out, flat, { collapsed: !flat && !c.tracked });
  },
  s_zoom(c, flat) {
    let amt = .18;
    const grid = h('div', { class: 'btn-row wrap' });
    Smart.ZOOMS.forEach(z => grid.append(UI.btn(z.n, z.id === 'off' ? 'close' : 'zoomIn', () => Smart.autoZoom(c, z.id, amt))));
    return this.wrap('Zoom otomatis', [UI.slider({ label: 'Kekuatan', min: 5, max: 50, step: 1, value: amt * 100, onInput: v => amt = v / 100 }), grid, h('p', { class: 'hint' }, '"Denyut ketukan" mengikuti penanda di timeline (buat dengan Deteksi ketukan di klip musik).')], flat, { collapsed: !flat });
  },
  s_dyn(c, flat) {
    const sk = c.sk;
    const out = [UI.row('Jenis', UI.select(DYN_KINDS.map(k => ({ value: k.id, label: k.n })), sk.v, v => { Hist.save(); sk.v = v; sk.aw = DYN_BY[v].aw; sk.ah = DYN_BY[v].ah; Dyn.ensure(); App.changed({ tl: true, insp: true }); })),
      this.colorRow('Warna utama', sk, 'color', { tl: true }), this.colorRow('Warna kedua', sk, 'color2', { tl: true }),
      this.pSlider(sk, 'aw', { label: 'Lebar', min: 20, max: 1000, scale: 100, def: DYN_BY[sk.v].aw }),
      this.pSlider(sk, 'ah', { label: 'Tinggi', min: 10, max: 400, scale: 100, def: DYN_BY[sk.v].ah })];
    if (!/progress|timer/.test(sk.v)) out.push(this.pSlider(sk, 'gain', { label: 'Sensitivitas', min: 30, max: 300, scale: 100, def: 1 }), h('p', { class: 'hint' }, Dyn.data ? 'Bergerak mengikuti semua audio di timeline.' : 'Menganalisis audio…'));
    else out.push(h('p', { class: 'hint' }, 'Mengikuti durasi seluruh video. Tip: rentangkan klip dari awal sampai akhir.'));
    return this.wrap('Lapisan dinamis', out, flat, { noCollapse: true });
  },
  s_capstyle(c, flat) {
    const grid = h('div', { class: 'tiles' });
    CAP_PRESETS.forEach(pr => {
      const cv = h('canvas', { width: 220, height: 90 });
      const tile = h('div', { class: 'tile' }, h('div', { class: 'th txtstyle' }, cv), h('div', { class: 'nm' }, pr.n));
      CapStyles.preview(cv, pr); setTimeout(() => CapStyles.preview(cv, pr), 700);
      tile.onclick = () => { Hist.save(); CapStyles.apply(c, pr.id); Comp.invalidateText(); App.changed({ tl: true, insp: true }); };
      grid.append(tile);
    });
    const kwRow = h('div', { class: 'btn-row' },
      UI.btn('Sorot kata kunci otomatis', 'ai', () => { Hist.save(); c.kw = CapStyles.keywords(c.text); if (!c.style.kwColor) c.style.kwColor = '#3ddc97'; Comp.invalidateText(); App.changed({ tl: true, insp: true }); }),
      c.kw && c.kw.length ? UI.btn('Hapus sorotan', 'close', () => { Hist.save(); c.kw = null; Comp.invalidateText(); App.changed({ tl: true, insp: true }); }) : null);
    const out = [grid, kwRow];
    if (c.kw && c.kw.length) out.push(h('p', { class: 'hint' }, 'Kata disorot: ' + c.kw.join(', ')), this.colorRow('Warna sorotan', c.style, 'kwColor', { tl: true }));
    out.push(this.toggleRow('HURUF BESAR', c.style, 'upper'));
    return this.wrap('Gaya viral', out, flat);
  },
});
const _sStickerOrig = Insp.s_sticker;
Insp.s_sticker = function (c, flat) { return c.sk && c.sk.type === 'dyn' ? this.s_dyn(c, flat) : _sStickerOrig.call(this, c, flat); };

/* =========================================================
   Panel "Alat AI" (kiri / sheet HP)
   ========================================================= */
Object.assign(Panels, {
  p_smart(root, opts) {
    const c = Act.one();
    const card = (ic, n, d, fn, tag) => { const b = h('button', { class: 'sm-card', type: 'button' }, h('span', { class: 'sm-ic' }, icon(ic)), h('span', { class: 'sm-tx' }, h('b', null, n), h('small', null, d)), tag ? h('span', { class: 'hub-tag t-' + tag.toLowerCase() }, tag) : null); b.onclick = () => { if (opts.mobile) App.closeSheet(); fn(); }; return b; };
    this.title(root, 'Edit pintar');
    root.append(h('div', { class: 'sm-grid' },
      card('scissors', 'Hapus jeda', 'Potong bagian hening otomatis', () => Smart.removeSilence(), 'AI'),
      card('cc', 'Edit lewat transkrip', 'Hapus kalimat = potong video', () => Smart.transcript(), 'AI'),
      card('ai', 'Short otomatis', 'Ambil bagian terbaik → 9:16', () => Smart.autoShort(), 'AI'),
      card('split', 'Deteksi adegan', 'Potong per pergantian adegan', () => Smart.detectScenes(), 'AI'),
      card('fit', 'Lacak gerak', 'Teks/stiker mengikuti objek', () => { const x = Act.one(); if (!x) { toast('Pilih teks/stiker/hamparan dulu'); return; } Tracker.run(x); }, 'PRO'),
      card('zoomIn', 'Zoom otomatis', 'Ken Burns, punch-in, denyut', () => { const x = Act.one(); if (!x) { toast('Pilih klip video/foto dulu'); return; } App.openSection('zoom', x); }, 'PRO')));
    this.title(root, 'Rekam');
    root.append(h('div', { class: 'sm-grid' },
      card('record', 'Kamera + teleprompter', 'Rekam sambil membaca naskah', () => CamRec.camera(), 'BARU'),
      card('media', 'Rekam layar', 'Untuk tutorial (PC)', () => CamRec.screen(), 'BARU'),
      card('mic', 'Rekam suara', 'Voice-over langsung', () => Recorder.open())));
    this.title(root, 'Lapisan dinamis');
    const dg = h('div', { class: 'tiles sm' });
    DYN_KINDS.forEach(k => { const cv = h('canvas', { width: 120, height: 60 }); const g = cv.getContext('2d'); g.fillStyle = '#1c1c23'; g.fillRect(0, 0, 120, 60); g.save(); const ww = 100, hh = Math.min(48, 100 * k.ah / k.aw); g.translate((120 - ww) / 2, (60 - hh) / 2); Dyn.draw(g, { v: k.id, color: '#ffc93c', color2: '#ffffff', gain: 1 }, ww, hh, projDuration() * .45); g.restore(); const t = h('div', { class: 'tile' }, h('div', { class: 'th' }, cv), h('div', { class: 'nm' }, k.n)); t.onclick = () => { if (opts.mobile) App.closeSheet(); Dyn.add(k.id); }; dg.append(t); });
    root.append(dg);
    this.title(root, 'Gaya subtitle viral');
    const cg = h('div', { class: 'tiles' });
    CAP_PRESETS.forEach(pr => { const cv = h('canvas', { width: 220, height: 90 }); const t = h('div', { class: 'tile' }, h('div', { class: 'th txtstyle' }, cv), h('div', { class: 'nm' }, pr.n)); CapStyles.preview(cv, pr); setTimeout(() => CapStyles.preview(cv, pr), 700); t.onclick = () => CapStyles.applyAll(pr.id); cg.append(t); });
    root.append(cg, h('div', { class: 'btn-row' }, UI.btn('Pecah jadi 3 kata', 'split', () => CapStyles.chunkAll(3)), UI.btn('Buat subtitle', 'cc', () => App.openPanel('captions'))));
    this.title(root, 'Ekspor & lainnya');
    root.append(h('div', { class: 'btn-row' }, UI.btn('Ekspor GIF', 'image', () => Gif.export()), UI.btn('Palet perintah (Ctrl+K)', 'search', () => Palette.open())));
    void c;
  },
});
