import { Band, PublicMain, Skeleton } from '@lucy-spa/ui';

/**
 * Shown while the service list reads its data: the shape of the page ("Tất cả": the centred head, the chips row, the four group tiles, then a
 * row of three cards), no text to translate, nothing announced twice.
 */
export default function Loading() {
  return (
    <PublicMain>
      <Band tone="page" className="ls-sl-head">
        <div className="ls-sl-intro" aria-busy="true">
          <Skeleton lines={1} height="var(--ls-space-9)" width="60%" />
          <Skeleton lines={1} height="var(--ls-space-5)" width="40%" />
          <Skeleton lines={1} height="var(--ls-btn-lg-h)" width="10.5rem" />
        </div>
      </Band>
      <Band tone="page" className="ls-sl-body">
        <div className="ls-sl-tiles" aria-busy="true">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="ls-sl-tile" data-picture="false">
              <Skeleton lines={1} height="100%" />
            </div>
          ))}
        </div>
        <ul className="ls-sl-grid" data-count="3" aria-busy="true">
          {[0, 1, 2].map((index) => (
            <li key={index} className="ls-sc">
              <div className="ls-sc-card">
                <Skeleton lines={5} height="var(--ls-space-5)" />
              </div>
            </li>
          ))}
        </ul>
      </Band>
    </PublicMain>
  );
}
