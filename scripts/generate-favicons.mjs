import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { deflateSync } from "node:zlib";

const colors = {
  gold: [179, 148, 98],
  navy: [24, 40, 61],
};

const strokes = [
  { color: colors.gold, width: 2.4, lines: [[5, 40, 5, 20], [5, 20, 24, 7], [24, 7, 43, 20], [43, 20, 43, 40]] },
  { color: colors.navy, width: 2.1, lines: [[12, 40, 12, 24], [12, 24, 24, 16], [24, 16, 36, 24], [36, 24, 36, 40]] },
  { color: colors.gold, width: 2.2, lines: [[19, 40, 19, 30], [19, 30, 29, 30], [29, 30, 29, 40]] },
  { color: colors.gold, width: 2.2, lines: [[3, 42, 45, 42]] },
];

const samples = 4;

function segmentDistanceSquared(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSquared));
  const nearestX = x1 + projection * dx;
  const nearestY = y1 + projection * dy;
  const offsetX = px - nearestX;
  const offsetY = py - nearestY;
  return offsetX * offsetX + offsetY * offsetY;
}

function paint(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);

  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // PNG filter: None

    for (let x = 0; x < size; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      let covered = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const svgX = (x + (sx + 0.5) / samples) * 48 / size;
          const svgY = (y + (sy + 0.5) / samples) * 48 / size;
          let sampleColor = null;

          for (const stroke of strokes) {
            const radiusSquared = (stroke.width / 2) ** 2;
            for (const line of stroke.lines) {
              if (segmentDistanceSquared(svgX, svgY, ...line) <= radiusSquared) {
                sampleColor = stroke.color;
              }
            }
          }

          if (sampleColor) {
            red += sampleColor[0];
            green += sampleColor[1];
            blue += sampleColor[2];
            covered += 1;
          }
        }
      }

      if (covered > 0) {
        const pixelOffset = rowOffset + 1 + x * 4;
        raw[pixelOffset] = Math.round(red / covered);
        raw[pixelOffset + 1] = Math.round(green / covered);
        raw[pixelOffset + 2] = Math.round(blue / covered);
        raw[pixelOffset + 3] = Math.round(covered * 255 / (samples * samples));
      }
    }
  }

  return encodePng(size, size, raw);
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
  }
  return value >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

function encodePng(width, height, raw) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;  // 8-bit channels
  header[9] = 6;  // RGBA, preserving a fully transparent background
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const outputs = [
  ["public/favicon-48.png", 48],
  ["public/apple-touch-icon.png", 180],
];

for (const [path, size] of outputs) {
  writeFileSync(resolve(process.cwd(), path), paint(size));
  process.stdout.write("Generated transparent house icon: " + path + " (" + size + "px)\n");
}
