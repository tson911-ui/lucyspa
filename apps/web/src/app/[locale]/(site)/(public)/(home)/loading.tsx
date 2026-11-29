import { Band, PublicMain, Skeleton } from '@lucy-spa/ui';

/**
 * Shown while the home page reads its data: the shape of the new page (DESIGN.md 18.2), the intro and the two equal hero panels at the
 * size they will have (the same frame, the same card), no text to translate, nothing announced twice. The panels keep their height, so
 * nothing moves when the page arrives.
 */
export default function Loading() {
  return (
    <PublicMain>
      <section className="ls-hero-intro" aria-busy="true">
        <div className="ls-container">
          <Skeleton lines={1} height="var(--ls-space-8)" width="60%" />
          <Skeleton lines={1} height="var(--ls-btn-lg-h)" width="10.5rem" />
        </div>
      </section>
      <div className="ls-container ls-hero-wrap">
        <div className="ls-hero-pair" aria-hidden="true">
          {[0, 1].map((panel) => (
            <div key={panel} className="ls-hero-panel">
              <div className="ls-hero-media">
                <div className="ls-slot ls-hero-slot" data-empty="true" />
              </div>
              <div className="ls-hero-body">
                <Skeleton lines={2} height="var(--ls-space-6)" width="70%" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <Band tone="page">
        <div aria-busy="true">
          <Skeleton lines={3} height="var(--ls-space-7)" />
        </div>
      </Band>
    </PublicMain>
  );
}
