import { PublicMain } from '@lucy-spa/ui';
import type { ReactNode } from 'react';

/**
 * The page that says something went wrong, in the one shape of the v2 system (43 and 44 PNG pairs, Step 6): a short status code (404 only, the
 * visitor's own words are the title), the title (the page's one h1), one sentence, the ways on, and a picture or a round icon.
 * `split` (404): the words on the left and a labelled illustration on the right from 768 px; on a phone the picture comes first, then the words centred and
 * the buttons one under the other. `center` (the error page): one centred column, the icon above. The site frame (header, footer, tab bar) stays.
 * It carries no state and no script, so the 404 loads nothing the page does not need (rbp not-found.tsx:7).
 */
export function Stage({
  layout,
  code,
  title,
  lead,
  media,
  actions,
  extra,
  alert = false,
}: {
  layout: 'split' | 'center';
  /** "404": a status, not decoration; drawn above the title. */
  code?: string;
  title: string;
  lead: string;
  /** A labelled illustration (split) or the round icon (center). Decorative: it never carries the meaning. */
  media?: ReactNode;
  actions: ReactNode;
  /** What follows the buttons (the error page's "what you can try"). */
  extra?: ReactNode;
  /** The sentence is announced when the page appears (a failure the visitor did not ask for). */
  alert?: boolean;
}) {
  return (
    <PublicMain>
      <section className="ls-stage" data-layout={layout}>
        <div className="ls-container ls-stage-grid">
          <div className="ls-stage-copy">
            {code ? <p className="ls-stage-code">{code}</p> : null}
            <h1 className="ls-stage-title">{title}</h1>
            <p className="ls-stage-lead" {...(alert ? { role: 'alert' } : {})}>
              {lead}
            </p>
            <div className="ls-stage-actions">{actions}</div>
            {extra}
          </div>
          {media ? (
            <div className="ls-stage-media" aria-hidden="true">
              {media}
            </div>
          ) : null}
        </div>
      </section>
    </PublicMain>
  );
}
