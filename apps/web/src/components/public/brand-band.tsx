import type { PublicProductBrand, PublicSlideImage } from '@lucy-spa/contracts';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { logoSource } from '../../lib/brand-marquee-core';
import { BrandMarquee } from './brand-marquee';

type BandBrand = PublicProductBrand & { logo: PublicSlideImage };

/**
 * The brand strip of the home page (Owner, 2026-10-29, DESIGN.md 18.5.1 "Brand strip"; it replaces the white card with its title of the ninth order, fourth round, and keeps its place between the services row and the
 * featured-products row): the logos of the cosmetics brands the shop sells in one line that moves slowly and without end, on a straight-edged band of the brand burgundy (#782B37) that runs the full width of the
 * window, edge to edge, with no title, no frame and no rounded corner; each logo is white and links to that brand's product list. The Owner's admin data decides which brands appear and where (the `homeBrands` rule is unchanged: switched on,
 * a logo, and the catalogue only lists brands that have a product on sale) and the logo is the file the Owner uploaded: its shape, transparency and ratio are kept and it is drawn white by the stylesheet (a file
 * with transparency) or by `BrandMarquee` (a file with a light background, see there); it is never redrawn or replaced by words. The running row is `BrandMarquee` (a small client island that measures the logos
 * and waits when it should); this part is server markup. The band is the outer element, so its colour is drawn from the first paint, before the logos are measured. It is a plain block, not a titled section: the
 * band has no visible heading and none is invented. Nothing is drawn when no brand is switched on.
 */
export function BrandBand({ locale, brands }: { locale: Locale; brands: readonly BandBrand[] }) {
  if (brands.length === 0) return null;
  const text = getSiteText(locale);
  return (
    <div className="ls-brand-band">
      <BrandMarquee
        brands={brands.map((brand) => ({
          code: brand.code,
          href: `/${locale}/products?brand=${encodeURIComponent(brand.code)}`,
          label: text.home.brandLink.replace('{name}', brand.name),
          alt: brand.logo.alt,
          url: logoSource(brand.logo.sources),
          width: brand.logo.width,
          height: brand.logo.height,
        }))}
      />
    </div>
  );
}
