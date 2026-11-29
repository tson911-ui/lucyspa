import type { ReactNode } from 'react';

/**
 * The two equal hero cards (DESIGN.md 18.0.4; layout of the 01-home PNG, Owner order 2026-10-26): each card is `HeroPanel` (hero-panel.tsx), the same structure and the same compact link, so neither
 * business outweighs the other. Two columns from 768 px sharing their rows (the headings, lines and links stand level), one column on a phone (services, then cosmetics).
 */
export function HeroPair({ children }: { children: ReactNode }) {
  return <div className="ls-hero-pair">{children}</div>;
}
