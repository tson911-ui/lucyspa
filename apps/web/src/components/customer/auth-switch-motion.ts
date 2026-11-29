import type { MotionKit } from '@lucy-spa/ui';
import {
  authAxis,
  authProgress,
  panelTravelPercent,
  type AuthMode,
} from '../../lib/customer/auth-switch-core';

/**
 * The motion of the sign-in / register card (Owner, 2026-10-30, third order; DESIGN.md 18.5.1 "Thirteenth order"). One paused timeline whose progress 0 is the sign-in side (forms on the left, the panel on the
 * right) and 1 is the registration side; `play()` goes to registration and `reverse()` comes back, so a press in the middle continues from where the playhead stands and both directions are the same motion run
 * the other way. It goes through the one wrapper (`MotionKit`), so it only moves transform and opacity:
 *  - the panel slides across the card (`xPercent`); the edge that faces the forms has a large curve, drawn by two backgrounds of the panel (curved on the left, curved on the right) that change places by opacity,
 *    one fading in while the other is still there, so the colour is one mass and the curve melts into the flat edge and forms again on the other side (a corner radius is not a property the wrapper moves);
 *  - the form that leaves drifts a little to the left and fades before the panel reaches it, the form that arrives comes from the left too (from the side the panel came from) and fades in after the panel has passed;
 *    both offsets are to the left on purpose: a form kept waiting to the right of its place would widen the card's scrollable area (the DOM audit reads it as content wider than its box);
 *  - the panel's words fade out, change at the middle of the motion (while they are not visible) and fade in.
 * Below 1024 px (or at a large text size) the panel stays above the forms: only the forms and the words move. The stylesheet decides which (`--ls-sw-axis` on the card).
 */
export interface AuthSwitchHooks {
  /** The words the panel shows: called at the middle of the motion, whichever way it runs. */
  onCopy(mode: AuthMode): void;
  /** The motion ended at the side of `mode`; a reversal ends where it started. */
  onSettled(mode: AuthMode): void;
}

export interface AuthSwitchController {
  /** Run to `target` from wherever the playhead is. */
  go(target: AuthMode): void;
  /** How long the motion to `target` has left from where the playhead stands, in milliseconds (the whole of it from a rest, less after a press in the middle of one). */
  remaining(target: AuthMode): number;
  destroy(): void;
}

const q = <T extends Element>(root: Element, selector: string): T | null =>
  root.querySelector<T>(selector);

export function buildAuthSwitch(
  kit: MotionKit,
  card: HTMLElement,
  start: AuthMode,
  hooks: AuthSwitchHooks,
): AuthSwitchController {
  const { gsap } = kit;
  const D = kit.duration('auth-switch');
  const shift = kit.shift('--ls-sw-shift');
  let axis: 'x' | 'y' = 'y';
  let timeline: ReturnType<typeof gsap.timeline> | null = null;
  let destroyed = false;

  const readAxis = (): 'x' | 'y' =>
    authAxis(getComputedStyle(card).getPropertyValue('--ls-sw-axis'));

  const targets = () => ({
    panel: q<HTMLElement>(card, '.ls-sw-panel'),
    copy: q<HTMLElement>(card, '.ls-sw-copy'),
    login: q<HTMLElement>(card, '.ls-sw-page[data-page="login"]'),
    register: q<HTMLElement>(card, '.ls-sw-page[data-page="register"]'),
  });

  /** The percent of the card the panel takes, from the token (a plain number). */
  const panelShare = (): number =>
    Number.parseFloat(getComputedStyle(card).getPropertyValue('--ls-sw-panel')) || 0;

  const clear = () => {
    const t = targets();
    const all = [t.panel, t.copy, t.login, t.register].filter(
      (element): element is HTMLElement => element !== null,
    );
    if (all.length > 0) gsap.set(all, { clearProps: 'transform,opacity' });
  };

  const build = (at: AuthMode) => {
    timeline?.kill();
    clear();
    axis = readAxis();
    const t = targets();
    if (!t.login || !t.register || !t.panel || !t.copy) {
      timeline = null;
      return;
    }
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.inOut' } });
    if (axis === 'x') {
      tl.fromTo(
        t.panel,
        { xPercent: 0 },
        { xPercent: -panelTravelPercent(panelShare()), duration: D },
        0,
      );
    }
    tl.fromTo(
      t.login,
      { x: 0, opacity: 1 },
      { x: -shift, opacity: 0, duration: D * 0.45, ease: 'power2.in' },
      0,
    );
    tl.fromTo(
      t.register,
      { x: -shift, opacity: 0 },
      { x: 0, opacity: 1, duration: D * 0.5, ease: 'power2.out' },
      D * 0.45,
    );
    // The line under each form ("Chưa có tài khoản? Đăng ký") belongs to its form (Owner, 2026-10-30) and travels with it: only the panel's words change here.
    const words = t.copy;
    tl.to(words, { opacity: 0, y: -shift / 4, duration: D * 0.22, ease: 'power1.in' }, D * 0.1);
    tl.call(() => hooks.onCopy(tl.reversed() ? 'login' : 'register'), [], D * 0.4);
    tl.fromTo(
      words,
      { opacity: 0, y: shift / 4 },
      { opacity: 1, y: 0, duration: D * 0.3, ease: 'power1.out', immediateRender: false },
      D * 0.46,
    );
    tl.eventCallback('onComplete', () => {
      hooks.onSettled('register');
      queueMicrotask(refresh);
    });
    tl.eventCallback('onReverseComplete', () => {
      hooks.onSettled('login');
      queueMicrotask(refresh);
    });
    tl.progress(authProgress(at)).pause();
    timeline = tl;
  };

  /**
   * The layout can change while the card rests (the window crosses 1024 px, the text size changes): a timeline built for the other layout would leave the panel translated off the card, so it is built again for
   * the layout it is in now, at the side it rests on. A change in the middle of a motion waits for it to end.
   */
  const refresh = () => {
    if (destroyed || !timeline || timeline.isActive()) return;
    if (readAxis() !== axis) build(timeline.progress() >= 0.5 ? 'register' : 'login');
  };
  window.addEventListener('resize', refresh);
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-text-large'],
  });

  card.setAttribute('data-sw-js', '');
  build(start);

  return {
    remaining(target) {
      if (!timeline) return 0;
      const left = target === 'register' ? 1 - timeline.progress() : timeline.progress();
      return Math.max(0, left * D * 1000);
    },
    go(target) {
      if (destroyed) return;
      const toEnd = target === 'register';
      // A timeline that is not moving is rebuilt when the layout changed under it (a resize across 1024 px, a text size).
      if (timeline && !timeline.isActive() && readAxis() !== axis) {
        build(timeline.progress() >= 0.5 ? 'register' : 'login');
      }
      const tl = timeline;
      if (!tl) {
        hooks.onSettled(target);
        return;
      }
      if ((toEnd && tl.progress() === 1) || (!toEnd && tl.progress() === 0)) {
        hooks.onSettled(target);
        return;
      }
      if (toEnd) tl.play();
      else tl.reverse();
    },
    destroy() {
      destroyed = true;
      window.removeEventListener('resize', refresh);
      observer.disconnect();
      timeline?.kill();
      timeline = null;
      card.removeAttribute('data-sw-js');
    },
  };
}
