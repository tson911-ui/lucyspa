// Builds the web renditions of the Owner's approved service pictures (docs/redesign/lucy-service-images-for-claude/, kept as the originals; the map
// service-image-map.json is the source of the codes) into apps/web/public/boutique/services/ and writes apps/web/src/lib/service-pictures-data.ts.
// They are AI illustrations (assetType AI_ILLUSTRATION), never presented as the shop (no label is drawn over them on the service list: Owner, 2026-10-24; the
// alt text and this note are the record). Pictures are matched by the exact service code or group code of the map, never by order or by a similar name.
//   node scripts/service-assets.mjs
// - A picture with no trim and no rendition is copied byte for byte. Wide pictures (over 1000 px) also get a narrower WebP rendition.
// - TRIMS removes the edge rows or columns where the source file carries a leak of its neighbour in the atlas it was cut from (a white seam and a
//   strip of the next picture, found by scripts' scan of the 508 px nail files and the two foot-massage files, 2026-10-23). Pixels are only cut away,
//   never repainted; the originals in docs/ stay as they are, and every trim is listed in docs/REDESIGN_SERVICES_REPORT.md for the Owner.
// - The two extra head-wash pictures (SCALP_MASSAGE, HERBAL_STILL_LIFE) are no longer used (Owner, 2026-10-24) and are not built.
// - An entry of pendingServiceCode is built only once its serviceCode is set (after the Owner approves the real code of "Gội dưỡng sinh rút gọn" and the service exists
//   in the catalog); while it is null the picture is NOT built and no code is invented.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, extname } from 'node:path';

const require = createRequire(import.meta.url);
// sharp is a dependency of the API's media pipeline, hoisted under node_modules/.pnpm, not a root dependency.
const sharp = require('./../node_modules/.pnpm/node_modules/sharp');
const path = (url) => new URL(url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const bundle = new URL('../docs/redesign/lucy-service-images-for-claude/', import.meta.url);
const out = new URL('../apps/web/public/boutique/services/', import.meta.url);
mkdirSync(path(out), { recursive: true });
const map = JSON.parse(readFileSync(path(new URL('service-image-map.json', bundle)), 'utf8'));

// Pixels removed from each edge (left, right, top, bottom) of a source file, keyed by its file name.
const TRIMS = {
  'CATEGORY_NAIL.webp': { left: 8 },
  'CAT_DA_SUA_FORM_MONG.webp': { right: 7, bottom: 33 },
  'COMBO_CAT_DA_SON_GEL.webp': { right: 7 },
  'CUNG_MONG_TAO_CAU.webp': { left: 8, bottom: 33 },
  'FRENCH_DAU_MONG.webp': { bottom: 10 },
  'LOANG_XA_CU.webp': { bottom: 8 },
  'PHA_MONG_UP.webp': { bottom: 33 },
  'STICKER_NAIL.webp': { left: 8, bottom: 8 },
  'TRANG_GUONG_OMBRE_MAT_MEO.webp': { right: 7, bottom: 10 },
  'MASSAGE_CHAN_30.webp': { bottom: 4 },
  'MASSAGE_CHAN_60.webp': { bottom: 4 },
};
const WIDE = 1000;
const report = [];

/** Builds one picture under `name` and returns { width, height, sources } (narrowest first). */
async function build(file, name, { footer = false } = {}) {
  const from = path(new URL(file, bundle));
  const trim = TRIMS[basename(file)];
  const meta = await sharp(from).metadata();
  const sources = [];
  let width = meta.width;
  let height = meta.height;
  let full = `${name}.webp`;
  if (trim || footer || extname(file) !== '.webp') {
    const left = trim?.left ?? 0;
    const top = trim?.top ?? 0;
    width = meta.width - left - (trim?.right ?? 0);
    height = meta.height - top - (trim?.bottom ?? 0);
    const base = sharp(from).extract({ left, top, width, height });
    await base
      .clone()
      .webp({ quality: footer ? 82 : 90 })
      .toFile(path(new URL(full, out)));
    if (trim)
      report.push(
        `${basename(file)}: ${meta.width}x${meta.height} -> ${width}x${height} (removed left ${left}, right ${trim.right ?? 0}, top ${top}, bottom ${trim.bottom ?? 0})`,
      );
    if (width > WIDE) {
      const narrow = Math.round(width / 2);
      await base
        .clone()
        .resize({ width: narrow })
        .webp({ quality: 82 })
        .toFile(path(new URL(`${name}-${narrow}.webp`, out)));
      sources.push({ url: `/boutique/services/${name}-${narrow}.webp`, width: narrow });
    }
  } else {
    copyFileSync(from, path(new URL(full, out)));
    if (width > WIDE) {
      const narrow = width > 2000 ? Math.round(width / 2) : 768;
      await sharp(from)
        .resize({ width: narrow })
        .webp({ quality: 82 })
        .toFile(path(new URL(`${name}-${narrow}.webp`, out)));
      sources.push({ url: `/boutique/services/${name}-${narrow}.webp`, width: narrow });
    }
  }
  sources.push({ url: `/boutique/services/${full}`, width });
  return { width, height, sources };
}

const services = {};
for (const [code, entry] of Object.entries(map.services))
  services[code] = await build(entry.file, code);
const groups = {};
for (const [code, entry] of Object.entries(map.categories))
  groups[code] = await build(entry.file, `group-${code}`);
for (const entry of map.pendingServiceCode ?? [])
  if (entry.serviceCode) services[entry.serviceCode] = await build(entry.file, entry.serviceCode);
const strip = await build(map.supporting.FOOTER_CTA_BACKGROUND.file, 'footer-strip', {
  footer: true,
});

const json = (value) => JSON.stringify(value, null, 2);
writeFileSync(
  path(new URL('../apps/web/src/lib/service-pictures-data.ts', import.meta.url)),
  `// GENERATED by scripts/service-assets.mjs from docs/redesign/lucy-service-images-for-claude/service-image-map.json. Do not edit by hand.
// The Owner-approved AI illustrations of the service list, keyed by the exact service code and group code (never by order or by a similar name).

export interface ServicePictureData {
  width: number;
  height: number;
  /** Narrowest first. */
  sources: { url: string; width: number }[];
}

export const SERVICE_PICTURE_DATA: Record<string, ServicePictureData> = ${json(services)};

export const GROUP_PICTURE_DATA: Record<string, ServicePictureData> = ${json(groups)};

export const STRIP_PICTURE_DATA: ServicePictureData = ${json(strip)};
`,
);
console.log(
  `services ${Object.keys(services).length}, groups ${Object.keys(groups).length}, strip 1`,
);
console.log(report.join('\n'));
