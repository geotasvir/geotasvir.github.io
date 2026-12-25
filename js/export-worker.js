/* GeoTasvir eksport ishchisi (Web Worker).
   Og'ir hisob-kitoblar shu fon oqimida bajariladi, shuning uchun eksport paytida sahifa qotmaydi.
   Bu yerdagi packTile va warp sikli js/app.js dagi asl kod bilan aynan bir xil bo'lishi shart:
   natija bayt-ba-bayt bir xil chiqishi testda tekshiriladi. Birini o'zgartirsangiz, ikkinchisini ham o'zgartiring. */
'use strict';

/* RGBA → RGB(A) qatorlari, kerak bo'lsa gorizontal bashorat (TIFF predictor 2) bilan */
function packTile(d, TS, spp, pred) {
  const o = new Uint8Array(TS * TS * spp); let j = 0;
  for (let i = 0; i < d.length; i += 4) { o[j++] = d[i]; o[j++] = d[i + 1]; o[j++] = d[i + 2]; if (spp === 4) o[j++] = d[i + 3]; }
  if (pred) for (let y = 0; y < TS; y++) { const r = y * TS * spp; for (let x = TS * spp - 1; x >= spp; x--) o[r + x] = (o[r + x] - o[r + x - spp]) & 255; }
  return o;
}
const deflate = async u => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/* Web Mercator blokini boshqa tizimga o'girish: har ST pikseldagi aniq nuqtalar orasida interpolyatsiya, rang — bilinear */
function warp(m) {
  const { sd, sw, sh, mx, my, gw, ST, w, h, SX, SY } = m, o = new Uint8ClampedArray(w * h * 4);
  for (let row = 0; row < h; row++) {
    const fy = (row + 0.5) / ST, j = Math.floor(fy), ty = fy - j; let q = row * w * 4;
    for (let col = 0; col < w; col++, q += 4) {
      const fx = (col + 0.5) / ST, i = Math.floor(fx), tx = fx - i, k = j * gw + i;
      const u = (mx[k] * (1 - tx) + mx[k + 1] * tx) * (1 - ty) + (mx[k + gw] * (1 - tx) + mx[k + gw + 1] * tx) * ty - SX - 0.5,
        v = (my[k] * (1 - tx) + my[k + 1] * tx) * (1 - ty) + (my[k + gw] * (1 - tx) + my[k + gw + 1] * tx) * ty - SY - 0.5;
      if (u < 0 || v < 0 || u >= sw - 1 || v >= sh - 1) continue;
      const ui = u | 0, vi = v | 0, fu = u - ui, fv = v - vi, p = (vi * sw + ui) * 4, p2 = p + sw * 4, a = (1 - fu) * (1 - fv), b = fu * (1 - fv), c = (1 - fu) * fv, d = fu * fv;
      o[q] = sd[p] * a + sd[p + 4] * b + sd[p2] * c + sd[p2 + 4] * d; o[q + 1] = sd[p + 1] * a + sd[p + 5] * b + sd[p2 + 1] * c + sd[p2 + 5] * d;
      o[q + 2] = sd[p + 2] * a + sd[p + 6] * b + sd[p2 + 2] * c + sd[p2 + 6] * d; o[q + 3] = sd[p + 3] * a + sd[p + 7] * b + sd[p2 + 3] * c + sd[p2 + 7] * d;
    }
  }
  return o;
}

onmessage = async e => {
  const m = e.data, id = m.id;
  try {
    if (m.op === 'ping') { postMessage({ id, r: true }); return; }
    if (m.op === 'pack') {
      const p = packTile(m.d, m.TS, m.spp, m.pred), r = m.cs ? await deflate(p) : p;
      postMessage({ id, r }, [r.buffer]); return;
    }
    if (m.op === 'warp') { const r = warp(m); postMessage({ id, r }, [r.buffer]); return; }
    /* tekshiruv: bu brauzerda ishchi ichida rasm chizish (OffscreenCanvas) bormi */
    if (m.op === 'caps') { postMessage({ id, r: typeof OffscreenCanvas === 'function' && typeof OffscreenCanvas.prototype.convertToBlob === 'function' }); return; }
    /* blok rasmidan GeoTIFF plitkalarini kesish: JPEG (fTif) va/yoki Deflate (fTifD) — app.js runBlock dagi sikl bilan bir xil */
    if (m.op === 'tiles') {
      const { bm, TS, list, tif, tifd, clip, dspp, pred, cs, q } = m, oc = new OffscreenCanvas(TS, TS), x = oc.getContext('2d', { willReadFrequently: true }), out = [], tr = [];
      for (const [tx, ty, gi, sw, sh] of list) {
        const it = { gi };
        if (tif) { x.fillStyle = '#fff'; x.fillRect(0, 0, TS, TS); x.drawImage(bm, tx * TS, ty * TS, sw, sh, 0, 0, sw, sh); it.J = new Uint8Array(await (await oc.convertToBlob({ type: 'image/jpeg', quality: q })).arrayBuffer()); tr.push(it.J.buffer); }
        if (tifd) { x.clearRect(0, 0, TS, TS); if (!clip) { x.fillStyle = '#fff'; x.fillRect(0, 0, TS, TS); } x.drawImage(bm, tx * TS, ty * TS, sw, sh, 0, 0, sw, sh); const p = packTile(x.getImageData(0, 0, TS, TS).data, TS, dspp, pred); it.D = cs ? await deflate(p) : p; tr.push(it.D.buffer); }
        out.push(it);
      }
      bm.close(); postMessage({ id, r: out }, tr); return;
    }
    throw new Error('noma\'lum amal: ' + m.op);
  } catch (err) { postMessage({ id, err: String(err && err.message || err) }); }
};
