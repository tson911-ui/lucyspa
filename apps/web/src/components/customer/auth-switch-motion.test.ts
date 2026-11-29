import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// New (Owner, 2026-10-30, third order): the motion of the sign-in / register card. jsdom has no GSAP ticker and no layout, so the unit test pins the design (one paused timeline that plays forward and reverses, only
// the properties the wrapper allows, the words changing at the middle in either direction, a persistent context); the browser proof is `.local/v2/ow40/auth-probe.py` (both directions, a reversal, frames).
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const motion = strip(readFileSync(new URL('auth-switch-motion.ts', import.meta.url), 'utf8'));
const screen = strip(readFileSync(new URL('screens/auth.tsx', import.meta.url), 'utf8'));

test('one paused timeline: forward goes to registration, reverse comes back from wherever the playhead is; both ends report where it settled', () => {
  assert.match(motion, /gsap\.timeline\(\{ paused: true/);
  assert.equal(motion.match(/gsap\.timeline\(/g)?.length, 1);
  assert.match(motion, /if \(toEnd\) tl\.play\(\);\s*else tl\.reverse\(\);/);
  assert.match(motion, /eventCallback\('onComplete', \(\) => \{\s*hooks\.onSettled\('register'\);/);
  assert.match(
    motion,
    /eventCallback\('onReverseComplete', \(\) => \{\s*hooks\.onSettled\('login'\);/,
  );
  // The layout is looked at again once the motion has ended, and at rest when the window or the text size changes.
  assert.match(motion, /queueMicrotask\(refresh\)/);
  assert.match(motion, /addEventListener\('resize', refresh\)/);
  assert.match(motion, /attributeFilter: \['data-text-large'\]/);
  // A press when the playhead is already at the target does not wait for an event that will not come.
  assert.match(
    motion,
    /tl\.progress\(\) === 1\) \|\| \(!toEnd && tl\.progress\(\) === 0\)\) \{\s*hooks\.onSettled\(target\);/,
  );
});

test('only what the wrapper moves: transform (x, y, xPercent) and opacity; no border, height, display or visibility', () => {
  const properties = new Set(
    [
      ...motion.matchAll(
        /\b(xPercent|x|y|opacity|borderRadius|height|width|display|visibility|clipPath|scale)\s*:/g,
      ),
    ].map((match) => match[1]),
  );
  assert.deepEqual([...properties].sort(), ['opacity', 'x', 'xPercent', 'y']);
});

test('both forms travel to the left: nothing waits to the right of its place (a waiting form there widened the scrollable area of the card and the DOM audit read it as content wider than its box)', () => {
  assert.match(motion, /t\.login,\s*\{ x: 0, opacity: 1 \},\s*\{ x: -shift, opacity: 0,/);
  assert.match(motion, /t\.register,\s*\{ x: -shift, opacity: 0 \},\s*\{ x: 0, opacity: 1,/);
  assert.doesNotMatch(motion, /x: shift\b/);
});

test('the panel words change at the middle of the motion, whichever way it runs (the call reads the direction), while they are not visible', () => {
  assert.match(
    motion,
    /tl\.call\(\(\) => hooks\.onCopy\(tl\.reversed\(\) \? 'login' : 'register'\), \[\], D \* 0\.4\)/,
  );
  // They fade out before the middle and in after it.
  // Migration (Owner, 2026-10-30, the switch link under the submit): the line under the form travels with its form, so only the panel's words (`words`) change here.
  assert.match(motion, /const words = t\.copy;/);
  assert.doesNotMatch(motion, /ls-sw-alt/);
  assert.match(motion, /tl\.to\(words, \{ opacity: 0,/);
  assert.match(motion, /immediateRender: false/);
});

// Migration (Owner, 2026-10-30, the order of the reference picture): the curved layers are gone, so the timeline has no background tweens: the panel is one flat block that slides, driven only on the horizontal layout.
test('the panel is one flat block: no curved background is built, tweened or cleared, and the panel slides only on the horizontal layout', () => {
  assert.doesNotMatch(motion, /ls-sw-bg|data-curve|t\.left|t\.right/);
  assert.match(motion, /if \(axis === 'x'\)/);
  assert.match(motion, /xPercent: -panelTravelPercent\(panelShare\(\)\)/);
});

test('the card runs through the wrapper as a persistent context (the address it writes is not a page change), and the address is written with pushState after marking it in place', () => {
  assert.match(screen, /persist: true/);
  assert.match(
    screen,
    /markInPlaceNavigation\(\);\s*window\.history\.pushState\(null, '', authModeHref\(base, target, search\)\)/,
  );
  assert.match(screen, /usePathname\(\)/);
  assert.match(screen, /authModeFromPath\(pathname, initial\)/);
  // The outgoing form stays until the motion has ended: both are drawn while the card is busy.
  assert.match(screen, /authMounted\(mode, busy\)/);
  assert.match(screen, /const busy = mode !== settled \|\| running;/);
  // Neither form is interactive while the card moves, and the one that is not the mode's is hidden from assistive technology.
  assert.match(screen, /inert=\{busy \|\| mode !== page\}/);
  assert.match(screen, /aria-hidden=\{mode === page \? undefined : true\}/);
});

// The card's height animation read `parseFloat('.72s')` (0.72 ms: a jump in one frame, found by sampling every frame on 2026-10-30, fourth order of the day); the token is read as a CSS time.
test('the card height animation reads the duration token as a CSS time (the browser serialises 720ms as .72s)', () => {
  assert.match(
    screen,
    /parseCssDurationMs\(\s*getComputedStyle\(card\)\.getPropertyValue\('--ls-dur-auth-switch'\)/,
  );
  assert.doesNotMatch(screen, /parseFloat\(getComputedStyle\(card\)[^)]*--ls-dur-auth-switch/);
});

test('the height the next change starts from is read after the held height is dropped (the order of the two layout effects), and a press in the middle starts from the height read before the cancel', () => {
  const dropped = screen.indexOf('}, [busy]);');
  const measured = screen.indexOf('lastHeight.current = card.getBoundingClientRect().height');
  assert.ok(dropped > 0 && measured > dropped);
  const from = screen.indexOf('const from = heightAnimation.current');
  const cancel = screen.indexOf('heightAnimation.current?.cancel();');
  assert.ok(from > 0 && cancel > from);
});

// Migration (Owner, 2026-10-30, sixth pasted message): the list of account benefits under the sign-in card moved to the home page (`HomePerks`); the card's height animation no longer opens and closes a second block, so nothing under the card runs with it.
test('the sign-in screen draws and animates no benefits list under the card', () => {
  assert.doesNotMatch(screen, /LoginMore|moreAnimation|moreState|ls-au-more|benefitsTitle/);
});

// The panel's words change at 40 % of the motion; where the panel is in the flow they may take another number of lines, so the running height animation is aimed again at the height the card will really have (a 30 px step at the end on a phone otherwise).
test('the height animation is aimed again when the words change, from the height it has now over what is left of it', () => {
  assert.match(screen, /const heightTarget = useRef\(0\)/);
  assert.match(screen, /heightTarget\.current = to;/);
  // (the comments are stripped from `screen`: the slice starts at the effect's first statement)
  const retarget = screen.slice(screen.indexOf('const running = heightAnimation.current;'));
  assert.match(retarget, /getComputedTiming\(\)\.endTime/);
  assert.match(retarget, /\}, \[copyMode\]\);/);
});

test('the unsaved-entries guard follows the form that is shown: a form on its way out no longer asks', () => {
  assert.match(screen, /useUnsavedGuard\(dirty && active, t\.auth\.leaveRegister\)/);
});
