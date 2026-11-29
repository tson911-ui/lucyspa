'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';
import { Icon } from './icons';

export interface AccordionItem {
  id: string;
  title: string;
  content: ReactNode;
}

/**
 * The plus of a row that opens (Owner, 2026-10-30: closed "+", open "−", never a cross). One glyph of two strokes drawn like the kit's plus (24 box, 1.75 stroke, round caps): the upright stroke shrinks to nothing
 * when the row is open (CSS, `.ls-accordion-plus-v`), so the plus turns into a minus by one transform and one opacity, reversible at any moment.
 */
function PlusMark() {
  return (
    <svg
      className="ls-accordion-plus"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      <path d="M5 12h14" />
      <path className="ls-accordion-plus-v" d="M12 5v14" />
    </svg>
  );
}

/**
 * Disclosure rows for a FAQ (DESIGN.md 8.9): a button with a chevron, a hairline between rows, no `<details>` (FR). Each trigger is a
 * real button inside a heading (`aria-expanded`, `aria-controls`); the panel is a named region and is `hidden` while closed, so its
 * text is out of the tab order. Up and Down arrows, Home and End move between triggers. One row at a time by default; `multiple` lets
 * several stay open. Uncontrolled: `defaultOpen` lists the rows that start open.
 *
 * `animate` (the customer site, 2026-10-22): the panel grows and shrinks to the height of its real content instead of snapping. A `hidden`
 * panel cannot animate, so an animated panel stays in the tree: a closed one is `inert` (out of the tab order and of the accessibility tree)
 * and the CSS keeps it at zero height and hidden. The open state is still the one in `aria-expanded`; nothing depends on the animation ending.
 */
export function Accordion({
  items,
  headingLevel = 3,
  multiple = false,
  defaultOpen = [],
  className,
  animate = false,
  marker = 'chevron',
}: {
  items: readonly AccordionItem[];
  /** The level of each row's heading, below the page's section heading. */
  headingLevel?: 2 | 3 | 4 | undefined;
  multiple?: boolean | undefined;
  defaultOpen?: readonly string[] | undefined;
  className?: string | undefined;
  animate?: boolean | undefined;
  /** The mark at the end of a row: a chevron that turns over (default) or a plus that turns into a cross (the services list, 2026-10-24); CSS decides the turn. */
  marker?: 'chevron' | 'plus' | undefined;
}) {
  const base = useId();
  const [open, setOpen] = useState<readonly string[]>(defaultOpen);
  const triggers = useRef<Array<HTMLButtonElement | null>>([]);
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4';

  function toggle(id: string) {
    setOpen((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : multiple
          ? [...current, id]
          : [id],
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const target =
      event.key === 'ArrowDown'
        ? (index + 1) % items.length
        : event.key === 'ArrowUp'
          ? (index - 1 + items.length) % items.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (target === null) return;
    event.preventDefault();
    triggers.current[target]?.focus();
  }

  return (
    <div className={cx('ls-accordion', className)}>
      {items.map((item, index) => {
        const expanded = open.includes(item.id);
        const triggerId = `${base}-${item.id}-trigger`;
        const panelId = `${base}-${item.id}-panel`;
        return (
          <div key={item.id} className="ls-accordion-item" data-open={expanded || undefined}>
            <Heading className="ls-accordion-heading">
              <button
                ref={(element) => {
                  triggers.current[index] = element;
                }}
                type="button"
                id={triggerId}
                className="ls-accordion-trigger"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span className="ls-accordion-title">{item.title}</span>
                {marker === 'plus' ? <PlusMark /> : <Icon name="chevron-down" size={20} />}
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className="ls-accordion-panel"
              data-animated={animate || undefined}
              hidden={animate ? undefined : !expanded}
              inert={animate && !expanded ? true : undefined}
            >
              {animate ? (
                <div className="ls-accordion-fit">
                  <div className="ls-accordion-body">{item.content}</div>
                </div>
              ) : (
                item.content
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
