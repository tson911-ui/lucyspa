'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './button';
import { Icon } from './icons';
import { useModal, useModalPresence } from './overlay';
import { menuPresence } from './presence';
import { useMediaQuery } from './use-media-query';

/** From this width the header shows the full menu and the hamburger is gone (and an open panel closes). It is the width at which the page stops being the phone's app shell. */
export const MENU_WIDE_QUERY = '(min-width: 1024px)';

/**
 * The hamburger and the panel it opens, for the customer site below 1024 px (Owner, 2026-10-29, second order; DESIGN.md 18.5.1 "Twelfth order"). It replaces the bottom tab bar: the entries, the language and whatever the
 * page frame puts in the panel come from the caller (`children` is given `close`, so a link can close the panel when it is pressed); this part is the surface and its behaviour.
 *
 * The panel is a modal from the left edge on a white surface with a scrim: the page behind is `inert` and its scroll locked in the commit that opens it (and given back, with the focus back on the hamburger, in the commit that
 * closes it), Tab stays inside, Escape and a press on the scrim close it, the panel scrolls inside itself when it is long, and `aria-expanded` / `aria-controls` on the hamburger say what it controls. It comes and goes through the
 * one GSAP presence (`menuPresence`: the scrim fades, the panel slides, a press in the middle of either goes on from where it stands) and with reduced motion or before GSAP has loaded it simply shows and hides. It closes when
 * the window becomes wide enough for the full menu (a rotation, a resize) and when the page changes (`routeKey`), so no scrim, scroll lock or trap is ever left behind.
 */
export function MobileMenu({
  title,
  closeLabel,
  routeKey = '',
  children,
}: {
  /** The hamburger's accessible name and the panel's. */
  title: string;
  closeLabel: string;
  /** The current page: the panel is closed whenever it changes. */
  routeKey?: string | undefined;
  children: (close: () => void) => ReactNode;
}) {
  const wide = useMediaQuery(MENU_WIDE_QUERY);
  // The panel is open for the page it was opened on: a new page closes it without an effect, and a wide window never has it open.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  // A wide window forgets the opening (adjusted while rendering, no effect): narrowing the window again must not bring the panel back by itself.
  if (wide && openedOn !== null) setOpenedOn(null);
  const open = openedOn !== null && openedOn === routeKey && !wide;
  const close = () => setOpenedOn(null);
  const panelId = useId();
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const { panelRef, onKeyDown, onBackdropMouseDown } = useModal({
    open,
    busy: false,
    onClose: close,
  });
  const drawn = useModalPresence(open, backdropRef, panelRef, menuPresence);
  return (
    <>
      {/* The hamburger is drawn like the account button at the other end of the bar (the header's round 44 px ghost tool: the same hover, press and ring), so the two are the same size, the same drawing weight
          and the same distance from their edge; the wrapper only borrows the tools' rules and is hidden from 1024 px. */}
      <span className="ls-site-tools ls-site-menu">
        <button
          type="button"
          className="ls-btn ls-btn-ghost ls-btn-icon ls-site-menu-btn"
          aria-label={title}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={drawn ? panelId : undefined}
          onClick={() => setOpenedOn(open ? null : routeKey)}
        >
          <span className="ls-btn-label">
            <Icon name="menu" aria-hidden="true" />
          </span>
        </button>
      </span>
      {drawn ? (
        <div
          ref={backdropRef}
          className="ls-mm-backdrop"
          inert={open ? undefined : true}
          onMouseDown={(event) => {
            // A press on the scrim closes the panel and must not take the focus the close has just given back to the hamburger (the press on a non-focusable spot would move it to the body).
            if (event.target === event.currentTarget) event.preventDefault();
            onBackdropMouseDown(event);
          }}
        >
          <div
            ref={panelRef}
            id={panelId}
            className="ls-mm-panel"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            onKeyDown={onKeyDown}
          >
            <div className="ls-mm-head">
              <span className="ls-mm-title" aria-hidden="true">
                {title}
              </span>
              {/* No tooltip: the close button takes the focus when the panel opens, and a tooltip there ran past the panel's edge at a large text size. */}
              <Button
                variant="ghost"
                size="md"
                className="ls-btn-icon"
                aria-label={closeLabel}
                onClick={close}
              >
                <Icon name="close" aria-hidden="true" />
              </Button>
            </div>
            <div className="ls-mm-body">{children(close)}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
