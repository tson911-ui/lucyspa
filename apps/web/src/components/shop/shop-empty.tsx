import { Icon, type IconName } from '@lucy-spa/ui';
import type { ReactNode } from 'react';

/**
 * A shop page with nothing to show (29 PNG pair): a round tinted mark with its icon, the page's one h1 centred, one sentence and the way
 * on. Used by the empty cart, the closed shop and the empty checkout, so the three read as one family. The h1 is the page's own (the frame
 * draws none with `heading={false}`).
 */
export function ShopEmpty({
  icon = 'shopping-bag',
  title,
  children,
  action,
}: {
  icon?: IconName;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="ls-sh-empty">
      <span className="ls-sh-empty-mark" aria-hidden="true">
        <Icon name={icon} size={40} />
      </span>
      <h1 className="ls-sh-title ls-sh-empty-title">{title}</h1>
      <p className="ls-sh-lead">{children}</p>
      {action ? <div className="ls-sh-empty-action">{action}</div> : null}
    </section>
  );
}
