// The brand row of the home page runs as a slow, endless row (Owner, 2026-10-26, ninth order, fourth round; DESIGN.md 18.5.1 "Ninth order, fourth round"). This module is the pure part: which part of a logo
// file is the logo (the margins of a file say nothing about how big its letters look), how big it is drawn so the letters of every logo look alike, and how many copies close the loop at a constant
// speed. Nothing here reads the catalogue or writes to it: the files are only looked at.

/** A logo's real content inside its file, as fractions of the file (0 to 1), and the height of its tallest line of letters (the main word, not a tagline), also a fraction of the file's height. */
export interface InkBox {
  x: number;
  y: number;
  w: number;
  h: number;
  main: number;
}

/** What is known when a file cannot be measured (not loaded in time, nothing drawn, a solid block): the whole file, its letters taken as 40 % of its height, as the logos of the scratch data measure (35 to 46 %). */
export const NO_INK: InkBox = { x: 0, y: 0, w: 1, h: 1, main: 0.4 };

/** Seconds a logo file has to load and be measured before the row starts with what it has (a slow network never holds the page; a late logo is drawn with `NO_INK`). */
export const BRAND_LOAD_MS = 4000;
/** The speed of the row, in CSS px per second whatever the number or the width of the logos (slow and steady: the Owner asked for a slow, even row). A proposal, not an approved number. */
export const BRAND_PX_PER_SECOND = 40;
/** The most copies of the list one half of the track holds: a runaway width (a window that grows with the track, a list measured at nothing) can never add thousands of images to the page. */
export const BRAND_MAX_COPIES = 12;
/** Fewer logos than this are drawn as a still, centred row: repeating one or two brands to fill the width would only show the same logo several times. */
export const BRAND_MIN_RUNNING = 3;

/**
 * The limits of the fit, in units of the height of the main line of letters (one unit is the `--ls-brand-ink` token, 20 px): a logo is drawn so that line is one unit, but never taller than
 * `maxHeight` units in all (a logo with a tagline or a stacked mark) nor wider than `maxWidth` units (a very long wordmark): past either limit the whole logo is made smaller by the same factor
 * (the ratio is kept, nothing is cut), so its letters then read a little smaller than the others'. Proposals, shown to the Owner, not approved numbers.
 */
export const BRAND_FIT = { maxHeight: 2.2, maxWidth: 11 } as const;

/** What the logo of one brand is drawn with: the box of its content in units of the main line's height, and where that content sits in the file (the part of the file outside it is only blank). */
export interface BrandFit {
  w: number;
  h: number;
  fx: number;
  fy: number;
  fw: number;
  fh: number;
}

/** Pixels of the sample that count as drawn: opaque files differ from their corner colour by at least this much in one channel; files with transparency count from this alpha. */
const INK_DIFF = 48;
const INK_ALPHA = 40;

/** The share of transparent pixels (alpha under 250) from which a file counts as having transparency; below it the file is a picture with a field of its own. One rule for `measureInk` and `isOpaqueFile`. */
const TRANSPARENT_SHARE = 0.01;

/**
 * Whether a logo file is an opaque picture (a JPEG, or a PNG or WebP with a field of its own) and not a logo cut out on transparency. The strip is burgundy and its logos are white (Owner, 2026-10-29): a cut-out
 * is made white by the stylesheet and keeps its shape, but an opaque file made white would be a white rectangle, which is never drawn. Such a file is turned into its own white silhouette first (`whiteSilhouette`).
 */
export function isOpaqueFile(data: ArrayLike<number>, width: number, height: number): boolean {
  let transparent = 0;
  for (let i = 3; i < width * height * 4; i += 4) if ((data[i] ?? 255) < 250) transparent += 1;
  return transparent < width * height * TRANSPARENT_SHARE;
}

/** A difference from the field of this many levels in one channel is a fully drawn pixel of the silhouette; less is partly drawn (the edge of a letter, a thin grey line). */
export const SILHOUETTE_FULL = 160;

/**
 * Turns an opaque logo bitmap into white on transparency, in place: the field is the colour of the corners (their median), every pixel becomes white and its alpha is how far it is from the field. The
 * letters, their anti-aliased edges and the ratio are the file's own; nothing is drawn where the file only had its field, so no box is left around the logo. A logo that is itself light on a dark field works the
 * same way (it is the distance from the field that counts).
 */
export function whiteSilhouette(
  data: Uint8ClampedArray | number[],
  width: number,
  height: number,
): void {
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((p) => p * 4);
  const field = [0, 1, 2].map((channel) => {
    const values = corners.map((at) => data[at + channel] ?? 0).sort((a, b) => a - b);
    return values[1] ?? 0;
  });
  for (let at = 0; at < width * height * 4; at += 4) {
    const distance = Math.max(
      Math.abs((data[at] ?? 0) - (field[0] ?? 0)),
      Math.abs((data[at + 1] ?? 0) - (field[1] ?? 0)),
      Math.abs((data[at + 2] ?? 0) - (field[2] ?? 0)),
    );
    data[at] = 255;
    data[at + 1] = 255;
    data[at + 2] = 255;
    data[at + 3] = Math.min(255, Math.round((distance * 255) / SILHOUETTE_FULL));
  }
}

/**
 * Finds the logo inside a bitmap (RGBA, as a canvas gives it). A file with transparency: the pixels that are not transparent. An opaque file: the pixels that differ from its corner colour (a
 * white or coloured field around a logo is margin). Returns 'blank' for a file with transparency that draws nothing (an empty picture: it is left out like a file that does not load), and null when there is nothing else to tell (an opaque file of one colour, or nearly every pixel drawn: a solid block, as the scratch data's placeholder), which is then drawn whole.
 * The main line is the tallest group of rows with ink, groups being separated by blank rows (a tagline, a second word); letters that stand above or below the rest (i-dots, descenders) are inside their group.
 */
export function measureInk(
  data: ArrayLike<number>,
  width: number,
  height: number,
): InkBox | 'blank' | null {
  if (width < 2 || height < 2 || data.length < width * height * 4) return null;
  const useAlpha = !isOpaqueFile(data, width, height);
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((p) => p * 4);
  const corner = [0, 1, 2].map((channel) => {
    const values = corners.map((at) => data[at + channel] ?? 0).sort((a, b) => a - b);
    return values[1] ?? 0;
  });
  const rows = new Array<number>(height).fill(0);
  const cols = new Array<number>(width).fill(0);
  let inked = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      const on = useAlpha
        ? (data[at + 3] ?? 0) > INK_ALPHA
        : [0, 1, 2].some(
            (channel) => Math.abs((data[at + channel] ?? 0) - (corner[channel] ?? 0)) > INK_DIFF,
          );
      if (on) {
        rows[y] = (rows[y] ?? 0) + 1;
        cols[x] = (cols[x] ?? 0) + 1;
        inked += 1;
      }
    }
  }
  if (inked === 0) return useAlpha ? 'blank' : null;
  if (inked > width * height * 0.92) return null;
  const rowMin = Math.max(1, Math.round(width * 0.005));
  const colMin = Math.max(1, Math.round(height * 0.005));
  const rowOn = rows.map((count) => count >= rowMin);
  const colOn = cols.map((count) => count >= colMin);
  const top = rowOn.indexOf(true);
  const bottom = rowOn.lastIndexOf(true);
  const left = colOn.indexOf(true);
  const right = colOn.lastIndexOf(true);
  if (top < 0 || left < 0) return useAlpha ? 'blank' : null;
  // The main line: the tallest run of rows with ink, a blank gap of at least 2 % of the height closing a run.
  const gap = Math.max(1, Math.round(height * 0.02));
  let best = 0;
  let run = 0;
  let blank = gap;
  for (let y = top; y <= bottom; y += 1) {
    if (rowOn[y]) {
      run = blank >= gap ? 1 : run + blank + 1;
      blank = 0;
      best = Math.max(best, run);
    } else {
      blank += 1;
    }
  }
  // One sample pixel of safety on every side: the box never touches a letter.
  const x0 = Math.max(0, left - 1);
  const y0 = Math.max(0, top - 1);
  const x1 = Math.min(width, right + 2);
  const y1 = Math.min(height, bottom + 2);
  return {
    x: x0 / width,
    y: y0 / height,
    w: (x1 - x0) / width,
    h: (y1 - y0) / height,
    main: Math.min(best + 2, y1 - y0) / height,
  };
}

/**
 * How one logo is drawn: its content box, in units of the main line's height, ratio kept, within `BRAND_FIT`. `file` is the real size of the file, which the ink fractions refer to.
 */
export function fitLogo(
  ink: InkBox,
  file: { width: number; height: number },
  limits: { maxHeight: number; maxWidth: number } = BRAND_FIT,
): BrandFit {
  const unit = Math.max(ink.main * file.height, 1);
  let w = (ink.w * file.width) / unit;
  let h = (ink.h * file.height) / unit;
  const factor = Math.min(1, limits.maxHeight / h, limits.maxWidth / w);
  w *= factor;
  h *= factor;
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return {
    w: round(w),
    h: round(h),
    fx: round(ink.x),
    fy: round(ink.y),
    fw: round(ink.w),
    fh: round(ink.h),
  };
}

/** The loop of the row: how many copies of the list make one half of the track at least as wide as the window (so there is never a gap), and the seconds one half takes at the constant speed. Null until both widths are known. */
export function loopPlan(
  listWidth: number,
  windowWidth: number,
  pxPerSecond: number = BRAND_PX_PER_SECOND,
): { copies: number; seconds: number } | null {
  if (!(listWidth > 0) || !(windowWidth > 0) || !(pxPerSecond > 0)) return null;
  const copies = Math.min(BRAND_MAX_COPIES, Math.max(1, Math.ceil(windowWidth / listWidth)));
  return { copies, seconds: Math.round(((copies * listWidth) / pxPerSecond) * 100) / 100 };
}

/** The file a logo is drawn from: the smallest rendition at least 640 px wide (a logo is drawn about 200 px wide, so even at three pixels per CSS px that is enough and ten brands stay light), else the widest one; '' when none. */
export function logoSource(sources: readonly { url: string; width: number }[]): string {
  const sorted = [...sources].sort((a, b) => a.width - b.width);
  return (sorted.find((source) => source.width >= 640) ?? sorted[sorted.length - 1])?.url ?? '';
}

/**
 * The step, in CSS px, a list's width is rounded up to so both halves of the track fall on the same device pixels: the smallest step that is a whole number of device pixels and also a multiple
 * of 1/64 px (the browser's layout unit, so the width is stored exactly). At 1 or 2 device pixels per CSS px that is one device pixel; at 3 it is a whole CSS px; at 1.25 it is 4 px.
 */
export function seamStep(ratio: number): number {
  const dpr = ratio > 0 ? ratio : 1;
  for (let n = 1; n <= 64; n += 1) {
    const step = n / dpr;
    if (Math.abs(step * 64 - Math.round(step * 64)) < 1e-6) return step;
  }
  return 1 / dpr;
}

/** Whether the row stays still (fewer brands than `BRAND_MIN_RUNNING`). */
export const brandRowStill = (count: number): boolean => count < BRAND_MIN_RUNNING;

/**
 * Where the animation must stand so a link that is out of the window comes into it (a keyboard user tabbing to a logo that has run off screen): the time, in seconds, at which the link's start sits
 * `pad` px inside the window's start. `offset` is the link's distance from the start of the track at time 0 (the real list is the first in the track), `half` the width of one half of the track.
 * The track only moves left, so a link nearer the start than `pad` cannot be pushed further in: the loop's start (0) puts it as far in as it can go, at its own offset. Always inside one loop.
 */
export function timeToShow(offset: number, pad: number, half: number, seconds: number): number {
  if (!(half > 0) || !(seconds > 0)) return 0;
  const raw = ((offset - pad) / half) * seconds;
  return Math.min(Math.max(raw, 0), seconds);
}
