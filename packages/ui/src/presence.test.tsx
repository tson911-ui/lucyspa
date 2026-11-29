import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { installDom } from './dom-harness';

// Presence of the public site's panels (presence.ts, motion.ts `createPresence`; Owner, 2026-10-26, motion system): reversible from the current state, the staff screens untouched, no tween while motion is off.
const dom = installDom();
const { window } = dom;
after(() => window.close());
const motion = await import('./motion');
const presence = await import('./presence');

/** A GSAP stand-in that records which object each call ran on and every property it was asked to set. */
function fakeGsap() {
  const log = { sets: [] as unknown[], timelines: [] as FakeTimeline[] };
  interface FakeTimeline {
    tos: { target: unknown; vars: Record<string, unknown>; at: unknown }[];
    killed: number;
    killedOn: unknown[];
    onComplete: (() => void) | undefined;
    to: (target: unknown, vars: Record<string, unknown>, at?: unknown) => FakeTimeline;
    kill: () => void;
  }
  const gsap = {
    context: (build: () => void) => {
      build();
      return { revert: () => undefined };
    },
    set: (target: unknown, vars: unknown) => void log.sets.push([target, vars]),
    timeline: (vars?: { onComplete?: () => void }) => {
      const timeline: FakeTimeline = {
        tos: [],
        killed: 0,
        killedOn: [],
        onComplete: vars?.onComplete,
        to(target, tweenVars, at) {
          timeline.tos.push({ target, vars: tweenVars, at });
          return timeline;
        },
        kill() {
          timeline.killed += 1;
          timeline.killedOn.push(this);
        },
      };
      log.timelines.push(timeline);
      return timeline;
    },
  };
  return { gsap, log };
}

async function load(gsap: unknown) {
  motion.configureMotion({
    load: async () => ({ gsap, ScrollTrigger: {} }) as never,
    afterFirstPaint: (callback) => callback(),
  });
  window.document.documentElement.dataset['lsMotion'] = 'full';
  const stop = motion.runMotion(window.document.body, () => undefined);
  await new Promise((resolve) => setTimeout(resolve, 5));
  stop();
}

test('presence: nothing before GSAP has loaded, nothing while motion is off', async () => {
  motion.configureMotion();
  window.document.documentElement.dataset['lsMotion'] = 'full';
  const panel = window.document.createElement('div') as unknown as HTMLElement;
  window.document.body.appendChild(panel as unknown as Node);
  assert.equal(
    motion.createPresence({
      targets: [{ element: panel, from: { opacity: 0 } }],
      inSeconds: 0.2,
      outSeconds: 0.14,
    }),
    null,
    'GSAP is not loaded: the caller shows the panel at once',
  );
  const { gsap } = fakeGsap();
  await load(gsap);
  window.document.documentElement.dataset['lsMotion'] = 'reduced';
  assert.equal(
    motion.createPresence({
      targets: [{ element: panel, from: { opacity: 0 } }],
      inSeconds: 0.2,
      outSeconds: 0.14,
    }),
    null,
    'reduced motion: no tween at all',
  );
  motion.configureMotion();
});

test('presence: closing and opening again each kill the running timeline on the real object and go on from the current values', async () => {
  const { gsap, log } = fakeGsap();
  await load(gsap);
  const panel = window.document.createElement('div') as unknown as HTMLElement;
  const row = window.document.createElement('button') as unknown as HTMLElement;
  window.document.body.appendChild(panel as unknown as Node);
  const made = motion.createPresence({
    targets: [{ element: panel, from: { opacity: 0, y: -4, scale: 0.94 } }],
    items: [row],
    inSeconds: 0.18,
    outSeconds: 0.12,
  });
  assert.ok(made, 'GSAP is loaded and motion is full');
  // The panel starts in its closed state before the first paint.
  // (the sideways offset is part of a surface's closed state since the phone menu slides from the left: 0 for a panel that only rises)
  assert.deepEqual(log.sets[0], [panel, { opacity: 0, x: 0, y: -4, scale: 0.94 }]);
  assert.deepEqual(log.sets[1], [[row], { opacity: 0, y: 4 }]);
  made.show();
  const opening = log.timelines[0]!;
  assert.deepEqual(opening.tos[0]!.vars['opacity'], 1);
  assert.equal(opening.tos[1]!.target, row, 'the entry follows the frame');
  assert.ok((opening.tos[1]!.at as number) > 0, 'a moment after it');
  let closed = 0;
  made.hide(() => (closed += 1));
  const closing = log.timelines[1]!;
  assert.equal(opening.killed, 1, 'closing stops the opening where it is');
  assert.equal(
    opening.killedOn[0],
    opening,
    'kill runs on the timeline itself, not on a proxy of it',
  );
  assert.equal(closing.tos[0]!.vars['opacity'], 0);
  assert.equal(closing.tos[0]!.vars['scale'], 0.94);
  made.show();
  assert.equal(closing.killed, 1, 'opening again stops the closing where it is');
  assert.equal(closing.killedOn[0], closing);
  assert.equal(closed, 0, 'a closing that was reversed never calls done');
  made.hide(() => (closed += 1));
  log.timelines[3]!.onComplete?.();
  assert.equal(closed, 1);
  // After a finished closing the panel is about to be removed: killing it with `keepFinal` must not put the inline styles back (restoring them showed the closed panel whole for the frame before it left).
  const setsBefore = log.sets.length;
  made.kill(true);
  assert.equal(log.sets.length, setsBefore, 'keepFinal restores nothing');
  made.kill();
  assert.ok(log.sets.length > setsBefore, 'a plain kill puts the inline styles back');
  motion.configureMotion();
});

test('presence: only the public site takes part; the staff screens keep the stylesheet', () => {
  const site = window.document.createElement('div');
  site.className = 'ls-site';
  site.innerHTML = '<div id="a"></div>';
  const staff = window.document.createElement('div');
  staff.innerHTML = '<div id="b"></div>';
  window.document.body.append(site, staff);
  assert.equal(presence.inCustomerSite(site.querySelector('#a') as unknown as Element), true);
  assert.equal(presence.inCustomerSite(staff.querySelector('#b') as unknown as Element), false);
});
