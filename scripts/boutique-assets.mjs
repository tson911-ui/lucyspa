// Builds the web renditions of the seven redesign illustrations (docs/redesign/lucyspa-all-pages/assets/*.png, kept as the originals) into
// apps/web/public/boutique/<name>-720.webp and -1200.webp (4:3, quality 80). They are AI illustrations, used only as the editorial fallback of
// the two home carousels while the Owner has chosen no photo (DESIGN.md 18.2); never a real shop, person or SKU.
//   node scripts/boutique-assets.mjs
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// sharp is a dependency of the API's media pipeline, hoisted under node_modules/.pnpm, not a root dependency.
const sharp = require('./../node_modules/.pnpm/node_modules/sharp');
const names = ['hairwash', 'facial', 'nails', 'massage', 'cream', 'serum', 'skincare'];
const from = new URL('../docs/redesign/lucyspa-all-pages/assets/', import.meta.url);
const to = new URL('../apps/web/public/boutique/', import.meta.url);
mkdirSync(to, { recursive: true });
for (const name of names) {
  for (const width of [720, 1200]) {
    const info = await sharp(new URL(`${name}.png`, from).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
      .resize({ width })
      .webp({ quality: 80 })
      .toFile(new URL(`${name}-${width}.webp`, to).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
    console.log(`${name}-${width}.webp ${info.width}x${info.height} ${info.size} B`);
  }
}
