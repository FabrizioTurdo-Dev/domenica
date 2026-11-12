// Genera los íconos PNG de la PWA a partir del sello provisorio.
// Uso: npm i -D sharp && node scripts/generar-iconos.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";
const svg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#2E5E45"/>
  <circle cx="32" cy="32" r="22" fill="none" stroke="#F7F5EF" stroke-width="1.6" opacity="0.7"/>
  <text x="32" y="40" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="30" fill="#F7F5EF">D</text>
  <path d="M21 46 q11 5 22 0" fill="none" stroke="#F7F5EF" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
</svg>`;
for (const s of [192, 512]) {
  writeFileSync(`public/icono-${s}.png`, await sharp(Buffer.from(svg(s))).resize(s, s).png().toBuffer());
}
writeFileSync(`public/icono-32.png`, await sharp(Buffer.from(svg(64))).resize(32, 32).png().toBuffer());
writeFileSync(`public/icono.svg`, svg(64));
console.log("íconos generados");
