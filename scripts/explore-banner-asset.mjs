// Builds the web renditions of the two banner pictures of the customer site and writes the list the pages read (apps/web/src/lib/explore-banner-data.ts):
//  - the home banner "Khám phá Lucy Spa tại đây" (Owner, 2026-11-01): docs/redesign/lucy-explore-banner/lucy-spa-explore-banner.png (2172 x 724, kept as the original) -> apps/web/public/boutique/explore-banner-<width>.webp
//  - the cosmetics banner "Tìm sản phẩm phù hợp với bạn" (Owner, 2026-11-01, second message): docs/redesign/lucy-cosmetics-banner/lucy-cosmetics-banner.png (2172 x 724, kept as the original) -> cosmetics-banner-<width>.webp
// Both are 3 : 1, quality 80. Both are decorative AI illustrations (towels, leaves, bottles and jars on a pale wall; serums, a cream and a gel on pink plinths): no words, no brand, no real product, so the heading, the text and the
// buttons of a banner are real HTML on top of the picture, and a picture is never presented as the shop or as a catalogue product.
//   node scripts/explore-banner-asset.mjs
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// sharp is a dependency of the API's media pipeline, hoisted under node_modules/.pnpm, not a root dependency.
const sharp = require('./../node_modules/.pnpm/node_modules/sharp');
const path = (url) => new URL(url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const out = new URL('../apps/web/public/boutique/', import.meta.url);
mkdirSync(path(out), { recursive: true });

const BANNERS = [
  {
    constant: 'EXPLORE_BANNER',
    name: 'explore-banner',
    source: '../docs/redesign/lucy-explore-banner/lucy-spa-explore-banner.png',
  },
  {
    constant: 'COSMETICS_BANNER',
    name: 'cosmetics-banner',
    source: '../docs/redesign/lucy-cosmetics-banner/lucy-cosmetics-banner.png',
  },
];

let data = `// Written by scripts/explore-banner-asset.mjs: the renditions of the two banner pictures (the home "Khám phá Lucy Spa tại đây" and the cosmetics "Tìm sản phẩm phù hợp với bạn", Owner, 2026-11-01). Do not edit by hand.\n`;
for (const banner of BANNERS) {
  const source = path(new URL(banner.source, import.meta.url));
  const meta = await sharp(source).metadata();
  const sources = [];
  for (const width of [...new Set([768, 1280, 1920, meta.width])].sort((a, b) => a - b)) {
    const file = `${banner.name}-${width}.webp`;
    const info = await sharp(source)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path(new URL(file, out)));
    sources.push({ url: `/boutique/${file}`, width: info.width, height: info.height });
    console.log(
      `${file} ${info.width}x${info.height} ${info.size} B (${statSync(path(new URL(file, out))).size} on disk)`,
    );
  }
  data += `export const ${banner.constant} = {
  width: ${meta.width},
  height: ${meta.height},
  sources: ${JSON.stringify(sources)},
} as const;
`;
}
writeFileSync(path(new URL('../apps/web/src/lib/explore-banner-data.ts', import.meta.url)), data);
console.log('explore-banner-data.ts written');
