import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { rules } from './css-rules-test-helper';

// The motion system of the customer site (Owner, 2026-10-26; DESIGN.md 18.5.1 "Motion system"): the tokens, the entrance keyframes, the stand-down of the stylesheet's own panel animations while GSAP drives a panel,
// and the proof that none of it reaches POS and admin.
const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8');
const boutique = read('customer-boutique.css');
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const all = rules(strip(boutique));
const body = (selector: string) =>
  all.find((rule) => rule.selector.replace(/\s+/g, ' ') === selector)?.body ?? '';
const FRAME = ".ls-site[data-ui='v2']";

test('the entrance of a page: one keyframe on `translate` only (it never fades: an opacity animation delays the largest contentful paint by its whole length), the duration and the shift are scoped tokens, the stagger is the shared step, at most four steps', () => {
  assert.match(
    strip(boutique),
    /@keyframes ls-enter \{\s*from \{\s*translate: 0 var\(--ls-enter-shift\);\s*\}\s*\}/,
  );
  const enter = body(`${FRAME} .ls-enter`);
  assert.match(enter, /animation:\s*ls-enter var\(--ls-dur-enter\) var\(--ls-ease-out\) backwards/);
  assert.match(
    enter,
    /animation-delay:\s*calc\(var\(--ls-enter-index, 0\) \* var\(--ls-stagger\)\)/,
  );
  assert.doesNotMatch(enter, /transform|will-change/);
  const tokens = read('tokens.css');
  assert.match(tokens, /--ls-dur-enter:\s*420ms;/);
  assert.match(tokens, /--ls-enter-shift:\s*var\(--ls-space-2\);/);
  assert.match(tokens, /--ls-step-shift:\s*0\.375rem;/);
  assert.match(
    tokens,
    /--ls-dur-enter:\s*0ms;\s*--ls-enter-shift:\s*0px;\s*--ls-step-shift:\s*0px;/,
    'zeroed under reduced motion',
  );
  // 4 steps of the 40 ms stagger = 160 ms, under the 200 ms of MOTION_SPEC.md 2.
  assert.match(tokens, /--ls-stagger:\s*40ms;/);
});

test("a surface that GSAP drives stands the stylesheet's own keyframes down, and only inside the customer frame", () => {
  const gate = all.find(
    (rule) => /data-motion='gsap'/.test(rule.selector) && /ls-popover/.test(rule.selector),
  );
  assert.ok(gate, 'a rule for the popover');
  assert.match(gate.body, /animation:\s*none/);
  assert.match(gate.selector, /ls-backdrop\[data-motion='gsap'\]/, 'the dialog backdrop');
  assert.match(gate.selector, /ls-backdrop\[data-motion='gsap'\] > \.ls-dialog/, 'and its card');
  // The attribute is read nowhere else: the shared, staff and site sheets never mention it.
  const dir = new URL('.', import.meta.url);
  const others = readdirSync(dir).filter(
    (file) => file.endsWith('.css') && file !== 'customer-boutique.css',
  );
  for (const file of others) {
    assert.doesNotMatch(
      readFileSync(new URL(file, import.meta.url), 'utf8'),
      /data-motion='gsap'/,
      `${file} has no rule for a GSAP-driven surface`,
    );
  }
  for (const rule of all.filter((entry) => /data-motion='gsap'/.test(entry.selector))) {
    for (const part of rule.selector.split(',')) {
      assert.ok(part.trim().startsWith(FRAME), `${part.trim()} sits under the customer frame`);
    }
  }
});

test('POS and admin do not take part: presence and the reveal are keyed on the customer frame, and no staff screen asks for them', () => {
  const presence = read('presence.ts');
  assert.match(presence, /closest\('\.ls-site'\)/);
  const popover = read('popover.tsx');
  assert.match(
    popover,
    /inCustomerSite\(panel\)/,
    'a popover outside the customer frame returns before it asks for GSAP',
  );
  const overlay = read('overlay.tsx');
  assert.match(overlay, /inCustomerSite\(backdrop\)/);
  // No staff or workforce component uses the reveal group, the exit hold or the entrance class.
  const web = new URL('../../../apps/web/src/components/workforce/', import.meta.url);
  const walk = (directory: URL): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(new URL(`${entry.name}/`, directory))
        : [new URL(entry.name, directory).pathname],
    );
  for (const file of walk(web).filter((name) => /\.tsx$/.test(name))) {
    const source = readFileSync(decodeURIComponent(file.replace(/^\/([A-Za-z]:)/, '$1')), 'utf8');
    assert.doesNotMatch(
      source,
      /RevealGroup|FlipTracker|data-flip-key|useExitHold|ls-enter|data-reveal-item/,
      file,
    );
  }
});

test('reduced motion: the entrance, the notice and the entry of a menu or a dialog have no animation at all (the 0.01 ms of base.css still paints their first frame at opacity 0)', () => {
  const css = strip(boutique);
  const media = css
    .split('@media (prefers-reduced-motion: reduce) {')
    .find((part) => /^\s*\.ls-site\[data-ui='v2'\] \.ls-enter,/.test(part));
  assert.ok(media, 'a reduced-motion block for the entrance');
  const block = media.slice(0, media.indexOf('}') + 1);
  // The message beside a field (Owner, 2026-10-26: the sign-in forms say what is missing in the page) rises like a notice, and stands still under reduced motion.
  for (const selector of ['.ls-enter', '.ls-notice', '.ls-error', '.ls-popover', '.ls-backdrop']) {
    assert.ok(block.includes(selector), `${selector} is in the system-setting block`);
  }
  assert.match(block, /animation:\s*none/);
  // The same list, behind the site's own reduced mark and the effects switch.
  for (const root of ["html[data-ls-motion='reduced']", "html[data-ls-fx='off']"]) {
    assert.ok(
      css.includes(`${root} .ls-site[data-ui='v2'] .ls-enter`),
      `${root} covers the entrance`,
    );
    assert.ok(
      css.includes(`${root} .ls-site[data-ui='v2'] .ls-notice`),
      `${root} covers the notice`,
    );
    assert.ok(
      css.includes(`${root} .ls-site[data-ui='v2'] .ls-error`),
      `${root} covers the field message`,
    );
  }
});

test('state and content changes of the account, cart and checkout (Owner, 2026-10-26, completion pass): the content arrives with one rise (translate, no fade, no stagger), an empty state and the undo row rise like a notice, all stand still under the three reduced hooks', () => {
  const css = strip(boutique);
  const flat = css.replace(/\s+/g, ' ');
  const arrival =
    /:is\(\.ls-acct-content, \.ls-sh-content\) > :not\(\[role='status'\], \.ls-notice, \.ls-error, \.ls-empty, \.ls-sh-undo\)/;
  assert.match(
    flat,
    new RegExp(
      `${arrival.source} \\{ animation: ls-enter var\\(--ls-dur-enter\\) var\\(--ls-ease-out\\) backwards; \\}`,
    ),
  );
  assert.match(
    flat,
    /\.ls-site\[data-ui='v2'\] \.ls-empty, \.ls-site\[data-ui='v2'\] \.ls-sh-undo \{ animation: ls-line-rise var\(--ls-dur-base\) var\(--ls-ease-out\) backwards; \}/,
  );
  for (const root of ['', "html[data-ls-motion='reduced'] ", "html[data-ls-fx='off'] "]) {
    assert.ok(
      flat.includes(`${root}.ls-site[data-ui='v2'] .ls-empty`),
      `${root} covers the empty state`,
    );
    assert.ok(
      flat.includes(`${root}.ls-site[data-ui='v2'] .ls-sh-undo`),
      `${root} covers the undo row`,
    );
    assert.match(
      flat,
      new RegExp(
        `${root.replace(/[[\]'=]/g, '\\$&')}\\.ls-site\\[data-ui='v2'\\] ${arrival.source}`,
      ),
      `${root} covers the arrival`,
    );
  }
  // The arrival never fades (an opacity animation delays the largest contentful paint).
  assert.doesNotMatch(css, /@keyframes ls-enter \{[^}]*opacity/);
});

test('the pick-up ticket (42, Step 4): its title and body rise with the page opening, and its code keeps its whole word at a large text size', () => {
  const ticket = readFileSync(
    new URL('../../../apps/web/src/components/public/ticket-view.tsx', import.meta.url),
    'utf8',
  );
  assert.match(ticket, /className="ls-tk-titles ls-enter"/);
  assert.match(ticket, /className="ls-tk-body ls-enter" style=\{\{ '--ls-enter-index': 1 \}/);
  const css = strip(boutique);
  const code = body(`${FRAME} .ls-tk-code`);
  assert.match(code, /overflow-wrap:\s*break-word/);
  assert.match(code, /white-space:\s*nowrap/);
  assert.doesNotMatch(code, /overflow-wrap:\s*anywhere/);
  assert.match(
    css.replace(/\s+/g, ' '),
    /html\[data-text-large\] \.ls-site\[data-ui='v2'\] \.ls-tk-code \{ font-size: var\(--ls-type-copy\); letter-spacing: 0\.02em; \}/,
  );
});

test("the home pair and the brand row are never wrapped in a reveal (they carry the page's own motion), and a shared photo never gets the entrance", () => {
  const home = readFileSync(
    new URL('../../../apps/web/src/components/public/home-content.tsx', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(home, /<RevealGroup|<RevealOnce>\s*<HeroPair/);
  assert.match(
    home,
    /ls-hero-wrap ls-enter/,
    'the hero pair rises with the title and the sentence (a rise, never a fade: the largest contentful paint)',
  );
  const services = readFileSync(
    new URL('../../../apps/web/src/components/public/services-view.tsx', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(services, /<PhotoSlot[^>]*ls-enter|<SharedPhoto[^>]*ls-enter/);
  assert.match(
    services,
    /className="ls-sd-copy ls-enter"/,
    'only the copy beside the shared photo rises',
  );
});
