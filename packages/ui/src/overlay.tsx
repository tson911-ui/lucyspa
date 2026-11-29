'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { IconButton } from './button';
import { cx } from './cx';
import { FormSectionLevelProvider } from './heading-level';
import { trapTarget } from './menu-core';
import { inertBackground } from './modal-inert';
import type { Presence } from './motion';
import { inCustomerSite, modalPresence, PRESENCE_ATTRIBUTE } from './presence';
import { lockScroll } from './scroll-lock';
import { PromoCard, type PromoContent, type PromoLink } from './promo';

// Modal surfaces (docs/UXUI_REDESIGN_DESIGN.md 9.5): focus is trapped, Escape and a press on the
// backdrop close unless the surface is busy, and focus returns to what opened it.

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.getAttribute('aria-hidden') !== 'true' && element.offsetParent !== null,
  );
}

/** The panels of the modals that are open, the last one on top: only that one takes back a lost focus or answers an Escape typed outside it. */
const openPanels: HTMLElement[] = [];

/** Shared modal behaviour: initial focus, focus restore, scroll lock, Tab trap and Escape. */
export function useModal({
  open,
  busy,
  onClose,
  initialFocus,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  initialFocus?: RefObject<HTMLElement | null> | undefined;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const latest = useRef({ busy, onClose });
  latest.current = { busy, onClose };

  // Everything in one layout effect, so the page behind is locked and the focus is in the modal in the very commit that opens it (before the first paint, while the fade has barely begun), and the focus is
  // back on the opener, the background free, in the commit that closes it. On the customer site the page behind is `inert` (modal-inert.ts); the staff screens keep their trap and scroll lock only.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const backdrop = panel?.parentElement ?? null;
    const freeBackground = backdrop && inCustomerSite(backdrop) ? inertBackground(backdrop) : null;
    const unlock = lockScroll();
    const target = initialFocus?.current ?? (panel ? focusables(panel)[0] : null) ?? panel;
    target?.focus({ preventScroll: true });
    // A press that lands outside the panel in the first frames of the opening (the backdrop is still fading in and the page behind answers the hit test) or on a dead part of the screen takes the focus to the
    // body: Escape would then reach nothing and the dialog would stay open. The topmost modal takes the focus back, and an Escape typed while the focus is elsewhere still closes it.
    if (panel) openPanels.push(panel);
    const isTop = () => openPanels[openPanels.length - 1] === panel;
    const regain = (event: FocusEvent) => {
      if (event.relatedTarget || !isTop()) return;
      window.setTimeout(() => {
        const active = document.activeElement;
        if (panel?.isConnected && isTop() && (!active || active === document.body)) {
          panel.focus({ preventScroll: true });
        }
      }, 0);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !isTop()) return;
      if (event.target instanceof Node && panel?.contains(event.target)) return;
      if (!latest.current.busy) latest.current.onClose();
    };
    panel?.addEventListener('focusout', regain);
    document.addEventListener('keydown', escape);
    return () => {
      panel?.removeEventListener('focusout', regain);
      document.removeEventListener('keydown', escape);
      const at = panel ? openPanels.lastIndexOf(panel) : -1;
      if (at >= 0) openPanels.splice(at, 1);
      unlock();
      freeBackground?.();
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
    // Focus is placed once per opening; later prop changes must not steal it.
  }, [open]);

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      if (!busy) onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const elements = focusables(panel);
    if (elements.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const index = elements.indexOf(document.activeElement as HTMLElement);
    const next = trapTarget(index, elements.length, event.shiftKey);
    if (next !== null) {
      event.preventDefault();
      elements[next]?.focus();
    }
  }

  function onBackdropMouseDown(event: { target: EventTarget; currentTarget: EventTarget }) {
    if (event.target === event.currentTarget && !busy) onClose();
  }

  return { panelRef, onKeyDown, onBackdropMouseDown };
}

/**
 * On the public site a modal comes and goes through a reversible GSAP presence (presence.ts): the backdrop and the card fade and settle on opening, and closing is the shorter mirror while the dialog is
 * already inert (the page behind answers at once; focus has already gone back to the opener). Returns whether the dialog is still drawn. Anywhere else (the staff screens, GSAP not loaded yet, motion off)
 * it is drawn exactly while `open` is true, as before.
 */
export function useModalPresence(
  open: boolean,
  backdropRef: RefObject<HTMLElement | null>,
  cardRef: RefObject<HTMLElement | null>,
  build: (backdrop: HTMLElement, card: HTMLElement) => Presence | null = modalPresence,
): boolean {
  const [drawn, setDrawn] = useState(open);
  if (open && !drawn) setDrawn(true);
  const presence = useRef<Presence | null>(null);
  useLayoutEffect(() => {
    const backdrop = backdropRef.current;
    const card = cardRef.current;
    if (!backdrop || !card || !inCustomerSite(backdrop)) {
      if (!open && drawn) setDrawn(false);
      return undefined;
    }
    if (open) {
      presence.current ??= build(backdrop, card);
      if (presence.current) {
        backdrop.setAttribute(PRESENCE_ATTRIBUTE, 'gsap');
        presence.current.show();
      }
    } else if (presence.current) {
      const current = presence.current;
      current.hide(() => {
        if (presence.current !== current) return;
        current.kill(true);
        presence.current = null;
        setDrawn(false);
      });
    } else if (drawn) {
      setDrawn(false);
    }
    return undefined;
  }, [open, drawn, backdropRef, cardRef, build]);
  useLayoutEffect(
    () => () => {
      presence.current?.kill();
      presence.current = null;
    },
    [],
  );
  return drawn;
}

export type DialogSize = 'sm' | 'md' | 'lg';

/**
 * Modal dialog. Bottom sheet on a phone for `sm` and `md`. Mount it only while it is needed or
 * drive it with `open`; nothing renders when closed.
 */
export function Dialog({
  open = true,
  onClose,
  title,
  description,
  size = 'md',
  role = 'dialog',
  busy = false,
  suspended = false,
  closeLabel,
  initialFocus,
  footer,
  children,
  className,
}: {
  open?: boolean | undefined;
  onClose: () => void;
  title: string;
  description?: string | undefined;
  size?: DialogSize | undefined;
  /** `alertdialog` for confirmations that interrupt the user. */
  role?: 'dialog' | 'alertdialog' | undefined;
  /** While busy, Escape, the backdrop and the close button do nothing. */
  busy?: boolean | undefined;
  /**
   * Another modal is asking something over this one (the discard prompt of a form): the v2 look hides this surface until the question
   * is answered, so two modals are never on the screen at once (DESIGN.md H13). Focus and the form stay where they are.
   */
  suspended?: boolean | undefined;
  /** Accessible name of the close button. Omit to draw no close button (confirmations). */
  closeLabel?: string | undefined;
  /** Element to focus first; defaults to the first focusable element. */
  initialFocus?: RefObject<HTMLElement | null> | undefined;
  footer?: ReactNode | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const { panelRef, onKeyDown, onBackdropMouseDown } = useModal({
    open,
    busy,
    onClose,
    initialFocus,
  });
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const drawn = useModalPresence(open, backdropRef, panelRef);
  if (!drawn) return null;
  return (
    <div
      ref={backdropRef}
      className="ls-backdrop"
      data-suspended={suspended || undefined}
      inert={open ? undefined : true}
      onMouseDown={onBackdropMouseDown}
    >
      <div
        ref={panelRef}
        className={cx('ls-dialog', `ls-dialog-${size}`, className)}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        aria-busy={busy || undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <header className="ls-dialog-header">
          <h2 className="ls-dialog-title" id={titleId}>
            {title}
          </h2>
          {closeLabel ? (
            <IconButton icon="close" label={closeLabel} onClick={onClose} disabled={busy} />
          ) : null}
        </header>
        {description ? (
          <p className="ls-dialog-description" id={descriptionId}>
            {description}
          </p>
        ) : null}
        {children ? (
          <div className="ls-dialog-body">
            <FormSectionLevelProvider level={3}>{children}</FormSectionLevelProvider>
          </div>
        ) : null}
        {footer ? <footer className="ls-dialog-footer">{footer}</footer> : null}
      </div>
    </div>
  );
}

/**
 * The public promotional popup as a modal (design 16.5): `role=dialog`, focus trapped, Escape and a press
 * on the backdrop close it, the close button is a full-size target, and focus returns to the page. It shows
 * what it is given; whether and when it appears is the caller's rule.
 */
export function PromoDialog({
  content,
  label,
  closeLabel,
  onClose,
  LinkComponent,
  dismissLabel,
  onDismissToday,
}: {
  content: PromoContent;
  /** The dialog's name when the popup has no title. */
  label: string;
  closeLabel: string;
  onClose: () => void;
  LinkComponent?: PromoLink | undefined;
  /** The "do not show again today" button: the caller remembers the day, the dialog closes. */
  dismissLabel?: string | undefined;
  onDismissToday?: (() => void) | undefined;
}) {
  const titleId = useId();
  const [closing, setClosing] = useState(false);
  const leaveTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    },
    [],
  );
  // Every way out (the X, Escape, the backdrop, the link, "today") plays the short exit first; with motion off it closes at once, and a timer
  // closes it if the browser never reports the end of the animation.
  function leave() {
    if (closing) return;
    if (!motionAllowedNow()) {
      onClose();
      return;
    }
    setClosing(true);
    leaveTimer.current = window.setTimeout(onClose, PROMO_LEAVE_FALLBACK_MS);
  }
  const { panelRef, onKeyDown, onBackdropMouseDown } = useModal({
    open: true,
    busy: false,
    onClose: leave,
  });
  // The end of the card's own exit animation closes the dialog (the timer above is only the fallback).
  useEffect(() => {
    const panel = panelRef.current;
    if (!closing || !panel) return undefined;
    const done = (event: Event) => {
      if (event.target === panel) onClose();
    };
    panel.addEventListener('animationend', done);
    return () => panel.removeEventListener('animationend', done);
  }, [closing, onClose, panelRef]);
  return (
    <div
      className="ls-backdrop ls-promo-backdrop"
      data-closing={closing || undefined}
      onMouseDown={onBackdropMouseDown}
    >
      <div
        ref={panelRef}
        className="ls-promo-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={content.title ? titleId : undefined}
        aria-label={content.title ? undefined : label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <PromoCard
          content={content}
          titleId={titleId}
          closeLabel={closeLabel}
          onClose={leave}
          onNavigate={leave}
          LinkComponent={LinkComponent}
          dismissLabel={dismissLabel}
          onDismissToday={
            onDismissToday
              ? () => {
                  onDismissToday();
                  leave();
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}

/** The longest the exit may take before the dialog closes anyway (the exit is 140 ms; this only covers a browser that never says it ended). */
const PROMO_LEAVE_FALLBACK_MS = 400;

/** The one motion gate (MotionGate sets `data-ls-motion`): anything but `reduced` plays, and a reduced-motion browser never does. */
const motionAllowedNow = () =>
  document.documentElement.dataset['lsMotion'] !== 'reduced' &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Side sheet for mobile navigation, the filter sheet and quick edits. */
export function Drawer({
  open,
  onClose,
  title,
  side = 'end',
  closeLabel,
  busy = false,
  suspended = false,
  initialFocus,
  footer,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** `bottom` is a sheet that rises from the bottom edge (phone filters); `start`/`end` are full-height. */
  side?: 'start' | 'end' | 'bottom' | undefined;
  closeLabel: string;
  /** While busy, Escape, the backdrop and the close button do nothing. */
  busy?: boolean | undefined;
  /** Another modal is asking something over this one: see `Dialog`. */
  suspended?: boolean | undefined;
  /** Element to focus first; defaults to the first focusable element. */
  initialFocus?: RefObject<HTMLElement | null> | undefined;
  footer?: ReactNode | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
}) {
  const titleId = useId();
  const { panelRef, onKeyDown, onBackdropMouseDown } = useModal({
    open,
    busy,
    onClose,
    initialFocus,
  });
  if (!open) return null;
  return (
    <div
      className="ls-backdrop ls-backdrop-drawer"
      data-suspended={suspended || undefined}
      onMouseDown={onBackdropMouseDown}
    >
      <div
        ref={panelRef}
        className={cx('ls-drawer', `ls-drawer-${side}`, className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={busy || undefined}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <header className="ls-dialog-header">
          <h2 className="ls-dialog-title" id={titleId}>
            {title}
          </h2>
          <IconButton icon="close" label={closeLabel} onClick={onClose} disabled={busy} />
        </header>
        <div className="ls-drawer-body">
          <FormSectionLevelProvider level={3}>{children}</FormSectionLevelProvider>
        </div>
        {footer ? <footer className="ls-dialog-footer">{footer}</footer> : null}
      </div>
    </div>
  );
}
