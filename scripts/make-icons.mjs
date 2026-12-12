import sharp from "sharp";
import fs from "node:fs/promises";

const outDir = "public/icons";
await fs.mkdir(outDir, { recursive: true });

const rounded = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <rect x="1" y="1" width="46" height="46" rx="12" fill="#0b2545"/>
  <rect x="2" y="2" width="44" height="44" rx="11" fill="none" stroke="#c8a24b" stroke-width="2"/>
  <path d="M11 17.5c0-.8.7-1.5 1.5-1.5h23c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5h-23c-.8 0-1.5-.7-1.5-1.5v-13Z" stroke="#f5f0e1" stroke-width="1.6" fill="none"/>
  <path d="m12 17 12 9 12-9" stroke="#c8a24b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M11 33h26" stroke="#c8a24b" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M17 37h14" stroke="#f5f0e1" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
</svg>`;

const maskable = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <rect width="48" height="48" fill="#0b2545"/>
  <g transform="translate(24 24) scale(0.62) translate(-24 -24)">
    <path d="M11 17.5c0-.8.7-1.5 1.5-1.5h23c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5h-23c-.8 0-1.5-.7-1.5-1.5v-13Z" stroke="#f5f0e1" stroke-width="2" fill="none"/>
    <path d="m12 17 12 9 12-9" stroke="#c8a24b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M11 33h26" stroke="#c8a24b" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M17 37h14" stroke="#f5f0e1" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
  </g>
</svg>`;

async function png(svg, size, file) {
  await sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toFile(`${outDir}/${file}`);
  console.log("  ->", file);
}

await png(rounded, 192, "icon-192.png");
await png(rounded, 512, "icon-512.png");
await png(maskable, 512, "maskable-512.png");
await png(rounded, 180, "apple-touch-icon.png");
console.log("Ikonlar hazır.");
