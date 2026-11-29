import { cx, Icon, type IconName } from '@lucy-spa/ui';
import Link from 'next/link';
import { useId, type ReactNode } from 'react';
import { NAV_TRANSITION } from '../../lib/nav-transition';

/**
 * One block of the member area (the account PNGs, DESIGN.md 18.5.6): a white card with a hairline, its heading in the serif (an optional round icon before
 * it, an optional "Xem tất cả" link at the trailing edge), then the body. Every block of the account pages is one of these, so they read as one family.
 */
export function AcCard({
  title,
  icon,
  href,
  linkLabel,
  actions,
  tone,
  className,
  children,
}: {
  title: string;
  icon?: IconName | undefined;
  /** Where the trailing link goes (a list of the same kind), with the words it shows. */
  href?: string | undefined;
  linkLabel?: string | undefined;
  /** A button or two at the trailing edge of the heading (the profile's "Sửa", "Đổi email"). */
  actions?: ReactNode;
  /** `danger`: the soft red of a destructive area (deleting the account). */
  tone?: 'danger' | undefined;
  className?: string | undefined;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section className={cx('ls-ac-card', className)} data-tone={tone} aria-labelledby={id}>
      <header className="ls-ac-card-head">
        {icon ? (
          <span className="ls-ac-card-icon" aria-hidden="true">
            <Icon name={icon} size={20} />
          </span>
        ) : null}
        <h2 id={id} className="ls-ac-card-title">
          {title}
        </h2>
        {href && linkLabel ? (
          <Link className="ls-ac-card-link" href={href} transitionTypes={NAV_TRANSITION}>
            {linkLabel}
          </Link>
        ) : null}
        {actions ? <div className="ls-ac-card-actions">{actions}</div> : null}
      </header>
      {children ? <div className="ls-ac-card-body">{children}</div> : null}
    </section>
  );
}

/** Label and value rows of a record (the profile, a booking): the label at the start, the value after it, hairlines between rows. */
export function AcFacts({ items }: { items: readonly { label: string; value: ReactNode }[] }) {
  return (
    <dl className="ls-ac-facts">
      {items.map((item) => (
        <div key={item.label}>
          <dt>
            <span>{item.label}</span>
          </dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
