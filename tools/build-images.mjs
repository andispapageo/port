// Builds every project image to the same schema, so all cards on the site match.
//
//   Source:  assets-src/work/<name>.(png|jpg|jpeg|webp)
//   Output:  images/work/<name>-640.webp    640 x 336  (card, 1x)
//            images/work/<name>-1280.webp  1280 x 672 (card, 2x)
//            images/work/<name>-full.webp   uncropped, max 1920 wide (lightbox)
//
// Card images are cropped from the top to a fixed 1200:630 (1.905:1) ratio, which is also the
// Open Graph share-image ratio. Run with:  npm install && npm run images
//
// Remove anything sensitive (emails, account numbers, client data) from a screenshot
// before adding it to assets-src: the repository is public.

import { readdir, mkdir } from 'node:fs/promises';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const SRC = 'assets-src/work';
const OUT = 'images/work';
const RATIO = 630 / 1200;
const CARD_WIDTHS = [640, 1280];
const FULL_MAX_WIDTH = 1920;

await mkdir(OUT, { recursive: true });

const files = (await readdir(SRC)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));

for (const file of files) {
  const { name } = parse(file);
  const input = await sharp(join(SRC, file)).removeAlpha().toBuffer();

  for (const width of CARD_WIDTHS) {
    await sharp(input)
      .resize(width, Math.round(width * RATIO), { fit: 'cover', position: 'top' })
      .webp({ quality: 80, effort: 6 })
      .toFile(join(OUT, `${name}-${width}.webp`));
  }

  const full = await sharp(input)
    .resize({ width: FULL_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 82, effort: 6 })
    .toFile(join(OUT, `${name}-full.webp`));

  console.log(`${name.padEnd(18)} cards ${CARD_WIDTHS.join('/')}w, full ${full.width}x${full.height}`);
}
