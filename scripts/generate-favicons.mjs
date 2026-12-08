import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { deflateSync } from "node:zlib";

const polygons = [
  {
    color: [27, 48, 71],
    points: [[0, 52.25], [23, 35], [23, 85], [0, 85]],
  },
  {
    color: [27, 48, 71],
    points: [[29, 18], [53, 0], [53, 85], [29, 85]],
  },
  {
    color: [182, 142, 97],
    points: [[59, 17], [79, 32], [79, 85], [59, 85]],
  },
  {
    color: [182, 142, 97],
    points: [[85, 49], [100, 60.25], [100, 85], [85, 85]],
  },
];

const samples = 4;

function isInsidePolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const crosses = (yi > y) !== (yj > y) &&
      x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function paint(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const scale = size / 100;
  const verticalOffset = (size - size * 0.85) / 2;

  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0;

    for (let x = 0; x < size; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      let covered = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const pixelX = x + (sx + 0.5) / samples;
          const pixelY = y + (sy + 0.5) / samples;
          const markX = pixelX / scale;
          const markY = (pixelY - verticalOffset) / scale;
          if (markY < 0 || markY > 85) continue;

          let sampleColor = null;
          for (const polygon of polygons) {
            if (isInsidePolygon(markX, markY, polygon.points)) {
              sampleColor = polygon.color;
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
        const offset = rowOffset + 1 + x * 4;
        raw[offset] = Math.round(red / covered);
        raw[offset + 1] = Math.round(green / covered);
        raw[offset + 2] = Math.round(blue / covered);
        raw[offset + 3] = Math.round((covered * 255) / (samples * samples));
      }
    }
  }

  return encodePng(size, size, raw);
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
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
  header[8] = 8;
  header[9] = 6;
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
  ["public/icon-192.png", 192],
  ["public/icon-512.png", 512],
  ["public/assets/dmc-group-mark.png", 512],
];

for (const [path, size] of outputs) {
  writeFileSync(resolve(process.cwd(), path), paint(size));
  process.stdout.write("Generated DMC four-column icon: " + path + " (" + size + "px)\n");
}
