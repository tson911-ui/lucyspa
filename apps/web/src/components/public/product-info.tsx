'use client';

import { Accordion, Tabs } from '@lucy-spa/ui';
import type { ReactNode } from 'react';

export interface ProductInfoItem {
  id: string;
  title: string;
  content: ReactNode;
}

/**
 * The product's text (05-product-detail PNG pair): the description and the sections the shop wrote (benefits, ingredients, usage, who it suits)
 * as tabs from 768 px and as an accordion with the first row open below it (the desktop PNG draws tabs, the phone PNG an accordion). Both are the
 * kit's own controls with their keyboard behaviour (the tabs draw the burgundy underline as one mark that glides to the chosen tab); the stylesheet shows one of them (the other is `display: none`, so a reader meets one set of controls; the text is in the markup twice).
 */
export function ProductInfo({
  items,
  label,
}: {
  items: readonly ProductInfoItem[];
  label: string;
}) {
  const first = items[0];
  if (!first) return null;
  return (
    <>
      <div className="ls-pdp-tabs">
        <Tabs
          label={label}
          indicator
          tabs={items.map((item) => ({
            id: item.id,
            label: item.title,
            panel: <div className="ls-pdp-panel">{item.content}</div>,
          }))}
        />
      </div>
      <div className="ls-pdp-acc">
        <Accordion
          headingLevel={2}
          defaultOpen={[first.id]}
          items={items.map((item) => ({
            id: item.id,
            title: item.title,
            content: <div className="ls-pdp-panel">{item.content}</div>,
          }))}
        />
      </div>
    </>
  );
}
