// Gera os ícones PNG sem dependências: node gerar-icones.js
// Visual: degradê azul -> roxo, play branco de cantos suaves + linha de pulso. Sem texto.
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
const C1 = [37, 99, 235], C2 = [124, 58, 237], WHITE = [255, 255, 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay; let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy); t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function inTri(px, py, P) {
  const s = (a, b) => (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
  const d1 = s(P[0], P[1]), d2 = s(P[1], P[2]), d3 = s(P[2], P[0]);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
// scale: 1 = símbolo grande; menor = mais folga (zona segura do maskable)
function sample(u, v, scale) {
  const bg = mix(C1, C2, Math.min(1, Math.max(0, (u + v) / 2)));
  const x = 0.5 + (u - 0.5) / scale, y = 0.5 + (v - 0.5) / scale;
  // play (triângulo arredondado)
  const T = [[0.40, 0.22], [0.40, 0.58], [0.69, 0.40]], r = 0.035;
  const c = [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3];
  const sh = T.map(p => [c[0] + (p[0] - c[0]) * 0.78, c[1] + (p[1] - c[1]) * 0.78]);
  let hit = inTri(x, y, sh);
  if (!hit) for (let i = 0; i < 3; i++) { const a = sh[i], b = sh[(i + 1) % 3]; if (segDist(x, y, a[0], a[1], b[0], b[1]) <= r + 0.045) { hit = true; break; } }
  if (hit) return WHITE;
  // pulso: linha com pico
  const L = [[0.20, 0.76], [0.38, 0.76], [0.46, 0.66], [0.55, 0.85], [0.62, 0.76], [0.80, 0.76]];
  for (let i = 0; i < L.length - 1; i++) if (segDist(x, y, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1]) <= 0.022) return mix(bg, WHITE, 0.88);
  return bg;
}
function make(size, file, scale) {
  const buf = png(size, size, (x, y) => {
    let r = 0, g = 0, b = 0; const n = 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = sample((x + (i + .5) / n) / size, (y + (j + .5) / n) / size, scale); r += c[0]; g += c[1]; b += c[2]; }
    return [r / 9 | 0, g / 9 | 0, b / 9 | 0];
  });
  fs.writeFileSync(path.join(__dirname, file), buf); console.log(file, buf.length);
}
make(192, 'icon-192.png', 0.92); make(512, 'icon-512.png', 0.92);
make(512, 'icon-maskable-512.png', 0.7); make(192, 'icon-maskable-192.png', 0.7);
make(180, 'apple-touch-icon.png', 0.92);
