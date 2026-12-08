import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { deflateSync } from "node:zlib";

const ribbons = [
  {
    color: [16, 31, 53],
    width: 19,
    points: [[24,131],[36,117],[49,97],[62,73],[76,47],[91,26],[113,21],[128,18],[141,26],[142,40],[144,52],[136,65],[129,76],[111,105],[94,130],[72,149],[43,158]],
  },
  {
    color: [185, 148, 91],
    width: 13,
    points: [[48,145],[66,130],[81,110],[95,84],[108,60],[118,44],[131,40],[140,37],[149,43],[148,53],[148,61],[140,73],[134,83]],
  },
  {
    color: [16, 31, 53],
    width: 7,
    points: [[66,151],[82,138],[96,119],[108,97],[118,79],[127,67],[138,62]],
  },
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
  return (px - nearestX) ** 2 + (py - nearestY) ** 2;
}

function paint(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const scale = 172 / size;

  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0;
    for (let x = 0; x < size; x += 1) {
      let red = 0, green = 0, blue = 0, covered = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = (x + (sx + .5) / samples) * scale;
          const py = (y + (sy + .5) / samples) * scale;
          let sampleColor = null;
          for (const ribbon of ribbons) {
            const radiusSquared = (ribbon.width / 2) ** 2;
            for (let i = 0; i < ribbon.points.length - 1; i += 1) {
              if (segmentDistanceSquared(px, py, ...ribbon.points[i], ...ribbon.points[i + 1]) <= radiusSquared) {
                sampleColor = ribbon.color;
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
      if (covered) {
        const offset = rowOffset + 1 + x * 4;
        raw[offset] = Math.round(red / covered);
        raw[offset + 1] = Math.round(green / covered);
        raw[offset + 2] = Math.round(blue / covered);
        raw[offset + 3] = Math.round(covered * 255 / (samples * samples));
      }
    }
  }
  return encodePng(size, size, raw);
}

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
  return value >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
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
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const [path, size] of [["public/favicon-48.png",48],["public/apple-touch-icon.png",180],["public/icon-192.png",192],["public/icon-512.png",512]]) {
  writeFileSync(resolve(process.cwd(), path), paint(size));
  process.stdout.write("Generated DMC ribbon icon: " + path + " (" + size + "px)\\n");
}
