'use client';

import { Dialog, Icon, IconButton, ImageFrame, Notice, SearchInput } from '@lucy-spa/ui';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { fill, type CustomerDictionary } from '../../i18n/customer';
import { frameImage } from '../../lib/public-image';
import { readServiceExtras, type ServiceExtra } from '../../lib/customer/booking-extras';
import type { BranchService, ServicePick } from '../../lib/customer/booking-view';

type BookText = CustomerDictionary['book'];

/**
 * The first step's service picker and its summary (Owner, 2026-11-01, DESIGN.md 18.5.1 "Twelfth message of the day"): the picker is a search across every group, the tabs of the real groups, and ONE group's rows at a time; a
 * row is a small picture, the name and the time, the price and one compact control. The summary is ONE card (the chosen services with their order buttons and a remove each, the branch, the total time and the price) that
 * sticks beside the picker when the column has room and is a bar at the foot of the picker, opening the same details in a sheet, when it has not. Nothing about the booking's rules lives here: the screen owns the draft,
 * the totals and the steps; this file draws them.
 */

/** The public catalog's pictures and descriptions by service code, read once; empty until the read answers and after a failure (the rows then have the placeholder and no description). */
export function useServiceExtras(locale: 'vi' | 'en'): Map<string, ServiceExtra> {
  const [extras, setExtras] = useState<Map<string, ServiceExtra>>(() => new Map());
  useEffect(() => {
    let alive = true;
    void readServiceExtras(locale).then((map) => {
      if (alive) setExtras(map);
    });
    return () => {
      alive = false;
    };
  }, [locale]);
  return extras;
}

/** What the thumbnail's picture measures: 72 px wide at most (4.5 rem, so it follows the text size). */
const THUMB_SIZES = '4.5rem';

function ServiceRow({
  text,
  name,
  service,
  picked,
  price,
  extra,
  onToggle,
}: {
  text: BookText;
  name: string;
  service: BranchService;
  picked: boolean;
  price: string;
  extra: ServiceExtra | undefined;
  onToggle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const noteId = useId();
  const picture = frameImage(extra?.image, THUMB_SIZES);
  const description = extra?.description ?? null;
  return (
    <li className="ls-bk-row" data-picked={picked ? 'true' : undefined} data-flip-key={service.id}>
      <div className="ls-bk-thumb" data-empty={picture.src === null ? 'true' : 'false'}>
        <ImageFrame {...picture} alt="" ratio="1/1" holdCommit={false} loading="lazy" />
      </div>
      <div className="ls-bk-row-info">
        <p className="ls-bk-row-name">{name}</p>
        <p className="ls-bk-row-meta">
          <Icon name="clock" size={16} aria-hidden="true" />
          <span>{fill(text.duration, { minutes: service.durationMinutes })}</span>
          <span className="ls-bk-price ls-bk-price-inline">{price}</span>
          {description ? (
            <button
              type="button"
              className="ls-bk-more"
              aria-expanded={open}
              aria-controls={noteId}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? text.hideDescription : text.showDescription}
              <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} aria-hidden="true" />
            </button>
          ) : null}
        </p>
        {service.pricingUnit === 'PER_NAIL' ? (
          <p className="ls-bk-row-note">{text.perNailNote}</p>
        ) : null}
        {picked ? (
          <p className="ls-bk-picked-tag" aria-hidden="true">
            <Icon name="check" size={16} />
            {text.picked}
          </p>
        ) : null}
        {description ? (
          <p id={noteId} className="ls-bk-desc" hidden={!open}>
            {description}
          </p>
        ) : null}
      </div>
      <div className="ls-bk-row-side">
        <span className="ls-bk-price ls-bk-price-side">{price}</span>
        <button
          type="button"
          className="ls-bk-pick"
          data-picked={picked ? 'true' : undefined}
          aria-label={fill(picked ? text.pickedAria : text.pickAria, { name })}
          onClick={onToggle}
        >
          {picked ? (
            <>
              <Icon name="check" size={18} aria-hidden="true" />
              <span className="ls-bk-pick-text" aria-hidden="true">
                {text.picked}
              </span>
            </>
          ) : (
            <Icon name="plus" size={18} aria-hidden="true" />
          )}
        </button>
      </div>
    </li>
  );
}

export function ServicePicker({
  text,
  pick,
  query,
  searchKey,
  onSearch,
  onTab,
  selected,
  onToggle,
  labelOf,
  priceOf,
  extras,
  notice,
}: {
  text: BookText;
  pick: ServicePick;
  query: string;
  /** Changes when the box must empty itself (a tab was chosen while a search was on). */
  searchKey: number;
  onSearch: (query: string) => void;
  onTab: (key: string) => void;
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
  labelOf: (service: BranchService) => string;
  priceOf: (service: BranchService) => string;
  extras: ReadonlyMap<string, ServiceExtra>;
  /** The hint or notices that belong above the search (the screen's own). */
  notice?: ReactNode;
}) {
  const showGroupTitles = pick.searching ? pick.visible.length > 1 : false;
  return (
    <>
      {notice}
      <div
        className="ls-booking-search"
        role="search"
        aria-label={text.searchServices}
        onKeyDown={(event) => {
          // Enter ends a search on a touch screen: the box lets go of the focus, the keyboard goes and the summary bar comes back (a browser keeps the focus when its keyboard is dismissed otherwise).
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement)
            event.target.blur();
        }}
      >
        <SearchInput
          key={searchKey}
          label={text.searchServices}
          clearLabel={text.searchClear}
          hint={text.searchPlaceholder}
          debounceMs={150}
          defaultValue={query}
          onSearch={onSearch}
        />
      </div>
      {pick.tabs.length > 1 ? (
        <ul
          className="ls-bk-chips ls-bk-tabs"
          aria-label={text.tabsLabel}
          data-searching={pick.searching ? 'true' : undefined}
        >
          {pick.tabs.map((tab) => (
            <li key={tab.key}>
              <button
                type="button"
                className="ls-bk-chip"
                aria-pressed={!pick.searching && pick.active === tab.key}
                onClick={() => onTab(tab.key)}
              >
                {tab.name}
                {pick.searching ? (
                  <span className="ls-bk-chip-count">{` (${String(tab.matches)})`}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {pick.searching && pick.matchCount > 0 ? (
        <p className="ls-bk-hint ls-bk-scope" role="status">
          {fill(text.searchResults, { query, count: pick.matchCount })}
        </p>
      ) : null}
      {pick.searching && pick.matchCount === 0 ? (
        <Notice tone="info">{fill(text.noServiceMatch, { query })}</Notice>
      ) : null}
      {pick.visible.map((group) => (
        <div key={group.key} className="ls-bk-group">
          {showGroupTitles ? <h3 className="ls-bk-group-title">{group.name}</h3> : null}
          <ul className="ls-bk-rows">
            {group.services.map((service) => (
              <ServiceRow
                key={service.id}
                text={text}
                name={labelOf(service)}
                service={service}
                picked={selected.has(service.id)}
                price={priceOf(service)}
                extra={extras.get(service.code)}
                onToggle={() => onToggle(service.id)}
              />
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export interface SummaryLine {
  id: string;
  name: string;
  /** null while the branch's services have not been read yet (a draft restored before the list arrived): the row has no figures yet. */
  minutes: number | null;
  price: string;
}

/**
 * The chosen services, the branch, the total time and the price: the content of the summary card and of the phone's sheet. The order buttons move a service in the order it is done in (the draft's own
 * `moveService`); a remove takes one service out and keeps everything else of the booking; the price text is the screen's (a range, per nail or fixed: never turned into a fixed price here).
 */
export function SummaryContent({
  text,
  lines,
  branchName,
  durationText,
  totalLine,
  totalNote,
  onMove,
  onRemove,
  onClear,
  heading,
}: {
  text: BookText;
  lines: readonly SummaryLine[];
  branchName: string;
  durationText: ReactNode;
  totalLine: ReactNode;
  totalNote: string | null;
  onMove: (position: number, delta: -1 | 1) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  /** The card's own heading (the sheet has its title in its frame). */
  heading?: { id: string; label: string } | undefined;
}) {
  return (
    <>
      {heading || lines.length > 0 ? (
        <div className="ls-bk-card-head">
          {heading ? (
            <h2 id={heading.id} className="ls-bk-card-title">
              {heading.label}
            </h2>
          ) : (
            <span />
          )}
          {lines.length > 0 ? (
            <button type="button" className="ls-bk-link" onClick={onClear}>
              <Icon name="trash" size={16} aria-hidden="true" />
              {text.clearAll}
            </button>
          ) : null}
        </div>
      ) : null}
      {lines.length === 0 ? (
        <p className="ls-bk-hint">{text.summaryEmpty}</p>
      ) : (
        <ol className="ls-bk-selected">
          {lines.map((line, position) => (
            <li key={line.id}>
              <span className="ls-bk-num" aria-hidden="true">
                {position + 1}
              </span>
              <span className="ls-bk-selected-info">
                <span className="ls-bk-row-name">{line.name}</span>
                {line.minutes !== null ? (
                  <span className="ls-bk-muted">
                    {fill(text.duration, { minutes: line.minutes })} · {line.price}
                  </span>
                ) : null}
              </span>
              <span className="ls-bk-selected-actions">
                {lines.length > 1 ? (
                  <>
                    <IconButton
                      icon="arrow-up"
                      variant="secondary"
                      label={`${text.moveUp}: ${line.name}`}
                      disabled={position === 0}
                      onClick={() => onMove(position, -1)}
                    />
                    <IconButton
                      icon="arrow-down"
                      variant="secondary"
                      label={`${text.moveDown}: ${line.name}`}
                      disabled={position === lines.length - 1}
                      onClick={() => onMove(position, 1)}
                    />
                  </>
                ) : null}
                <IconButton
                  icon="trash"
                  variant="ghost"
                  label={`${text.remove}: ${line.name}`}
                  onClick={() => onRemove(line.id)}
                />
              </span>
            </li>
          ))}
        </ol>
      )}
      <dl className="ls-bk-facts">
        {branchName ? (
          <div>
            <dt>{text.branchLabel}</dt>
            <dd>{branchName}</dd>
          </div>
        ) : null}
        <div>
          <dt>{text.totalDuration}</dt>
          <dd>{durationText}</dd>
        </div>
      </dl>
      <p className="ls-bk-subtotal">
        <span>{fill(text.subtotalCount, { count: lines.length })}</span>
        <strong>
          {totalLine}
          {totalNote ? <small>{totalNote}</small> : null}
        </strong>
      </p>
    </>
  );
}

/**
 * Where the column has no room for a card beside the picker (a phone, a tablet, a large text size): a bar that rests at the foot of the picker and sticks to the window's foot while the picker is on screen.
 * It says how many services, the time and the price, opens the same details in a sheet, and carries the step's one button. It is part of the page (it never covers the last row: it is in the flow after the picker),
 * keeps the device's safe area, and is not drawn while the search box has the keyboard.
 */
export function SummaryBar({
  text,
  count,
  countText,
  summary,
  open,
  onOpen,
  children,
}: {
  text: BookText;
  count: number;
  countText: string;
  summary: ReactNode;
  open: boolean;
  onOpen: () => void;
  /** The step's button. */
  children: ReactNode;
}) {
  return (
    <div className="ls-bk-bar" data-empty={count === 0 ? 'true' : undefined}>
      <button
        type="button"
        className="ls-bk-bar-open"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={fill(text.barOpen, { count })}
        onClick={onOpen}
      >
        <span className="ls-bk-bar-text">
          <span className="ls-bk-bar-count">{countText}</span>
          {summary ? <span className="ls-bk-bar-sum">{summary}</span> : null}
        </span>
        <Icon name="chevron-up" size={18} aria-hidden="true" />
      </button>
      <div className="ls-bk-bar-go">{children}</div>
    </div>
  );
}

/** The sheet the bar opens: the modal kit dialog (a bottom sheet on a phone), its title the summary's name, the step's button in its foot. */
export function SummarySheet({
  open,
  onClose,
  title,
  closeLabel,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      closeLabel={closeLabel}
      size="md"
      className="ls-bk-sheet"
      footer={footer}
    >
      {children}
    </Dialog>
  );
}
