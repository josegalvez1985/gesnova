// Genera los íconos PWA (PNG) sin dependencias: node scripts/generar-iconos.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const A = [47, 111, 228]; // primary
const B = [27, 181, 166]; // teal

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const t = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
};
const png = (w, h, rgba) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]);
};

// Cobertura de la "G" en coordenadas normalizadas (0..1), centrada en (.5,.5) con radio R
const enG = (x, y, R) => {
  const dx = x - 0.5, dy = y - 0.5;
  const d = Math.hypot(dx, dy);
  const t = R * 0.3; // grosor
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI; // y hacia abajo: arriba-derecha es negativo
  if (d <= R && d >= R - t && !(ang > -48 && ang < 0)) return true;
  return dx >= 0 && dx <= R && dy >= -t * 0.5 && dy <= t * 0.5 && d <= R;
};

const render = (size, { R, radius }) => {
  const buf = Buffer.alloc(size * size * 4);
  const SS = 3;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    let cov = 0, g = 0, n = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const x = (px + (sx + 0.5) / SS) / size, y = (py + (sy + 0.5) / SS) / size;
      n++;
      // rectángulo redondeado (radius 0 = cuadrado completo)
      let dentro = true;
      if (radius > 0) {
        const cx = Math.min(Math.max(x, radius), 1 - radius), cy = Math.min(Math.max(y, radius), 1 - radius);
        dentro = Math.hypot(x - cx, y - cy) <= radius;
      }
      if (dentro) { cov++; if (enG(x, y, R)) g++; }
    }
    const t = (px + py) / (2 * size);
    const o = (py * size + px) * 4;
    const gw = cov ? g / cov : 0;
    for (let i = 0; i < 3; i++) buf[o + i] = Math.round((A[i] + (B[i] - A[i]) * t) * (1 - gw) + 255 * gw);
    buf[o + 3] = Math.round((cov / n) * 255);
  }
  return png(size, size, buf);
};

mkdirSync("public/icons", { recursive: true });
const salidas = [
  ["public/icons/icon-192.png", 192, { R: 0.3, radius: 0.18 }],
  ["public/icons/icon-512.png", 512, { R: 0.3, radius: 0.18 }],
  ["public/icons/icon-maskable-512.png", 512, { R: 0.28, radius: 0 }], // G dentro del 80% central
  ["public/apple-touch-icon.png", 180, { R: 0.3, radius: 0 }], // iOS redondea solo
];
for (const [ruta, size, opt] of salidas) {
  writeFileSync(ruta, render(size, opt));
  console.log("generado", ruta);
}
