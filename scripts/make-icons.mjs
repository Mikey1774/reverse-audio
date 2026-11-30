// Renders icons/icon.svg to the PNG sizes the app manifest and iOS need.
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../icons/icon.svg', import.meta.url));
const out = (name) => new URL(`../icons/${name}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/%20/g, ' ');

await sharp(svg).resize(192, 192).png().toFile(out('icon-192.png'));
await sharp(svg).resize(512, 512).png().toFile(out('icon-512.png'));
await sharp(svg).resize(180, 180).png().toFile(out('apple-touch-icon.png'));
// Maskable: keep the artwork inside the central safe zone.
const inner = await sharp(svg).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#14132a' } })
  .composite([{ input: inner, gravity: 'centre' }]).png().toFile(out('icon-maskable-512.png'));
console.log('icons written');
