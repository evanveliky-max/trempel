// npm run looks: makes the photos of the feed from the originals in design/looks.
// Each becomes src/assets/looks/<name>.webp, 1080 px wide at most, without hidden data such as the place.
// The originals stay as they are. Run it again after adding or changing one.
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const FROM = 'design/looks';
const TO = 'src/assets/looks';
const WIDTH = 1080; // a phone 390 px wide with 3 pixels per point is 1170, this is close and much smaller
const QUALITY = 78;

mkdirSync(TO, { recursive: true });
const originals = readdirSync(FROM).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
const names = new Set(originals.map((f) => f.replace(/\.\w+$/, '')));

for (const file of originals) {
  const out = join(TO, file.replace(/\.\w+$/, '.webp'));
  await sharp(join(FROM, file)).rotate().resize({ width: WIDTH, withoutEnlargement: true }).webp({ quality: QUALITY, effort: 6 }).toFile(out);
  const kb = (path) => Math.round(statSync(path).size / 1024);
  console.log(`${file}: ${kb(join(FROM, file))} KB -> ${kb(out)} KB`);
}

// A photo whose original is gone goes too.
for (const file of readdirSync(TO)) {
  if (!names.has(file.replace(/\.\w+$/, ''))) {
    rmSync(join(TO, file));
    console.log(`${file}: removed, no original`);
  }
}
