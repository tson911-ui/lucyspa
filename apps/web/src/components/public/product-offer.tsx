'use client';

import type { PublicProductVariant } from '@lucy-spa/contracts';
import { Badge, Field, Icon, PillSelect, SegmentedControl, type IconName } from '@lucy-spa/ui';
import { useState } from 'react';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { moneyText, stockLabel } from '../../lib/public-products-core';
import { PurchaseBlock } from '../shop/purchase-block';
import { PriceCampaignLine } from './campaign-views';
import { SalePrice } from './sale-price';

/** The shop's phone and map link, for the buy column when the product is bought in the shop (or is sold out). */
export interface StoreContact {
  telHref: string;
  directionsHref: string;
  callLabel: string;
  directionsLabel: string;
  /** "mở trong tab mới": added to the directions link's accessible name. */
  newTab: string;
}

/** At most five segments in one segmented control (C48, phone width); more variants use a select. */
const MAX_SEGMENTS = 5;

const STOCK_ICON: Record<PublicProductVariant['stock']['state'], IconName | null> = {
  IN_STOCK: null,
  PRE_ORDER: 'clock',
  OUT_OF_STOCK: 'alert-triangle',
};

/**
 * The buy column of the product page, under the name: the price of the chosen variant (with the struck list price and the saving), the
 * campaign line, the availability line under the price (one slot in every state: "Còn hàng", the pre-order line or "Hết hàng", an icon
 * and words, never colour alone and never a quantity, so the layout never shifts), the variant picker when there are several (a segmented control: the price above updates, no price
 * box per variant), and the purchase block, a client island that reads the shop state and the session in the browser and holds the
 * page's one filled button (B16). A quantity of stock is never shown.
 */
export function ProductOffer({
  locale,
  variants,
  brand = null,
  code,
  store = null,
}: {
  locale: Locale;
  variants: readonly PublicProductVariant[];
  /** The brand the catalog holds for the product, or null: its row is then not drawn. */
  brand?: string | null;
  /** The product's public code (the address of the page); the catalog has no other article number on the public read. */
  code: string;
  store?: StoreContact | null;
}) {
  const text = getSiteText(locale).products;
  // Start on the first variant that can be bought now; else on the first.
  const [chosen, setChosen] = useState(() =>
    Math.max(
      0,
      variants.findIndex((variant) => variant.stock.state === 'IN_STOCK'),
    ),
  );
  const variant = variants[chosen] ?? variants[0];
  if (!variant) return null;
  const stock = stockLabel(variant.stock, text);
  const inStock = variant.stock.state === 'IN_STOCK';
  const icon = STOCK_ICON[variant.stock.state];
  const variantOptions = variants.map((entry, index) => {
    const name = entry.label ?? moneyText(entry.price.priceVnd, locale);
    const state = stockLabel(entry.stock, text);
    const soldOut = entry.stock.state === 'OUT_OF_STOCK' && state;
    return {
      value: String(index),
      label: soldOut ? `${name}, ${state}` : name,
      // The variant boxes carry the price (or "Hết hàng") under the name; a variant with no name already has its price as the name.
      detail:
        entry.label === null
          ? undefined
          : soldOut
            ? state
            : moneyText(entry.price.priceVnd, locale),
      name,
    };
  });
  return (
    <div className="ls-prod-offer">
      <div className="ls-pdp-facts">
        <div className="ls-pdp-fact">
          <p className="ls-pdp-fact-label">{text.priceLabel}</p>
          <SalePrice
            locale={locale}
            price={variant.price}
            nowText={moneyText(variant.price.priceVnd, locale)}
            size="page"
          />
          <PriceCampaignLine locale={locale} price={variant.price} />
        </div>
        <div className="ls-pdp-fact">
          <p className="ls-pdp-fact-label">{text.availabilityLabel}</p>
          <p className="ls-prod-stock" data-state={variant.stock.state}>
            {inStock ? (
              // The state comes from the variant's own stock state in the public read (never a quantity): in stock, pre-order or sold out.
              <Badge tone="success" icon="check">
                {text.inStock}
              </Badge>
            ) : (
              <>
                {icon ? <Icon name={icon} size={16} aria-hidden="true" /> : null}
                {stock}
              </>
            )}
          </p>
        </div>
      </div>
      {variants.length > MAX_SEGMENTS ? (
        // More than five choices do not fit one segmented row on a phone (C48): a labelled select (C46) instead.
        <Field label={text.variants} className="ls-prod-variants">
          {(control) => (
            <PillSelect
              {...control}
              variant="field"
              label={text.variants}
              value={String(chosen)}
              options={variantOptions}
              onChange={(value) => setChosen(Number(value))}
            />
          )}
        </Field>
      ) : variants.length > 1 ? (
        <SegmentedControl
          className="ls-prod-variants"
          label={text.variants}
          value={String(chosen)}
          onChange={(value) => setChosen(Number(value))}
          options={variantOptions.map(({ value, label, detail, name }) => ({
            value,
            label: detail ? name : label,
            detail,
          }))}
        />
      ) : null}
      <PurchaseBlock locale={locale} variant={variant} store={store} key={variant.id} />
      {brand || variant.label || code ? (
        <dl className="ls-pdp-specs">
          {brand ? (
            <div className="ls-pdp-spec">
              <dt>{text.brands}</dt>
              <dd translate="no">{brand}</dd>
            </div>
          ) : null}
          {variant.label ? (
            <div className="ls-pdp-spec">
              <dt>{text.variants}</dt>
              <dd>{variant.label}</dd>
            </div>
          ) : null}
          <div className="ls-pdp-spec">
            <dt>{text.productCode}</dt>
            <dd translate="no">{code}</dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}
