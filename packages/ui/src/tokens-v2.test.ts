import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// The v2 scope of tokens.css against DESIGN.md section 6 (light 6.1, radius and shadows 6.5, sizes 6.6, density 6.7,
// motion 11.3). The app is light only (Owner, 2026-10-18); DESIGN.md 6.2 (dark) is retired. The ratios are WCAG 2.x; the published values are the ones in the spec, to one decimal.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

function declarations(body: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[match[1]!] = match[2]!.replace(/\s+/g, ' ').trim();
  }
  return tokens;
}

/** The declarations of the first rule whose selector line matches (the body ends at the matching brace). */
function block(selector: RegExp): Record<string, string> {
  const match = selector.exec(css);
  assert.ok(match, `missing block ${selector}`);
  let depth = 1;
  let index = match.index + match[0].length;
  const start = index;
  while (depth > 0 && index < css.length) {
    const char = css[index++];
    if (char === '{') depth++;
    if (char === '}') depth--;
  }
  return declarations(css.slice(start, index - 1));
}

const light = block(/^\[data-ui='v2'\]\s*\{/m);
const compact = block(/^\[data-density='compact'\]\s*\{/m);
const reducedMotion = block(
  /@media \(prefers-reduced-motion: reduce\)\s*\{\s*:root,\s*\[data-ui='v2'\],\s*\[data-density='compact'\]\s*\{/,
);

function luminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const hex = (value: string | undefined, name: string): string => {
  assert.match(value ?? '', /^#[0-9a-f]{6}$/, `${name} must be a 6-digit hex`);
  return value!;
};
const token = (theme: Record<string, string>, name: string): string =>
  hex(theme[`--ls-${name}`], `--ls-${name}`);

test('light only (Owner, 2026-10-18): the v2 scope has one set of values, no dark block and no forced-theme scope', () => {
  assert.doesNotMatch(
    css.replace(/\/\*[\s\S]*?\*\//g, ''),
    /prefers-color-scheme|data-preview-theme/,
  );
  assert.match(css, /^:root \{\s*color-scheme: light;/m);
});

// Every role token is one step of a 12-step scale (DESIGN.md 6.1, Radix method). a literal is not a step.
const ROLE_STEPS: Record<string, string> = {
  // One surface rule (Owner, 2026-10-18): the page (and so both band names) is gray 2, every card and raised surface is gray 1.
  'band-base': 'gray-2',
  'band-alt': 'gray-2',
  'bg-page': 'gray-2',
  'bg-sunken': 'gray-2',
  'bg-surface': 'gray-1',
  'bg-surface-alt': 'gray-1',
  'bg-raised': 'gray-1',
  'bg-pressed': 'gray-4',
  text: 'gray-12',
  'text-muted': 'gray-10',
  // Owner B1 (session 10): captions were too faint; the light subtle text is gray 10, the same step as muted.
  'text-subtle': 'gray-10',
  border: 'gray-5',
  'border-control': 'gray-7',
  // Session 10 (A3/A4): accent text, link and focus are burgundy 11.
  brand: 'burgundy-11',
  link: 'burgundy-11',
  'brand-fill': 'burgundy-9',
  'brand-fill-hover': 'burgundy-10',
  'brand-fill-pressed': 'burgundy-11',
  'brand-soft': 'burgundy-3',
  'brand-on-soft': 'burgundy-11',
  focus: 'burgundy-11',
  wordmark: 'burgundy-9',
  'outline-border': 'burgundy-11',
  'outline-border-hover': 'burgundy-12',
  'secondary-hover-bg': 'burgundy-3',
  'secondary-pressed-bg': 'burgundy-4',
  // A transparent control hovers one grey step and presses the next; the hover text is the ordinary text.
  'hover-bg': 'gray-3',
  'hover-text': 'gray-12',
  'hover-border': 'gray-5',
  'hover-ghost-border': 'gray-5',
  'pressed-bg': 'gray-4',
  'row-hover-bg': 'gray-2',
  'nav-hover-bg': 'gray-3',
  'nav-hover-text': 'gray-12',
  'nav-active-bg': 'burgundy-9',
  'auth-flat': 'gray-2',
  'on-auth-flat': 'gray-12',
  danger: 'danger-11',
  'danger-bg': 'danger-3',
  'danger-fill': 'danger-9',
  'danger-fill-hover': 'danger-10',
  success: 'success-11',
  'success-bg': 'success-3',
  warning: 'warning-11',
  'warning-bg': 'warning-3',
  info: 'info-11',
  'info-bg': 'info-3',
};

const v2Css = css.slice(css.indexOf('v2 scope (DESIGN.md'));
const FAMILIES = ['gray', 'burgundy', 'danger', 'success', 'warning', 'info'];

// OKLab distance (the "delta E OK"): how far apart two colors look. 0.1 is plainly visible, 0.2 is unmistakable.
function oklab(value: string): [number, number, number] {
  const n = parseInt(value.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const deltaE = (a: string, b: string): number => {
  const [x, y] = [oklab(a), oklab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

test('every family has 12 steps', () => {
  for (const theme of [light]) {
    for (const family of FAMILIES) {
      for (let step = 1; step <= 12; step++)
        hex(theme[`--ls-${family}-${step}`], `${family}-${step}`);
    }
  }
});

test('the burgundy solid is #782b37 on a #f5f5f7 page with white surfaces', () => {
  assert.equal(light['--ls-burgundy-9'], '#782b37');
  assert.equal(light['--ls-brand-fill'], '#782b37');
  assert.equal(light['--ls-bg-page'], '#f5f5f7');
  assert.equal(light['--ls-bg-sunken'], '#f5f5f7');
  assert.equal(light['--ls-bg-surface'], '#ffffff');
  assert.equal(light['--ls-bg-raised'], '#ffffff');
  for (const retired of ['#e48f9f', '#eca5b2', '#3a2227']) {
    assert.ok(
      !v2Css.includes(retired),
      `${retired} (the old candy pink) is gone from the v2 scope`,
    );
  }
});

test('A3/A4 role values', () => {
  const expected: Record<string, string> = {
    brand: '#60212a',
    'brand-on-soft': '#60212a',
    focus: '#60212a',
    link: '#60212a',
    'link-rest-decoration': 'none',
    'outline-border': '#60212a',
    'outline-border-hover': '#521b24',
    'brand-fill-pressed': '#60212a',
    'secondary-hover-bg': '#f9eced',
    'secondary-pressed-bg': '#f7e1e2',
    'hover-bg': '#ececef',
    'hover-text': '#1d1d1f',
    'hover-border': '#d2d2d7',
    'hover-ghost-border': '#d2d2d7',
    'pressed-bg': '#e2e2e5',
    'nav-hover-bg': '#ececef',
    'auth-flat': '#f5f5f7',
    'on-auth-flat': '#1d1d1f',
    'text-subtle': '#515154',
  };
  for (const [role, lightValue] of Object.entries(expected)) {
    assert.equal(light[`--ls-${role}`], lightValue, `${role}`);
  }
  // Link contrast (WCAG 2.x): on both bands.
  assert.equal(ratio(token(light, 'link'), '#ffffff').toFixed(2), '12.01');
  assert.equal(ratio(token(light, 'link'), '#f5f5f7').toFixed(2), '11.03');
  // Subtle text (B1): the same contrast as the muted text on both light bands.
  assert.equal(light['--ls-text-subtle'], light['--ls-text-muted']);
  assert.equal(ratio(token(light, 'text-subtle'), '#ffffff').toFixed(2), '7.91');
  assert.equal(ratio(token(light, 'text-subtle'), '#f5f5f7').toFixed(2), '7.26');
});

test('the secondary-button hover movement tokens are gone; the staff route fade is a compact token', () => {
  for (const name of ['--ls-btn-lift', '--ls-btn-zoom', '--ls-btn-nudge']) {
    assert.ok(!css.includes(name), `${name} is deleted`);
  }
  assert.equal(compact['--ls-dur-route'], '120ms');
  assert.equal(reducedMotion['--ls-dur-route'], '0ms');
});

test('each role token is the documented step of its scale', () => {
  for (const [role, step] of Object.entries(ROLE_STEPS)) {
    assert.equal(light[`--ls-${role}`], light[`--ls-${step}`], `${role} = ${step}`);
  }
});

test('light: every text color is 4.5:1 on the page and on a white surface, controls and the focus ring are 3:1', () => {
  for (const surface of [token(light, 'bg-page'), token(light, 'bg-surface')]) {
    for (const name of [
      'text',
      'text-muted',
      'text-subtle',
      'brand',
      'danger',
      'success',
      'warning',
      'info',
    ]) {
      assert.ok(ratio(token(light, name), surface) >= 4.5, `${name} on ${surface}`);
    }
    for (const name of ['border-control', 'focus']) {
      assert.ok(ratio(token(light, name), surface) >= 3, `${name} on ${surface}`);
    }
  }
  assert.ok(ratio(token(light, 'text'), token(light, 'bg-page')) >= 15);
});

test('light: white on the accent fill, its hover and the danger fill is 4.5:1; status text holds on its own tint', () => {
  assert.ok(ratio(token(light, 'on-brand'), token(light, 'brand-fill')) >= 9);
  assert.ok(ratio(token(light, 'on-brand'), token(light, 'brand-fill-hover')) >= 9);
  assert.ok(ratio(token(light, 'hover-text'), token(light, 'hover-bg')) >= 4.5);
  assert.ok(ratio(token(light, 'brand-on-soft'), token(light, 'brand-soft')) >= 7);
  assert.ok(ratio(token(light, 'on-danger'), token(light, 'danger-fill')) >= 4.5);
  assert.ok(ratio(token(light, 'on-danger'), token(light, 'danger-fill-hover')) >= 4.5);
  for (const name of ['danger', 'success', 'warning', 'info']) {
    assert.ok(ratio(token(light, name), token(light, `${name}-bg`)) >= 4.5, `${name} on its tint`);
  }
});

test('the brand and the danger color are never close: solid vs solid and text vs text', () => {
  const theme = light;
  assert.ok(
    deltaE(token(theme, 'brand-fill'), token(theme, 'danger-fill')) >= 0.15,
    `solids: ${deltaE(token(theme, 'brand-fill'), token(theme, 'danger-fill')).toFixed(3)}`,
  );
  assert.ok(
    deltaE(token(theme, 'brand'), token(theme, 'danger')) >= 0.1,
    `text: ${deltaE(token(theme, 'brand'), token(theme, 'danger')).toFixed(3)}`,
  );
  // The light accent text is plainly colored, not the ink.
  assert.ok(deltaE(token(light, 'brand'), token(light, 'text')) >= 0.1);
});

test('hover: never a vivid colour; one grey step on hover, the next on press; the secondary tint and the primary press keep the accent', () => {
  for (const theme of [light]) {
    assert.notEqual(theme['--ls-hover-bg'], theme['--ls-brand-fill']);
    assert.equal(theme['--ls-hover-text'], theme['--ls-text']);
    assert.equal(theme['--ls-hover-bg'], theme['--ls-gray-3']);
    assert.equal(theme['--ls-pressed-bg'], theme['--ls-gray-4']);
    assert.equal(
      theme['--ls-nav-hover-bg'],
      theme['--ls-hover-bg'],
      'the sidebar hovers like the rest',
    );
    assert.notEqual(theme['--ls-nav-active-bg'], theme['--ls-nav-hover-bg']);
    assert.ok(ratio(token(theme, 'hover-text'), token(theme, 'hover-bg')) >= 4.5);
    assert.ok(ratio(token(theme, 'text'), token(theme, 'pressed-bg')) >= 4.5);
    assert.ok(ratio(token(theme, 'text'), token(theme, 'row-hover-bg')) >= 4.5);
    assert.ok(ratio(token(theme, 'nav-hover-text'), token(theme, 'nav-hover-bg')) >= 4.5);
    assert.ok(ratio(token(theme, 'nav-active-text'), token(theme, 'nav-active-bg')) >= 4.5);
    // The secondary label (the accent text) holds on its hover and pressed tints; white holds on the pressed primary fill.
    for (const tint of ['secondary-hover-bg', 'secondary-pressed-bg']) {
      assert.ok(ratio(token(theme, 'brand'), token(theme, tint)) >= 4.5, tint);
    }
    assert.ok(ratio(token(theme, 'on-brand'), token(theme, 'brand-fill-pressed')) >= 4.5);
    assert.ok(ratio(token(theme, 'outline-border'), token(theme, 'bg-page')) >= 3);
  }
  assert.equal(light['--ls-row-hover-bg'], '#f5f5f7');
  assert.notEqual(light['--ls-row-hover-bg'], light['--ls-hover-bg']);
});

test('no shadows, radius 8 / 18 / pill, the scrim and the comfortable sizes (DESIGN.md 6.5, 6.6)', () => {
  for (const name of ['sm', 'md', 'lg']) assert.equal(light[`--ls-shadow-${name}`], 'none');
  assert.equal(light['--ls-radius-sm'], '8px');
  assert.equal(light['--ls-radius-lg'], '18px');
  assert.equal(
    light['--ls-radius-md'],
    light['--ls-radius-lg'],
    'md follows lg until it is retired',
  );
  assert.equal(light['--ls-radius-full'], '980px');
  assert.equal(light['--ls-overlay'], 'rgb(0 0 0 / 0.4)');
  assert.equal(light['--ls-control-h'], '44px');
  assert.equal(light['--ls-row-h'], '56px');
});

test('text on a photo: white over one flat scrim that holds 4.5:1 even over a pure-white photo (DESIGN.md 9)', () => {
  assert.equal(light['--ls-on-photo'], '#ffffff');
  const alpha = /^rgb\(0 0 0 \/ ([\d.]+)\)$/.exec(light['--ls-scrim'] ?? '');
  assert.ok(alpha, 'the scrim is a flat black with an alpha');
  // The worst case is a white photo: the scrim over white is the grey (1 - alpha) * 255, and the text is white on it.
  const grey = Math.round((1 - Number(alpha[1])) * 255);
  const hexGrey = `#${grey.toString(16).padStart(2, '0').repeat(3)}`;
  assert.ok(
    ratio('#ffffff', hexGrey) >= 4.5,
    `white on the scrim over white: ${ratio('#ffffff', hexGrey).toFixed(2)}`,
  );
});

test('Q4 (session 10): the flat sign-in panel is the base colour (white) with the ordinary text, and the staff card is a raised step on the sunken canvas', () => {
  assert.equal(light['--ls-auth-flat'], '#f5f5f7');
  assert.equal(light['--ls-on-auth-flat'], light['--ls-text']);
  for (const theme of [light]) {
    assert.ok(ratio(token(theme, 'on-auth-flat'), token(theme, 'auth-flat')) >= 4.5);
    // The staff sign-in canvas is the sunken band (foundation-v2.css .ls-auth); the card on it is the raised step with a hairline.
    assert.notEqual(theme['--ls-bg-raised'], theme['--ls-bg-sunken']);
  }
});

test('no gold, yellow or gradient in the v2 scope', () => {
  const v2 = css.slice(css.lastIndexOf('/*', css.indexOf('v2 scope (DESIGN.md')));
  assert.doesNotMatch(v2.replace(/\/\*[\s\S]*?\*\//g, ''), /gold|ivory|amber|yellow|gradient/i);
});

test('density hook: compact is 40 px controls, 48 px rows and shorter motion (DESIGN.md 6.7, 11.3)', () => {
  assert.equal(compact['--ls-control-h'], '40px');
  assert.equal(compact['--ls-row-h'], '48px');
  assert.equal(compact['--ls-dur-fast'], '120ms');
  assert.equal(compact['--ls-dur-base'], '200ms');
  assert.equal(compact['--ls-dur-slow'], '200ms');
  assert.ok(!('--ls-dur-reveal' in compact) && !('--ls-dur-hero' in compact), 'not used in staff');
});

test('motion: customer durations of DESIGN.md 11.3, all zero under reduced motion', () => {
  assert.equal(light['--ls-dur-fast'], '150ms');
  assert.equal(light['--ls-dur-base'], '240ms');
  assert.equal(light['--ls-dur-slow'], '320ms');
  assert.equal(light['--ls-dur-reveal'], '560ms');
  assert.equal(light['--ls-dur-hero'], '800ms');
  // A scope that declares a duration must zero it itself: a custom property set on a descendant beats the root's zero.
  for (const name of Object.keys(light).filter((n) =>
    /^--ls-dur-(fast|base|slow|reveal|hero)$/.test(n),
  )) {
    assert.equal(reducedMotion[name], '0ms', `${name} is zeroed under reduced motion`);
  }
  for (const name of Object.keys(compact).filter((n) => n.startsWith('--ls-dur-'))) {
    assert.equal(reducedMotion[name], '0ms', `${name} (compact) is zeroed under reduced motion`);
  }
});

// DESIGN.md 18.2 (Owner, 2026-10-20): the customer frame alone takes its own page, warm ink and the 12 px radius; the staff scope above is untouched.
// Owner, 2026-10-21 (final): the page is #F5F5F7 and every surface #FFFFFF (it replaced the cream #FAF7F3, the off-white #FFFFF0 and #FAFAF8), ONE token declared on the root
// while a customer frame exists. The staff page is the same hex, so the customer scope is told from the staff one by the frame, not by the colour.
const customer = block(/^\.ls-site\[data-ui='v2'\]\s*\{/m);
const customerRoot = block(/^:root:has\(\.ls-site\[data-ui='v2'\]\)\s*\{/m);
const customerReduced = block(
  /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.ls-site\[data-ui='v2'\]\s*\{/,
);
const PAGE = 'var(--ls-customer-page)';

// Migration (Owner, 2026-10-22, the approved v2 design, DESIGN.md 18.0.3): the old assertions pinned the warm ink #292421, muted #6c625c, hairline #e5ded7 and radius 12 (cards, photos) with the
// small fields left to the staff 8. The requirement that replaced them: neutral ink #1D1D1F, muted #5B5B61, hairline #E3E3E8, cards and photos 16, fields 12, dialogs 20, the 6 px picture mat and a
// pill for every text button. The page colour, the white surfaces and "no cream fill" are unchanged, as are the contrast tests below (ink AAA, muted AA, a control edge 3:1).
test('customer boutique scope (DESIGN.md 18.0.3, 18.4): grey page #F5F5F7 in one token, white surfaces, neutral ink, radius 16 / 12 / pill, no cream fill', () => {
  assert.equal(customerRoot['--ls-customer-page'], '#f5f5f7');
  // Every token that stands for "the page" reads the one token: no second copy of the colour.
  for (const name of [
    '--ls-bg-page',
    '--ls-bg-sunken',
    '--ls-band-base',
    '--ls-band-alt',
    '--ls-row-hover-bg',
    '--ls-auth-flat',
    '--ls-gray-2',
  ]) {
    assert.equal(customer[name], PAGE, `${name} reads the page token`);
  }
  assert.doesNotMatch(
    css.replace(/\/\*[\s\S]*?\*\//g, ''),
    /#faf7f3|#fffff0|#fafaf8/i,
    'the superseded cream and off-white values are gone',
  );
  assert.equal(
    css.match(/--ls-customer-page:\s*#/g)?.length,
    1,
    'the page hex is declared once (the token), not copied',
  );
  // No cream FILL is left in the customer scope: the filled steps are the neutral greys (the same as the staff scope's), the surfaces are white.
  for (const [name, value] of [
    ['--ls-gray-3', '#ececef'],
    ['--ls-gray-4', '#e2e2e5'],
    ['--ls-hover-bg', '#ececef'],
    ['--ls-nav-hover-bg', '#ececef'],
    ['--ls-bg-pressed', '#e2e2e5'],
    ['--ls-pressed-bg', '#e2e2e5'],
    ['--ls-bg-band', '#ececef'],
  ] as const) {
    assert.equal(customer[name], value, `${name} is a neutral grey step, not a cream`);
  }
  assert.equal(
    customer['--ls-bg-surface'],
    undefined,
    'surfaces are the staff-shared white #FFFFFF',
  );
  assert.equal(light['--ls-bg-surface'], '#ffffff');
  assert.equal(customer['--ls-photo-ctl-bg'], 'rgb(255 255 255 / 0.9)');
  assert.equal(customer['--ls-text'], '#1d1d1f');
  assert.equal(customer['--ls-text-muted'], '#5b5b61');
  assert.equal(customer['--ls-border'], '#e3e3e8');
  assert.equal(customer['--ls-border-control'], '#86868b');
  assert.equal(customer['--ls-radius-lg'], '16px');
  assert.equal(customer['--ls-radius-md'], '16px');
  assert.equal(customer['--ls-radius-sm'], '12px');
  assert.equal(customer['--ls-radius-dialog'], '20px');
  assert.equal(customer['--ls-radius-mat'], '6px');
  assert.equal(
    customer['--ls-radius-button'],
    'var(--ls-radius-full)',
    'a text button is a pill at every width',
  );
  // Surfaces stay white (inherited from the staff-shared v2 block) and the burgundy accent is not redefined for the customer.
  assert.equal(customer['--ls-bg-surface'], undefined);
  assert.equal(customer['--ls-brand-fill'], undefined);
  // v2 hover and pressed of the primary button: the burgundy mixed with black at 85 % and 69 % (it was 70 % and 52 %, a jump to near black).
  assert.match(customer['--ls-boutique-primary-hover'] ?? '', /85%, black/);
  assert.match(customer['--ls-boutique-primary-pressed'] ?? '', /69%, black/);
  assert.match(
    css,
    /:root:has\(\.ls-site\[data-ui='v2'\]\),\s*:root:has\(\.ls-site\[data-ui='v2'\]\) body \{\s*--ls-bg-page: var\(--ls-customer-page\);/,
  );
});

// Migration (Owner, 2026-10-22, DESIGN.md 18.0.3): the old assertion pinned Newsreader for titles and Noto Serif for all other text (the Owner's 2026-10-21 decision, a stack ending in a serif and
// never a sans). The requirement that replaced it: Inter is the ONLY face of the customer interface (one variable file), so both tokens are the same Inter stack ending in a system sans, and
// neither serif nor Be Vietnam Pro / Lora remains in them. The tokens are still declared once on the root and read by the frame, the body and the portals; the staff scope keeps Be Vietnam Pro.
test('customer faces: Inter alone for titles, dialogs and all other text, declared once on the root and read by the frame, the body and the portals', () => {
  assert.match(
    customerRoot['--ls-family-heading'] ?? '',
    /^var\(--font-inter\), system-ui, .*sans-serif$/,
  );
  assert.equal(customerRoot['--ls-family-body'], customerRoot['--ls-family-heading']);
  assert.doesNotMatch(
    `${customerRoot['--ls-family-heading']} ${customerRoot['--ls-family-body']}`,
    /Newsreader|Noto|Georgia|Times|Be Vietnam|Lora|Playfair/,
  );
  const bodyScope = block(
    /^:root:has\(\.ls-site\[data-ui='v2'\]\),\s*:root:has\(\.ls-site\[data-ui='v2'\]\) body\s*\{/m,
  );
  for (const scope of [customer, bodyScope]) {
    assert.equal(scope['--ls-font-sans'], 'var(--ls-family-body)');
    assert.equal(scope['--ls-font-display'], 'var(--ls-family-heading)');
    assert.equal(
      scope['--ls-font-staff-title'],
      'var(--ls-family-heading)',
      'the kit title classes (cards, dialogs) follow',
    );
    assert.equal(scope['--ls-font-marketing'], 'var(--ls-family-heading)');
  }
  // The staff scope is untouched for now: still Be Vietnam Pro (its own stage).
  assert.match(light['--ls-font-sans'] ?? '', /var\(--font-be-vietnam-pro\)/);
});

test('customer boutique scope: text and control borders keep their contrast on the grey page and on white', () => {
  const page = hex(customerRoot['--ls-customer-page'], '--ls-customer-page');
  const white = token(light, 'bg-surface');
  for (const background of [page, white]) {
    assert.ok(ratio(token(customer, 'text'), background) >= 7, 'ink is AAA');
    assert.ok(ratio(token(customer, 'text-muted'), background) >= 4.5, 'muted text is AA');
    assert.ok(ratio(token(customer, 'border-control'), background) >= 3, 'a control edge is 3:1');
  }
  assert.ok(
    ratio(token(light, 'on-brand'), token(light, 'brand-fill')) >= 4.5,
    'white on the burgundy fill',
  );
});

test('customer boutique motion tokens exist and are zeroed under reduced motion', () => {
  assert.equal(customer['--ls-dur-crossfade'], '700ms');
  for (const name of [
    '--ls-dur-crossfade',
    '--ls-dur-reveal-boutique',
    '--ls-stagger',
    '--ls-dur-popup-in',
    '--ls-dur-popup-out',
  ]) {
    assert.ok(customer[name], `${name} is declared`);
    assert.equal(customerReduced[name], '0ms', `${name} is zeroed under reduced motion`);
  }
});

test('the promotional popup follows MOTION_SPEC.md 6: 280 ms in, 140 ms out, 640 to 720 px wide', () => {
  assert.equal(customer['--ls-dur-popup-in'], '280ms');
  assert.equal(customer['--ls-dur-popup-out'], '140ms');
  assert.equal(customer['--ls-promo-w'], '42rem', '672 px at the 16 px root');
  assert.equal(customer['--ls-overlay-soft'], 'rgb(0 0 0 / 0.3)', 'black at about 30 %');
});

test('one surface rule: no alternating bands; the document behind the frame takes the page grey', () => {
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /ls-band--(alt|base)/);
  assert.match(css, /:root:has\(\[data-ui='v2'\]\) \{\s*--ls-bg-page: #f5f5f7;/);
});
