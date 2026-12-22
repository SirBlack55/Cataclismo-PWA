// Descodifica un GIF animado y lo pasa a una sola imagen con todos los fotogramas, píxel a píxel (sin ampliar ni suavizar).
const respira = () => new Promise(r => setTimeout(r));
export async function gifAHoja(buf, maxF = 120, lado = 4096) {
  const b = new Uint8Array(buf); let p = 6;
  const u16 = () => { const v = b[p] | b[p + 1] << 8; p += 2; return v; };
  const W = u16(), H = u16(), fl = b[p]; p += 3;
  const pal = n => { const t = new Uint32Array(n); for (let i = 0; i < n; i++, p += 3) t[i] = 0xff000000 | b[p + 2] << 16 | b[p + 1] << 8 | b[p]; return t; };
  const glob = fl & 128 ? pal(2 << (fl & 7)) : null;
  const marcos = []; let gce = { d: 0, tr: -1, ms: 40 };
  let lienzo = new Uint32Array(W * H), t0 = performance.now();
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  while (p < b.length) {
    const c = b[p++];
    if (c === 0x3b) break;
    if (c === 0x21) {
      const e = b[p++];
      if (e === 0xf9) { const f = b[p + 1]; gce = { d: f >> 2 & 7, ms: Math.max(20, (b[p + 2] | b[p + 3] << 8) * 10), tr: f & 1 ? b[p + 4] : -1 }; }
      while (b[p]) p += b[p] + 1; p++;
    } else if (c === 0x2c) {
      const ix = u16(), iy = u16(), iw = u16(), ih = u16(), f = b[p++], loc = f & 128 ? pal(2 << (f & 7)) : glob, inter = f & 64;
      const min = b[p++]; const dat = []; while (b[p]) { dat.push(b.subarray(p + 1, p + 1 + b[p])); p += b[p] + 1; } p++;
      const px = lzw(min, dat, iw * ih), ant = gce.d === 3 ? lienzo.slice() : null;
      const fila = y => inter ? filaInter(y, ih) : y;
      for (let y = 0; y < ih; y++) { const yy = iy + fila(y); for (let x = 0; x < iw; x++) { const v = px[y * iw + x]; if (v !== gce.tr) { lienzo[yy * W + ix + x] = loc[v]; } } }
      const copia = lienzo.slice(), m = { px: copia, ms: gce.ms }; marcos.push(m); let a0 = H, a1 = -1, b0 = W, b1 = -1;
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (copia[i] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (y < a0) a0 = y; if (y > a1) a1 = y; if (x < b0) b0 = x; if (x > b1) b1 = x; } m.h = a1 - a0 + 1; m.w = b1 - b0 + 1;
      if (gce.d === 2) { for (let y = 0; y < ih; y++) lienzo.fill(0, (iy + y) * W + ix, (iy + y) * W + ix + iw); } else if (ant) lienzo = ant;
      if (performance.now() - t0 > 9) { await respira(); t0 = performance.now(); }
    } else break;
  }
  if (!marcos.length || x1 < x0) throw new Error('GIF vacío');
  const w = x1 - x0 + 1, h = y1 - y0 + 1, paso = Math.ceil(marcos.length / maxF), sel = marcos.filter((_, i) => i % paso === 0);
  const med = k => { const l = marcos.map(m => m[k]).filter(v => v > 0).sort((a, b) => a - b); return l[l.length >> 1]; }; // talla habitual: sin contar saltos ni destellos
  return { ...await hoja(sel.map(m => ({ ms: m.ms * paso, px: m.px })), W, H, x0, y0, w, h, lado), hm: med('h'), wm: med('w') };
}
const filaInter = (y, h) => { const a = Math.ceil(h / 8), b = a + Math.ceil((h - 4) / 8), c = b + Math.ceil((h - 2) / 4); return y < a ? y * 8 : y < b ? (y - a) * 8 + 4 : y < c ? (y - b) * 4 + 2 : (y - c) * 2 + 1; };
function lzw(min, dat, n) {
  const out = new Uint8Array(n), pre = new Int16Array(4096), suf = new Uint8Array(4096), pila = new Uint8Array(4097);
  const cl = 1 << min, eoi = cl + 1; let tam = min + 1, sig = cl + 2, mas = (1 << tam) - 1, ant = -1, pri = 0, o = 0, bits = 0, nb = 0;
  for (let i = 0; i < cl; i++) suf[i] = i;
  for (const tr of dat) for (let i = 0; i < tr.length; i++) {
    bits |= tr[i] << nb; nb += 8;
    while (nb >= tam) {
      let c = bits & mas; bits >>>= tam; nb -= tam;
      if (c === cl) { tam = min + 1; mas = (1 << tam) - 1; sig = cl + 2; ant = -1; continue; }
      if (c === eoi) return out;
      if (ant < 0) { out[o++] = suf[c]; ant = pri = c; continue; }
      const ent = c; let s = 0;
      if (c >= sig) { pila[s++] = pri; c = ant; }
      while (c >= cl) { pila[s++] = suf[c]; c = pre[c]; }
      pri = suf[c]; pila[s++] = pri;
      if (sig < 4096) { pre[sig] = ant; suf[sig++] = pri; if ((sig & mas) === 0 && sig < 4096) { tam++; mas = (1 << tam) - 1; } }
      ant = ent; while (s && o < n) out[o++] = pila[--s];
    }
  }
  return out;
}
async function hoja(ms, W, H, x0, y0, w, h, lado) {
  const cw = w + 2, ch = h + 2; let col = Math.min(ms.length, Math.floor(lado / cw)); while (col > 1 && (col - 1) * cw >= Math.ceil(ms.length / (col - 1)) * ch) col--; const fil = Math.ceil(ms.length / col);
  const A = col * cw, B = fil * ch, out = new Uint32Array(A * B); let t0 = performance.now();
  for (let k = 0; k < ms.length; k++) {
    const src = ms[k].px, ox = (k % col) * cw + 1, oy = (k / col | 0) * ch + 1; for (let y = 0; y < h; y++) { const d = (y + y0) * W + x0; out.set(src.subarray(d, d + w), (oy + y) * A + ox); }
    if (performance.now() - t0 > 9) { await respira(); t0 = performance.now(); }
  }
  return { datos: new Uint8Array(out.buffer), A, B, cw, ch, col, fil, n: ms.length, ms: ms.map(m => m.ms), w, h };
}
// Sprite fijo (PNG) como hoja de un fotograma, recortado a lo visible.
export async function pngAHoja(blob) {
  const im = await createImageBitmap(blob), c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const u = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer); let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) if (u[i] >>> 24 > 20) { x0 = Math.min(x0, k); x1 = Math.max(x1, k); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1; return { ...await hoja([{ px: u, ms: 1000 }], W, H, x0, y0, w, h, 4096), hm: h, wm: w };
}
