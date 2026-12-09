// Gera os ícones PNG sem dependências: node gerar-icones.js
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(t, d) { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); }
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const c = rgb(x, y); const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; } }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const BG = [37, 99, 235], WHITE = [255, 255, 255], DARK = [15, 23, 42], GREEN = [34, 197, 94];
// Desenho em coordenadas 0..1, tudo dentro da zona segura central (maskable)
function sample(u, v) {
  const rr = (cx, cy, hw, hh, r) => { const dx = Math.abs(u - cx) - (hw - r), dy = Math.abs(v - cy) - (hh - r); return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) <= r; };
  const circ = (cx, cy, r) => Math.hypot(u - cx, v - cy) <= r;
  if (circ(0.5, 0.25, 0.045)) return GREEN;               // antena (bolinha)
  if (rr(0.5, 0.34, 0.012, 0.07, 0.006)) return WHITE;    // haste
  if (circ(0.5, 0.56, 0.0) ) return WHITE;
  if (circ(0.40, 0.56, 0.055) || circ(0.60, 0.56, 0.055)) return DARK; // olhos
  if (rr(0.5, 0.74, 0.12, 0.03, 0.03) && v > 0.71) return DARK;       // boca
  if (rr(0.5, 0.58, 0.25, 0.20, 0.07)) return WHITE;     // cabeça
  return BG;
}
function make(size, file) {
  const buf = png(size, size, (x, y) => {
    let r = 0, g = 0, b = 0; const n = 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = sample((x + (i + .5) / n) / size, (y + (j + .5) / n) / size); r += c[0]; g += c[1]; b += c[2]; }
    return [r / 9 | 0, g / 9 | 0, b / 9 | 0];
  });
  fs.writeFileSync(path.join(__dirname, file), buf); console.log(file, buf.length);
}
make(192, 'icon-192.png'); make(512, 'icon-512.png'); make(180, 'apple-touch-icon.png');
