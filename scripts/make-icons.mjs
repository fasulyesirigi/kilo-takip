// Uygulama ikonlarını (PNG) bağımlılık olmadan üretir: npm run icons
// Tasarım: teal zemin, beyaz halka (tartı kadranı) ve aşağı bakan ibre.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [15, 118, 110];
const FG = [255, 255, 255];

function crc32(buf) {
  let c,
    crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** (x,y) 0..1 koordinatında ön plan mı? */
function inside(x, y) {
  const dx = x - 0.5,
    dy = y - 0.5;
  const d = Math.hypot(dx, dy);
  if (d > 0.24 && d < 0.3) return true; // halka
  // ibre: merkezden sağ-aşağıya (kilo düşüşü)
  const ang = Math.atan2(dy, dx);
  const target = Math.PI / 4;
  const perp = Math.abs(Math.sin(ang - target) * d);
  if (d < 0.2 && Math.cos(ang - target) > 0 && perp < 0.028) return true;
  if (d < 0.045) return true; // merkez
  return false;
}

function png(size) {
  const ss = 4; // süper örnekleme
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++) if (inside((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size)) hit++;
      const a = hit / (ss * ss);
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let i = 0; i < 3; i++) raw[o + i] = Math.round(BG[i] * (1 - a) + FG[i] * a);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public', { recursive: true });
writeFileSync('public/icon-192.png', png(192));
writeFileSync('public/icon-512.png', png(512));
writeFileSync('public/apple-touch-icon.png', png(180));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="22" fill="rgb(${BG})"/>
<circle cx="50" cy="50" r="27" fill="none" stroke="#fff" stroke-width="6"/>
<line x1="50" y1="50" x2="64" y2="64" stroke="#fff" stroke-width="5.6" stroke-linecap="round"/>
<circle cx="50" cy="50" r="4.5" fill="#fff"/>
</svg>`;
writeFileSync('public/icon.svg', svg);
console.log('İkonlar public/ altına yazıldı.');
