import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// The choose-one control of the customer site (Owner, 2026-10-24: the approved filter demo, for the whole customer interface; DESIGN.md 18.5.5 "Filters and choose-one controls"). It replaces the
// native select's look on the customer site (old requirement: white boxes with the 8 px corner and the platform's list). New: a pill (or the form's box) with the demo's tints, a white panel of
// rows, a half-turn chevron, tokens for every colour and distance, and the panel's start read from tokens so reduced motion starts in place.
const css = readFileSync(new URL('customer-boutique.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('tokens.css', import.meta.url), 'utf8');
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(stripped);
const FRAME = ".ls-site[data-ui='v2']";
const norm = (s: string) => s.replace(/\s+/g, ' ');
const body = (selector: string) =>
  all
    .filter((rule) => norm(rule.selector) === selector)
    .map((rule) => rule.body)
    .join('\n');
const flat = norm(stripped);

test('trigger: a pill with a thin line, tints from tokens on hover (fine pointer), open and chosen, a half-turn chevron, a 2 px ring, a 44 px floor for a form value', () => {
  const trigger = body(`${FRAME} .ls-ps-trigger`);
  assert.match(trigger, /border:\s*1px solid var\(--ls-ps-edge\)/);
  assert.match(trigger, /border-radius:\s*var\(--ls-radius-full\)/);
  assert.match(trigger, /min-block-size:\s*var\(--ls-ps-h\)/);
  assert.match(
    trigger,
    /background-color var\(--ls-dur-state\) var\(--ls-ease-state\)/,
    'colours move over the shared state duration (Owner, 2026-10-26: 280 ms; it was the base duration, 240 ms)',
  );
  assert.match(
    flat,
    /@media \(hover: hover\) and \(pointer: fine\) \{ \.ls-site\[data-ui='v2'\] \.ls-ps-trigger:hover:not\(:disabled\) \{ border-color: var\(--ls-ps-edge-hover\); background: var\(--ls-ps-bg-hover\);/,
  );
  const on = body(
    `${FRAME} .ls-ps-trigger[aria-expanded='true'],\n${FRAME} .ls-ps-trigger[data-selected='true']`,
  );
  assert.match(
    on ||
      flat.match(
        /\.ls-ps-trigger\[aria-expanded='true'\], \.ls-site\[data-ui='v2'\] \.ls-ps-trigger\[data-selected='true'\] \{[^}]*\}/,
      )?.[0] ||
      '',
    /border-color:\s*var\(--ls-ps-edge-on\)[\s\S]*background:\s*var\(--ls-ps-bg-on\)[\s\S]*color:\s*var\(--ls-brand\)/,
  );
  assert.match(
    body(`${FRAME} .ls-ps-trigger[aria-expanded='true'] svg`),
    /transform:\s*rotate\(180deg\)/,
  );
  assert.match(
    body(`${FRAME} .ls-ps-trigger:focus-visible`),
    /outline:\s*2px solid var\(--ls-focus\)/,
  );
  // A value in a form keeps the form's box: its height, edge, corner and type size.
  const field = body(`${FRAME} .ls-ps-field .ls-ps-trigger`);
  assert.match(field, /min-block-size:\s*var\(--ls-control-h\)/);
  assert.match(field, /border-color:\s*var\(--ls-border-control\)/);
  assert.match(field, /border-radius:\s*var\(--ls-radius-sm\)/);
});

test('panel: white, a thin warm line, 18 px corners, fixed by the Popover so the page below never moves; a bottom sheet on a phone keeps its own width and square foot', () => {
  const panel = body(`${FRAME} .ls-ps-panel`);
  assert.match(panel, /border:\s*1px solid var\(--ls-ps-panel-edge\)/);
  assert.match(panel, /border-radius:\s*var\(--ls-px-18\)/);
  assert.match(panel, /background:\s*var\(--ls-bg-raised\)/);
  assert.match(panel, /max-block-size:\s*min\(30rem, calc\(100dvh - 1rem\)\)/);
  assert.doesNotMatch(
    panel,
    /position:|top:|left:|box-shadow|gradient/,
    'placed by the Popover, flat',
  );
  // The width and the entrance rules leave the phone sheet alone (it is full width and rises from the edge by the kit's own sheet rules).
  assert.match(
    flat,
    /\.ls-ps-panel:not\(\.ls-popover-sheet\) \{ inline-size: min\(var\(--ls-ps-panel-w\), calc\(100vw - 1rem\)\);/,
  );
  assert.match(
    body(`${FRAME} .ls-ps-panel.ls-popover-sheet`),
    /max-block-size:\s*75dvh[\s\S]*border-end-start-radius:\s*0[\s\S]*border-end-end-radius:\s*0/,
  );
});

test('rows: real radios in a group, the chosen row tinted AND ticked (never colour alone), a row ring drawn inside (the panel scrolls), no truncation of a long choice', () => {
  const row = body(`${FRAME} .ls-ps-option`);
  assert.match(row, /min-block-size:\s*var\(--ls-control-h\)/);
  assert.match(row, /border-radius:\s*var\(--ls-px-10\)/);
  // Old: a pale pink row with burgundy words. New (Owner, 2026-10-25, so a phone and a tablet do not contradict the desktop's sidebar): the chosen row is burgundy with white words (the tab tokens),
  // still ticked, and a hover on one that is not chosen is pale pink with a burgundy line.
  assert.match(
    body(`${FRAME} .ls-ps-option:has(input:checked)`),
    /background:\s*var\(--ls-tab-on-bg\)[\s\S]*color:\s*var\(--ls-tab-on-fg\)/,
  );
  assert.ok(
    flat.includes(
      `${FRAME} .ls-ps-option:not(:has(input:checked)):not(:has(input:disabled)):hover { border-color: var(--ls-tab-hover-edge); background: var(--ls-tab-hover-bg);`,
    ),
  );
  assert.match(body(`${FRAME} .ls-ps-option:has(input:checked) .ls-ps-check`), /opacity:\s*1/);
  assert.match(body(`${FRAME} .ls-ps-check`), /opacity:\s*0/);
  const ring = body(`${FRAME} .ls-ps-option:has(input:focus-visible)`);
  assert.match(ring, /outline:\s*2px solid var\(--ls-focus\)/);
  assert.match(ring, /outline-offset:\s*-2px/);
  assert.match(body(`${FRAME} .ls-ps-option input`), /accent-color:\s*var\(--ls-brand-fill\)/);
  assert.match(body(`${FRAME} .ls-ps-text`), /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(
    flat,
    /\.ls-ps-(text|value|option|chip)[^{]*\{[^}]*(text-overflow|white-space:\s*nowrap|-webkit-line-clamp)/,
    'a long choice wraps, it is never cut',
  );
});

test('motion: the panel starts from tokens (zero with reduced motion, data saver and the effects switch), over the pop duration; the chevron and rows use shared durations', () => {
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \{ --ls-ps-opacity: 1; --ls-ps-shift: 0px; --ls-ps-scale: 1; \}/,
  );
  assert.match(
    flat,
    /@media \(prefers-reduced-motion: no-preference\) \{ \.ls-site\[data-ui='v2'\] \{ --ls-ps-opacity: 0\.3; --ls-ps-shift: var\(--ls-px-5\); --ls-ps-scale: 0\.985; \} \}/,
  );
  assert.match(
    flat,
    /html\[data-ls-motion='reduced'\] \.ls-site\[data-ui='v2'\], html\[data-ls-fx='off'\] \.ls-site\[data-ui='v2'\] \{ --ls-ps-opacity: 1; --ls-ps-shift: 0px; --ls-ps-scale: 1; \}/,
  );
  assert.match(
    flat,
    /@keyframes ls-ps-in \{ from \{ opacity: var\(--ls-ps-opacity\); transform: translateY\(calc\(var\(--ls-ps-shift\) \* -1\)\) scale\(var\(--ls-ps-scale\)\); \}/,
  );
  assert.match(
    body(`${FRAME} .ls-ps-panel:not(.ls-popover-sheet)`),
    /animation:\s*ls-ps-in var\(--ls-dur-pop\) var\(--ls-ease-premium\) both/,
  );
  assert.match(
    body(`${FRAME} .ls-ps-panel:not(.ls-popover-sheet)[data-state='closed']`),
    /animation:\s*ls-ps-out var\(--ls-dur-pop\)/,
  );
  // Only transform, opacity and colours move (no layout property is transitioned or animated by the control).
  // Migration (Owner, 2026-10-30, the header order): this slice runs to the end of the stylesheet, and the header bar now changes its height by a CSS transition (`.ls-site-header`, DESIGN.md 18.4 "The header shrinks"); the rules of the header are not the select's.
  const block = flat
    .slice(flat.indexOf('.ls-ps {'))
    .replace(/[^{}]*\.ls-site-header[^{}]*\{[^}]*\}/g, '');
  assert.doesNotMatch(block, /transition:[^;}]*\b(width|height|top|left|margin|padding)\b/);
});

test("tokens: every colour of the control is a token of the v2 set (the demo's burgundy tints on white), none is written in the rules", () => {
  for (const name of [
    '--ls-ps-edge',
    '--ls-ps-edge-hover',
    '--ls-ps-edge-on',
    '--ls-ps-bg-hover',
    '--ls-ps-bg-on',
    '--ls-ps-row-hover',
    '--ls-ps-row-on',
    '--ls-ps-panel-edge',
    '--ls-ps-foot-edge',
    '--ls-ps-chip',
  ]) {
    assert.match(tokens, new RegExp(`${name}:\\s*#[0-9a-f]{6};`), name);
  }
  const block = stripped.slice(stripped.indexOf('.ls-ps {'));
  assert.doesNotMatch(
    block,
    /#[0-9a-f]{3,8}\b|rgba?\(/i,
    "no literal colour in the control's rules",
  );
});

test('the small buttons keep a 44 px target on a touch screen, a ring that is not cut, and the chips wrap their words', () => {
  assert.match(
    flat,
    /@media \(pointer: coarse\) \{ \.ls-site\[data-ui='v2'\] :is\(\.ls-ps-reset, \.ls-ps-done, \.ls-ps-chip, \.ls-ps-clear\) \{ min-block-size: var\(--ls-control-h\);/,
  );
  assert.match(
    flat,
    /:is\(\.ls-ps-done, \.ls-ps-reset, \.ls-ps-chip, \.ls-ps-clear\):focus-visible \{ outline: 2px solid var\(--ls-focus\);/,
  );
  assert.match(body(`${FRAME} .ls-ps-chip span`), /overflow-wrap:\s*anywhere/);
});
