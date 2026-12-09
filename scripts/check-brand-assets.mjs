import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const required = [
  "public/favicon.svg",
  "public/favicon-48.png",
  "public/apple-touch-icon.png",
  "public/assets/dmc-logo-horizontal-white.svg",
  "public/assets/dmc-logo-horizontal-navy.svg",
  "public/assets/dmc-logo-mark-white.svg",
  "public/assets/dmc-logo-mark-navy.svg",
  "public/assets/dmc-social-card.svg"
];
for (const path of required) {
  if (!existsSync(join(root, path))) throw new Error("Missing DMC brand asset: " + path);
}
for (const path of required.filter((item) => item.endsWith(".svg"))) {
  const svg = readFileSync(join(root, path), "utf8");
  if (!svg.includes("<svg") || !svg.includes("gold")) throw new Error("Invalid supplied DMC logo artwork: " + path);
}
for (const [path, size] of [["public/favicon-48.png",48],["public/apple-touch-icon.png",180]]) {
  const png = readFileSync(join(root, path));
  if (!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
      png.readUInt32BE(16)!==size || png.readUInt32BE(20)!==size || png[25]!==6) {
    throw new Error("Invalid " + size + "px DMC app icon: " + path);
  }
}
function listSourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listSourceFiles(path) : [path];
  });
}
const legacyLogoImports = listSourceFiles(join(root, "src"))
  .filter((path) => /\\.(?:ts|tsx|css)$/.test(path))
  .filter((path) => readFileSync(path, "utf8").includes("dmc-separator-mark.svg"));
if (legacyLogoImports.length) {
  throw new Error("Legacy separator SVG references remain: " + legacyLogoImports.join(", "));
}
process.stdout.write("Verified canonical DMC logo variants and app icons.\\n");
