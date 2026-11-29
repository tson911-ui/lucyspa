'use client';

// GSAP wrapper (DESIGN.md 11.5, 11.6). Components never import GSAP: they call `useMotion().run(scope, build)` and get a kit. GSAP and
// ScrollTrigger come in through one dynamic import after the first paint, and only while motion is `full`. Reduced motion, the `ls-fx`
// off switch, the staff setting and the build-time kill flag all give the final state with no tween; turning motion off while a page is
// open reverts every running tween to that state. Only transform and opacity may be animated through the kit.
import type { gsap } from 'gsap';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useSyncExternalStore } from 'react';
import { parseFxCookie } from './season-fx-core';
import { findScroller } from './scroller';
import {
  clampDurationMs,
  parseCssDurationMs,
  parseCssLengthPx,
  resolveMotionState,
  type MotionState,
  type MotionToken,
} from './motion-core';
import { readMotionEnvironment } from './reveal-core';

type GsapCore = typeof gsap;
type ScrollTriggerPlugin = typeof ScrollTrigger;
interface GsapModules {
  gsap: GsapCore;
  ScrollTrigger: ScrollTriggerPlugin;
}

/** `NEXT_PUBLIC_LS_MOTION=off` at build time: the bundler drops the dynamic import, so no GSAP chunk exists. */
export const MOTION_KILLED = process.env.NEXT_PUBLIC_LS_MOTION === 'off';

/** The attribute `MotionGate` keeps on `<html>`; the stylesheet and this wrapper both read it. */
const ATTRIBUTE = 'data-ls-motion';

/** What a component gets inside `run`. */
export interface MotionKit {
  gsap: GsapCore;
  ScrollTrigger: ScrollTriggerPlugin;
  /** The element the context is scoped to. */
  scope: Element;
  /** Inside `data-density='compact'`: durations are clamped to 200 ms. */
  compact: boolean;
  /** A duration token in seconds, clamped in the compact scope. */
  duration(token: MotionToken): number;
  /** A distance token in px (default `--ls-reveal-shift`; spacing tokens are rem, read against the root font size, so it grows with the text size). 0 when unset or under reduced motion. */
  shift(token?: string): number;
  /** The stagger step in seconds for a sibling position (`--ls-stagger`). */
  stagger(position: number): number;
  /** ScrollTrigger's scroller for this element: the phone shell's scroller, or the window. */
  scroller(): HTMLElement | Window;
  /** False when the element holds the focus of a text field: nothing is tweened under the caret. */
  canAnimate(element: Element): boolean;
}

export interface RunOptions {
  /** Called once when the build will never run (motion is off, GSAP did not load, or motion turned off first): show the final state. */
  onUnavailable?: (() => void) | undefined;
  /**
   * For a scope that belongs to a layout, not to one page (the sign-in / register card changes its URL with `history.pushState` while its own timeline runs): a pathname change does not revert the context
   * (`killMotionOnRouteChange` skips it). Leaving the scope, turning motion off and the context's own cleanup still revert it.
   */
  persist?: boolean | undefined;
}

// --------------------------------------------------------------------------------------------------------------- state

function cookieEnabled(): boolean {
  return parseFxCookie(document.cookie);
}

/** The gate's mark when it has run; before that, the same rule worked out here (without the staff setting, which only the gate knows). */
export function motionState(): MotionState {
  if (typeof document === 'undefined' || MOTION_KILLED) return 'reduced';
  const mark = document.documentElement.getAttribute(ATTRIBUTE);
  if (mark === 'full' || mark === 'reduced') return mark;
  return resolveMotionState({
    environment: readMotionEnvironment(),
    effectsEnabled: cookieEnabled(),
    staffSetting: 'on',
    killed: false,
  });
}

const stateListeners = new Set<() => void>();
let attributeObserver: MutationObserver | null = null;

function subscribeState(listener: () => void): () => void {
  stateListeners.add(listener);
  if (!attributeObserver && typeof MutationObserver !== 'undefined') {
    attributeObserver = new MutationObserver(() => stateListeners.forEach((notify) => notify()));
    attributeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [ATTRIBUTE],
    });
  }
  return () => {
    stateListeners.delete(listener);
    if (stateListeners.size === 0) {
      attributeObserver?.disconnect();
      attributeObserver = null;
    }
  };
}

// ------------------------------------------------------------------------------------------------------------ loading

interface Loader {
  load: () => Promise<GsapModules>;
  /** Waits for the first paint; replaced in tests. */
  afterFirstPaint: (callback: () => void) => void;
}

const defaultLoader: Loader = {
  // The flag is written out here, with both imports inside the branch that survives: the bundler folds the comparison, so a build
  // with the flag emits no GSAP chunk at all.
  load: () =>
    process.env.NEXT_PUBLIC_LS_MOTION === 'off'
      ? Promise.reject(new Error('motion is disabled at build time'))
      : Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([core, trigger]) => {
          core.gsap.registerPlugin(trigger.ScrollTrigger);
          return { gsap: core.gsap, ScrollTrigger: trigger.ScrollTrigger };
        }),
  afterFirstPaint: (callback) => {
    requestAnimationFrame(() => setTimeout(callback, 0));
  },
};

let loader: Loader = defaultLoader;
let loading: Promise<GsapModules | null> | null = null;
/** The modules once they have loaded: a panel that opens after that gets its tween in the same frame (before paint), never a frame late. */
let loaded: GsapModules | null = null;

/** Test seam: replaces the dynamic import and the first-paint wait. Pass nothing to restore. */
export function configureMotion(next?: Partial<Loader>): void {
  loader = { ...defaultLoader, ...next };
  loading = null;
  loaded = null;
}

function loadGsap(): Promise<GsapModules | null> {
  if (MOTION_KILLED) return Promise.resolve(null);
  loading ??= new Promise<GsapModules | null>((resolve) => {
    loader.afterFirstPaint(() => {
      loader.load().then(
        (modules) => {
          loaded = modules;
          resolve(modules);
        },
        () => {
          // The network lost the chunk: the page keeps its final state, and a later visit tries again.
          loading = null;
          resolve(null);
        },
      );
    });
  });
  return loading;
}

// ------------------------------------------------------------------------------------------------------------- kit

const COMPACT_SELECTOR = "[data-density='compact']";

/** The longest tween the compact (staff) scope allows, in seconds (Owner G5, 2026-10-16). */
const COMPACT_MAX_S = 0.2;

interface ProbeEntry {
  target: string;
  duration: number;
  ease: string;
  compact: boolean;
}
declare global {
  interface Window {
    /** Set by the test driver only (scripts/uxui-capture.py): every tween created through the kit is recorded in __lsMotionLog. */
    __lsMotionProbe?: boolean;
    __lsMotionLog?: ProbeEntry[];
    /** Set with the probe: how many GSAP contexts are alive right now (a page that leaks one per visit shows up as a count that only grows). */
    __lsMotionLive?: () => number;
  }
}

function describe(target: unknown): string {
  const first = Array.isArray(target) ? target[0] : target;
  if (first instanceof Element) {
    const cls =
      typeof first.className === 'string'
        ? first.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
    return first.tagName.toLowerCase() + (cls ? '.' + cls : '');
  }
  return typeof first;
}

/**
 * What a tween may change (G5, DESIGN.md 17.3: transform and opacity only) and the tween's own settings. Anything else (a width, a
 * colour, a `stagger`: no stagger, G2) is dropped from the vars, with a warning outside production, so no caller can animate layout.
 */
const ANIMATABLE = new Set([
  'x',
  'y',
  'z',
  'xPercent',
  'yPercent',
  'scale',
  'scaleX',
  'scaleY',
  'rotate',
  'rotation',
  'rotateX',
  'rotateY',
  'rotationX',
  'rotationY',
  'skewX',
  'skewY',
  'opacity',
  'autoAlpha',
  'transformOrigin',
  'transformPerspective',
  'force3D',
  'clearProps',
]);
const SETTINGS = new Set([
  'duration',
  'delay',
  'ease',
  'repeat',
  'repeatDelay',
  'yoyo',
  'paused',
  'reversed',
  'overwrite',
  'immediateRender',
  'lazy',
  'id',
  'data',
  'callbackScope',
  'inherit',
  'defaults',
  'scrollTrigger',
  'onStart',
  'onStartParams',
  'onUpdate',
  'onUpdateParams',
  'onComplete',
  'onCompleteParams',
  'onRepeat',
  'onRepeatParams',
  'onReverseComplete',
  'onReverseCompleteParams',
  'onInterrupt',
]);

/** The rejected keys of a vars object (it is cleaned in place), for the probe and the warning. */
export function cleanTweenVars(vars: unknown, compact: boolean): string[] {
  if (!vars || typeof vars !== 'object') return [];
  const v = vars as Record<string, unknown>;
  const rejected: string[] = [];
  for (const key of Object.keys(v)) {
    if (ANIMATABLE.has(key) || SETTINGS.has(key)) continue;
    rejected.push(key);
    delete v[key];
  }
  if (compact) {
    if (typeof v['duration'] === 'number') v['duration'] = Math.min(v['duration'], COMPACT_MAX_S);
    if (typeof v['delay'] === 'number') v['delay'] = Math.min(v['delay'], COMPACT_MAX_S);
  }
  if (v['defaults']) cleanTweenVars(v['defaults'], compact);
  return rejected;
}

/**
 * The GSAP handed to a component: every tween, `set`, timeline (its defaults and every child tween) and `quickTo` goes through the
 * same guard: transform and opacity only, and in the compact scope every duration and delay is clamped to 200 ms, so the staff cap is
 * enforced here, not left to each component. With the test probe on, every tween is recorded (target, duration, ease).
 */
function guarded(core: GsapCore, compact: boolean): GsapCore {
  const fix = (vars: unknown): void => {
    const rejected = cleanTweenVars(vars, compact);
    if (rejected.length > 0 && process.env.NODE_ENV !== 'production') {
      console.warn(`useMotion: only transform and opacity animate; dropped ${rejected.join(', ')}`);
    }
  };
  const record = (target: unknown, vars: unknown): void => {
    if (typeof window === 'undefined' || !window.__lsMotionProbe) return;
    const v = (vars ?? {}) as { duration?: number; ease?: unknown };
    (window.__lsMotionLog ??= []).push({
      target: describe(target),
      duration: typeof v.duration === 'number' ? v.duration : 0.5,
      ease: typeof v.ease === 'string' ? v.ease : 'default',
      compact,
    });
  };
  type Call = (...args: unknown[]) => unknown;
  // `to`, `from` and `set` take (target, vars, position?); `fromTo` takes (target, from, vars, position?): the `from` side is
  // checked for its properties too, and the timing lives in `vars`.
  const tweens = <T extends object>(object: T): T =>
    new Proxy(object, {
      get(host, key, receiver) {
        const value = Reflect.get(host, key, receiver) as unknown;
        if (typeof value !== 'function') return value;
        const call = value as Call;
        // A timeline's methods return the timeline for chaining (`tl.to(...).to(...)`): hand back the guarded one.
        const chain = (result: unknown) => (result === host ? receiver : result);
        if (key === 'to' || key === 'from' || key === 'set') {
          return (target: unknown, vars: unknown, ...rest: unknown[]) => {
            fix(vars);
            if (key !== 'set') record(target, vars);
            return chain(call.call(host, target, vars, ...rest));
          };
        }
        if (key === 'fromTo') {
          return (target: unknown, from: unknown, vars: unknown, ...rest: unknown[]) => {
            fix(from);
            fix(vars);
            record(target, vars);
            return chain(call.call(host, target, from, vars, ...rest));
          };
        }
        if (key === 'timeline') {
          // A timeline's defaults are clamped and every child tween added to it goes through the same guard.
          return (vars?: unknown) => tweens(call.call(host, (fix(vars), vars)) as object);
        }
        if (key === 'quickTo') {
          return (target: unknown, property: unknown, vars?: unknown) => {
            if (typeof property === 'string' && !ANIMATABLE.has(property)) {
              throw new Error(
                `useMotion: quickTo may only drive transform or opacity, not ${property}`,
              );
            }
            fix(vars);
            return call.call(host, target, property, vars);
          };
        }
        // Every other method runs on the real object, never on this proxy: GSAP unlinks a timeline from its parent by identity, so `kill()` with the proxy as `this` left the timeline in the global
        // list (found 2026-10-26: a menu reopened in the middle of its closing froze, because the killed timeline kept the ticker's list out of order).
        return (...args: unknown[]) => chain(call.apply(host, args));
      },
    });
  return tweens(core);
}

/** Every live context, so a route change can stop all of them at once (G4). */
const liveContexts = new Set<{ revert: () => void }>();
let routeListening = false;
/** Called by the layouts' route tracker on every pathname change: every running tween is killed and its inline styles put back. */
export function killMotionOnRouteChange(): void {
  for (const context of liveContexts) context.revert();
  liveContexts.clear();
}

function makeKit(modules: GsapModules, scope: Element): MotionKit {
  const compact = scope.closest(COMPACT_SELECTOR) !== null;
  const read = (name: string): string => getComputedStyle(scope).getPropertyValue(name);
  return {
    ...modules,
    gsap: guarded(modules.gsap, compact),
    scope,
    compact,
    duration: (token) =>
      clampDurationMs(parseCssDurationMs(read(`--ls-dur-${token}`)), compact) / 1000,
    shift: (token = '--ls-reveal-shift') =>
      parseCssLengthPx(
        read(token),
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
      ),
    stagger: (position) =>
      (parseCssDurationMs(read('--ls-stagger')) * Math.max(0, position)) / 1000,
    scroller: () => findScroller(scope) ?? window,
    canAnimate: (element) => {
      const active = document.activeElement;
      if (!active || !element.contains(active)) return true;
      return !(
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active as HTMLElement).isContentEditable
      );
    },
  };
}

/**
 * Runs `build` inside a GSAP context scoped to `scope`, once GSAP has loaded and only while motion is `full`. Returns the cleanup:
 * it kills the tweens and triggers of this scope and puts back the inline styles they set. Motion turning off reverts the same way.
 */
export function runMotion(
  scope: Element,
  build: (kit: MotionKit) => void,
  options: RunOptions = {},
): () => void {
  let stopped = false;
  let context: ReturnType<GsapCore['context']> | null = null;
  let unavailable = options.onUnavailable;
  const giveUp = () => {
    const callback = unavailable;
    unavailable = undefined;
    callback?.();
  };
  if (motionState() !== 'full') {
    giveUp();
    return () => {};
  }
  const unsubscribe = subscribeState(() => {
    if (motionState() === 'full' || stopped) return;
    if (context) liveContexts.delete(context);
    context?.revert();
    context = null;
    giveUp();
  });
  void loadGsap().then((modules) => {
    if (stopped) return;
    if (!modules || motionState() !== 'full') {
      giveUp();
      return;
    }
    context = modules.gsap.context(() => build(makeKit(modules, scope)), scope);
    if (!options.persist) liveContexts.add(context);
    if (typeof window !== 'undefined' && window.__lsMotionProbe) {
      window.__lsMotionLive = () => liveContexts.size;
    }
    if (!routeListening && typeof window !== 'undefined') {
      routeListening = true;
      window.addEventListener('ls:route', killMotionOnRouteChange);
    }
  });
  return () => {
    stopped = true;
    unsubscribe();
    if (context) liveContexts.delete(context);
    context?.revert();
    context = null;
  };
}

// ------------------------------------------------------------------------------------------------------ back and forward

/** When the visitor last moved through the history (Back or Forward): a page that mounts right after is being RESTORED, its scroll position comes back and what was on screen must still be on screen. */
let traversedAt = Number.NEGATIVE_INFINITY;
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    traversedAt = performance.now();
  });
}

/**
 * Whether this page was just reached through Back or Forward, or by reloading: the router (or the browser) restores the scroll position about when the page mounts, so a block that is below the fold at that
 * moment may be on screen a moment later. A reveal never puts a block back then (traced 2026-10-26: a list reached with Back showed its first row as a blank hole for 100 ms before it faded in). The listener
 * sits here, in the module every customer page loads first, so it is never installed after the event.
 */
export function justTraversed(windowMs = 3000): boolean {
  if (typeof window === 'undefined') return false;
  if (performance.now() - traversedAt < windowMs) return true;
  const entry = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  return (
    entry !== undefined &&
    (entry.type === 'back_forward' || entry.type === 'reload') &&
    performance.now() < windowMs + 2000
  );
}

// ------------------------------------------------------------------------------------------------------ warm and presence

/**
 * Starts loading GSAP while the browser is idle (the customer pages call it once): a menu or a group that is used later finds it loaded and tweens in the same frame, before paint. It never delays the
 * first paint (the loader itself waits for it) and does nothing while motion is off.
 */
export function warmMotion(): void {
  if (typeof window === 'undefined' || MOTION_KILLED || motionState() !== 'full') return;
  const start = () => void loadGsap();
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(start, { timeout: 2000 });
  } else {
    window.setTimeout(start, 600);
  }
}

/** One surface of a panel and the state it comes from and goes back to. */
export interface PresenceTarget {
  element: HTMLElement;
  from: { opacity?: number; x?: number; y?: number; scale?: number };
}

export interface PresenceOptions {
  /** The frames that fade (and may rise and scale): a menu's panel; a dialog's backdrop and card. */
  targets: readonly PresenceTarget[];
  /** Rows inside the surface that follow the frame a moment later (the entries of a menu): a short rise and fade, one stagger step apart. */
  items?: readonly HTMLElement[] | undefined;
  /** Seconds of the opening and of the closing (the closing is the shorter). */
  inSeconds: number;
  outSeconds: number;
  /** How far an entry rises, in px. */
  itemShift?: number | undefined;
  /** The stagger step in seconds (read once, with the other tokens, outside the click that opens the panel). */
  stepSeconds?: number | undefined;
}

/** A panel's coming and going, driven by GSAP and reversible: whatever state it is in, the next call goes on from there. */
export interface Presence {
  show(): void;
  /** Closes, then calls `done` once, unless `show` was called again first. */
  hide(done: () => void): void;
  /** Stops and puts the inline styles back; with `keepFinal` it only stops, so a closed panel stays at its closed look until the caller removes it (restoring first showed it whole for one frame). */
  kill(keepFinal?: boolean): void;
}

/**
 * Presence for a floating panel or a modal surface (menus, dropdowns, selects, dialogs): the frame fades and settles from a small offset, the entries follow one stagger step apart, and closing is the shorter
 * mirror. Every call kills the running tween and starts the next one from the values the elements have at that moment, so opening in the middle of a closing (or the reverse) never jumps. Returns null
 * when GSAP has not loaded yet or motion is off: the caller then shows or hides at once (its stylesheet's own entry animation, which is zero under reduced motion, still plays). Transform and opacity only.
 */
export function presenceReady(): boolean {
  return loaded !== null && motionState() === 'full';
}

export function createPresence(options: PresenceOptions): Presence | null {
  const modules = loaded;
  if (!modules || motionState() !== 'full' || options.targets.length === 0) return null;
  const g = guarded(modules.gsap, false);
  const items = [...(options.items ?? [])];
  const itemShift = options.itemShift ?? 4;
  const step = options.stepSeconds ?? 0;
  const everything = [...options.targets.map((target) => target.element), ...items];
  const rest = () => {
    g.set(everything, { clearProps: 'opacity,transform' });
  };
  for (const { element, from } of options.targets) {
    g.set(element, {
      opacity: from.opacity ?? 1,
      x: from.x ?? 0,
      y: from.y ?? 0,
      scale: from.scale ?? 1,
    });
  }
  if (items.length > 0) g.set(items, { opacity: 0, y: itemShift });
  let current: ReturnType<GsapCore['timeline']> | null = null;
  return {
    show() {
      current?.kill();
      const timeline = g.timeline({ onComplete: rest });
      for (const { element } of options.targets) {
        timeline.to(
          element,
          { opacity: 1, x: 0, y: 0, scale: 1, duration: options.inSeconds, ease: 'power3.out' },
          0,
        );
      }
      items.forEach((element, index) => {
        timeline.to(
          element,
          { opacity: 1, y: 0, duration: options.inSeconds, ease: 'power3.out' },
          options.inSeconds * 0.3 + step * Math.min(index, 5),
        );
      });
      current = timeline;
    },
    hide(done) {
      current?.kill();
      const timeline = g.timeline({ onComplete: done });
      for (const { element, from } of options.targets) {
        timeline.to(
          element,
          {
            opacity: from.opacity ?? 1,
            x: from.x ?? 0,
            y: from.y ?? 0,
            scale: from.scale ?? 1,
            duration: options.outSeconds,
            ease: 'power1.in',
          },
          0,
        );
      }
      for (const element of items) {
        timeline.to(
          element,
          { opacity: 0, y: itemShift, duration: options.outSeconds * 0.6, ease: 'power1.in' },
          0,
        );
      }
      current = timeline;
    },
    kill(keepFinal = false) {
      current?.kill();
      current = null;
      if (!keepFinal) rest();
    },
  };
}

export interface MotionControls {
  /** True while tweens may run (reactive; false on the server and before the gate has run). */
  enabled: boolean;
  run: typeof runMotion;
}

/** What components use: `const motion = useMotion(); useEffect(() => motion.run(element, build), [...])`. */
export function useMotion(): MotionControls {
  const enabled = useSyncExternalStore(
    subscribeState,
    () => motionState() === 'full',
    () => false,
  );
  return { enabled, run: runMotion };
}
