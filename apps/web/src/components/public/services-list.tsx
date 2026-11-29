'use client';

import {
  Band,
  Button,
  EmptyState,
  FlipTracker,
  RevealGroup,
  SearchInput,
  flipSignature,
  useUrlState,
} from '@lucy-spa/ui';
import { useMemo, type ReactNode } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { fill } from '../../lib/fill';
import { matchesQuery } from '../../lib/search-core';
import { useChangeCount } from '../../lib/use-change-count';

/** One service of the list as the search sees it: its code, the words it is found by, and the finished card (drawn on the server). */
export interface ServiceListItem {
  code: string;
  text: string;
  card: ReactNode;
}

export interface ServiceListGroup {
  code: string;
  name: string;
  /** The group's own title line on "Tất cả" (its h2 has the id `group-<code>`, its sentence and the link to the whole group); null on a group's page, where the hero has the h2. */
  head: ReactNode;
  /** The codes "Tất cả" shows while nothing is searched (the first few of the group; the rest is one link away). */
  featured: readonly string[];
  items: readonly ServiceListItem[];
}

const SEARCH_DEFAULTS = { q: '' };

/**
 * The service list page below the server's header (Owner's demo and picture set, 2026-10-23; DESIGN.md 18.5.1): the head band (the server's
 * `intro`: label, h1 and sentence) with the group chips (links drawn by the server) and the search, then the body. "Tất cả" (`overview` given)
 * opens with the four group tiles and shows the first few services of every group with a link to the whole group; a group's page (`hero` given)
 * opens with the group's hero and shows all of its services, then the questions. A search shows every match of the chosen scope as
 * cards and takes the tiles away. The cards are server-rendered and handed in finished; this client part only keeps the
 * search in the address (`?q=`, so a search can be shared and Back returns to it) and filters them (accents and case ignored). The count is one
 * status line: read on every change, drawn only while a search or a group's page makes it useful.
 */
export function ServicesList({
  locale,
  groups,
  intro,
  chips,
  overview = null,
  hero = null,
  faq = null,
}: {
  locale: Locale;
  groups: readonly ServiceListGroup[];
  /** The head's content: the page's one h1 (id `services-title`) and its sentence. */
  intro: ReactNode;
  /** The group filter (links, drawn by the server page). */
  chips: ReactNode;
  /** "Tất cả" only: the four group tiles. */
  overview?: ReactNode;
  /** A group's page only: the hero (its h2 has the id `group-<code>`). */
  hero?: ReactNode;
  /** The questions under the cards (the set of the chosen group; the server keys it by the group). */
  faq?: ReactNode;
}) {
  const text = getSiteText(locale).services;
  const [search, setSearch] = useUrlState(SEARCH_DEFAULTS);
  const query = search.q;
  const searching = query.trim() !== '';
  const overviewPage = overview !== null;
  // The chips choose which groups the server hands in. When that set really changes (a chip was chosen), the new blocks rise in once (a soft change of content); the first
  // load, a search and a Back to the same list do not replay it. The count is derived while rendering, so quick repeated choices replace the cue instead of stacking it.
  const chosen = useChangeCount(groups.map((group) => group.code).join('|'));
  const shown = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) =>
            searching
              ? matchesQuery(item.text, query)
              : !overviewPage || group.featured.includes(item.code),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [groups, query, searching, overviewPage],
  );
  const countText = (count: number) => (count === 1 ? text.countOne : fill(text.count, { count }));
  const total = shown.reduce((sum, group) => sum + group.items.length, 0);
  // "Tất cả" without a search shows a sample of every group, not the whole list: its count would say less than the chips do, so it is only said for a search or a group's page.
  const countShown = shown.length > 0 && (searching || !overviewPage);
  const lead = !searching ? (overviewPage ? overview : null) : null;
  return (
    <>
      <Band tone="page" labelledBy="services-title" className="ls-sl-head">
        {intro}
        <div className="ls-sl-tools">
          <div className="ls-sl-chips">{chips}</div>
          <div className="ls-sl-search" role="search" aria-label={text.searchLabel}>
            <SearchInput
              value={query}
              label={text.searchLabel}
              clearLabel={text.searchClear}
              placeholder={text.searchField}
              hint={text.searchPlaceholder}
              debounceMs={150}
              onSearch={(q) => setSearch({ q }, { replace: true })}
            />
          </div>
        </div>
      </Band>
      <Band tone="page" label={text.heading} className="ls-sl-body">
        <p
          className="ls-sl-total"
          role="status"
          data-quiet={countShown && searching ? undefined : 'true'}
        >
          {countShown ? countText(total) : ''}
        </p>
        {lead ? (
          <div
            key={`${chosen}:overview`}
            className="ls-sl-front"
            data-enter={chosen > 0 ? 'true' : undefined}
          >
            {lead}
          </div>
        ) : null}
        {hero ? (
          <div
            key={`${chosen}:hero`}
            className="ls-sl-front"
            data-enter={chosen > 0 ? 'true' : undefined}
          >
            {hero}
          </div>
        ) : null}
        {shown.length === 0 ? (
          <EmptyState
            icon="search"
            title={text.noMatchTitle}
            action={
              <Button variant="secondary" onClick={() => setSearch({ q: '' })}>
                {text.searchClear}
              </Button>
            }
          >
            {fill(text.noMatch, { query })}
          </EmptyState>
        ) : (
          shown.map((group) => (
            <section
              key={`${chosen}:${group.code}`}
              className="ls-sl-group"
              data-enter={chosen > 0 ? 'true' : undefined}
              aria-labelledby={`group-${group.code}`}
            >
              {overviewPage ? group.head : null}
              <RevealGroup>
                <ul className="ls-sl-grid" data-count={group.items.length}>
                  {/* Each finished card is its own `li`. */}
                  {group.items.map((item) => (
                    <li
                      key={item.code}
                      className="ls-sc"
                      data-reveal-item=""
                      data-flip-key={item.code}
                    >
                      {item.card}
                    </li>
                  ))}
                </ul>
              </RevealGroup>
            </section>
          ))
        )}
        {faq}
        {/* The cards that stay when the group or the search changes glide to their new places (a layout move, nothing is cloned). */}
        <FlipTracker
          signature={flipSignature(
            shown.flatMap((group) => group.items.map((item) => item.code)),
            String(chosen),
          )}
        />
      </Band>
    </>
  );
}
