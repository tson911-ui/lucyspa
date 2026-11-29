import { LOYALTY_TIERS_V1 } from '@lucy-spa/contracts';
import { Badge } from '@lucy-spa/ui';
import type { ReactNode } from 'react';

/**
 * The mark beside a member tier's name (Owner, 2026-11-01, redrawn on 2026-11-02 to the tier's material): a small round badge in one size, one flat drawing for each of the five tiers, so a metal
 * is a bar of that metal and a stone is a cut stone. The first three tiers are precious metals and share one drawing, a bar (an ingot seen from the front and above), told apart by the
 * metal's tone; the fourth is a diamond (a brilliant, seen from the side, with its table, crown and pavilion facets) and the fifth a ruby (a step-cut stone seen from above, red). The drawings are
 * flat: faces are told apart by two steps of opacity over one ink, a hairline of the surface colour separates them, and there is no gradient, glow, sparkle or motion. It is decoration: the
 * tier's name stands beside it, so it is hidden from assistive technology and takes no focus.
 *
 * The tier is read by its place in the shared tier table (`LOYALTY_TIERS_V1`: NONE first, then the five tiers in order), not by a name written here, and the colour comes from the
 * token of that rank (`--ls-tier-ink-<rank>`); an unknown tier or the "no tier" row draws nothing. "No tier" keeps the plain award mark of its chip (`TierChip`).
 */
export function tierRank(tier: string): number {
  return LOYALTY_TIERS_V1.findIndex((entry) => entry.tier === tier);
}

/** One face of a drawing: its outline, how much of the ink it takes (the lit faces are lighter), or a line of light on a face. */
interface Face {
  d: string;
  /** Opacity of the ink; absent for a line of light. */
  o?: number;
  shine?: true;
}

/** A bar of metal: the narrower top face (lighter), the wider front face, and a short line of light on the front. Rank 1 to 3 share it. */
const BAR: Face[] = [
  { d: 'M8.2 7.6h7.6l1.9 3.6H6.3z', o: 0.6 },
  { d: 'M6.3 11.2h11.4l2 5.6H4.3z', o: 1 },
  { d: 'M8 13.9h3.6', shine: true },
];

/** The drawing of each rank inside the 24 x 24 badge, centred on (12, 12). */
const DRAWINGS: Record<number, Face[]> = {
  1: BAR,
  2: BAR,
  3: BAR,
  // A brilliant seen from the side: the table and the two crown corners above the girdle, four pavilion facets down to the culet.
  4: [
    { d: 'M8.2 7h7.6l-.2 4.6H8.4z', o: 0.5 },
    { d: 'M8.2 7l-4.4 4.6h4.6z', o: 0.8 },
    { d: 'M15.8 7l4.4 4.6h-4.6z', o: 0.8 },
    { d: 'M3.8 11.6h4.6L12 19.6z', o: 1 },
    { d: 'M8.4 11.6H12l0 8z', o: 0.62 },
    { d: 'M12 11.6h3.6L12 19.6z', o: 0.9 },
    { d: 'M15.6 11.6h4.6L12 19.6z', o: 0.7 },
  ],
  // A step-cut stone seen from above: eight facets between the girdle and the table, the table in the middle.
  5: [
    { d: 'M8 5.6h8l-1.8 3H9.8z', o: 0.5 },
    { d: 'M16 5.6l3.5 3.5-3.4 1.2-1.9-1.7z', o: 0.8 },
    { d: 'M19.5 9.1v5.8l-3.4-1.2v-3.4z', o: 0.65 },
    { d: 'M19.5 14.9L16 18.4l-1.8-2.9 1.9-1.8z', o: 0.9 },
    { d: 'M16 18.4H8l1.8-2.9h4.4z', o: 0.72 },
    { d: 'M8 18.4l-3.5-3.5 3.4-1.2 1.9 1.8z', o: 0.9 },
    { d: 'M4.5 14.9V9.1l3.4 1.2v3.4z', o: 0.65 },
    { d: 'M4.5 9.1L8 5.6l1.8 3-1.9 1.7z', o: 0.8 },
    { d: 'M9.8 8.6h4.4l1.9 1.7v3.4l-1.9 1.8H9.8l-1.9-1.8v-3.4z', o: 0.38 },
  ],
};

export function TierIcon({ tier, small = false }: { tier: string; small?: boolean }) {
  const rank = tierRank(tier);
  const faces = DRAWINGS[rank];
  if (!faces) return null;
  return (
    <svg
      className="ls-mem-tier-icon"
      data-rank={rank}
      data-size={small ? 'small' : undefined}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="12" fill="currentColor" fillOpacity="0.16" />
      {/* The drawings are made on the whole badge and set 1.2 times larger about its centre, so a bar or a stone is read at the badge's small size. */}
      <g transform="translate(12 12) scale(1.2) translate(-12 -12)">
        {faces.map((face) =>
          face.shine ? (
            <path key={face.d} className="ls-mem-tier-shine" d={face.d} />
          ) : (
            <path
              key={face.d}
              className="ls-mem-tier-face"
              d={face.d}
              fill="currentColor"
              fillOpacity={face.o}
            />
          ),
        )}
      </g>
    </svg>
  );
}

/**
 * A wallet's tier as a chip (the account overview and the rewards page): the tier's own mark and its name; the plain award mark for "no tier yet", which is not a tier and has no material.
 */
export function TierChip({ tier, children }: { tier: string; children: ReactNode }) {
  return tierRank(tier) > 0 ? (
    <Badge tone="neutral" icon={false}>
      <TierIcon tier={tier} small />
      {children}
    </Badge>
  ) : (
    <Badge tone="neutral" icon="award">
      {children}
    </Badge>
  );
}
