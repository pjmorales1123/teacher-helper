// Draws the PWA icons (blue rounded square with a bold white "L") as PNGs using
// only node:zlib. Run: node scripts/make-icons.ts  (writes src/web/icons/*.png)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "web", "icons");
const BLUE = [0x1f, 0x6f, 0xeb] as const; // --accent in app.css
const WHITE = [0xff, 0xff, 0xff] as const;

type Shape = (x: number, y: number) => boolean; // unit coordinates 0..1

function roundedSquare(radius: number): Shape {
  return (x, y) => {
    const cx = Math.min(Math.max(x, radius), 1 - radius);
    const cy = Math.min(Math.max(y, radius), 1 - radius);
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
  };
}

/** Bold "L", scaled around the centre (maskable icons keep it inside the safe zone). */
function letterL(scale: number): Shape {
  const s = (v: number) => 0.5 + (v - 0.5) * scale;
  const inRect = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) =>
    x >= s(x0) && x <= s(x1) && y >= s(y0) && y <= s(y1);
  return (x, y) => inRect(x, y, 0.33, 0.22, 0.49, 0.78) || inRect(x, y, 0.33, 0.62, 0.7, 0.78);
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size: number, bg: Shape, fg: Shape): Buffer {
  const SS = 4; // 4x4 supersampling for smooth edges
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    const row = py * (size * 4 + 1);
    raw[row] = 0; // filter: none
    for (let px = 0; px < size; px++) {
      let cover = 0;
      let white = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          if (bg(x, y)) {
            cover++;
            if (fg(x, y)) white++;
          }
        }
      }
      const t = cover ? white / cover : 0;
      const o = row + 1 + px * 4;
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round((BLUE[c] ?? 0) * (1 - t) + (WHITE[c] ?? 0) * t);
      raw[o + 3] = Math.round((cover / (SS * SS)) * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const fullBleed: Shape = () => true;
const icons: [string, number, Shape, Shape][] = [
  ["icon-192.png", 192, roundedSquare(0.22), letterL(1)],
  ["icon-512.png", 512, roundedSquare(0.22), letterL(1)],
  ["maskable-192.png", 192, fullBleed, letterL(0.8)],
  ["maskable-512.png", 512, fullBleed, letterL(0.8)],
  ["apple-touch-icon.png", 180, fullBleed, letterL(0.9)], // iOS rounds corners itself
];

mkdirSync(OUT, { recursive: true });
for (const [name, size, bg, fg] of icons) {
  writeFileSync(join(OUT, name), png(size, bg, fg));
  console.log(`wrote src/web/icons/${name} (${size}x${size})`);
}
