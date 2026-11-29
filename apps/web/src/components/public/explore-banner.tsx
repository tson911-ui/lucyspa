import { buttonClass, ImageFrame } from '@lucy-spa/ui';
import Link from 'next/link';
import type { Locale } from '../../i18n/locales';
import { getSiteText } from '../../i18n/site';
import { CTA_SHEEN } from '../../lib/cta';
import { COSMETICS_BANNER, EXPLORE_BANNER } from '../../lib/explore-banner-data';
import { NAV_TRANSITION } from '../../lib/nav-transition';

/**
 * The two closing banners of the customer site (Owner, 2026-11-01). They share the frame, the picture handling and the type; each has its OWN picture, words and links, so neither page is locked to the other's.
 *  - `ExploreBanner` closes the HOME page: "Khám phá Lucy Spa tại đây" and two buttons (Mỹ phẩm, Dịch vụ) to the cosmetics and services lists. The pale towel-and-leaves picture runs the whole window with square edges;
 *    the words sit on its empty middle.
 *  - `CosmeticsBanner` closes the COSMETICS list: "Tìm sản phẩm phù hợp với bạn", one line and ONE button to the contact page ("Tư vấn mỹ phẩm"), over its own picture (serum bottles, a cream and a gel on pink plinths).
 *    It does not lead back to the cosmetics list the visitor is on, does not open the chat (which has no public entry), books nothing and sends nothing. From 48 rem the words sit in the empty left part of the picture and
 *    the products stay on the right; below that, and at a large text size, the words stand above the picture instead of over it, so no product is cropped away.
 * Both pictures are decorative AI illustrations (`alt=""`, no words and no brand in them, never the shop and never a catalogue product). Their frames are as tall as their rule says, so nothing shifts when a picture loads,
 * and a picture is covered, never stretched. No parallax, no motion of its own: the buttons take the site's states.
 * The `sizes` say what the covered picture really measures, in rem like the frame's own least height (so both follow the browser's text size, as the media queries do): the home frame is at least 16 rem tall at 3 : 1, so the
 * picture is at least 48 rem wide (45 rem on a phone). Owner, 2026-11-01: the cosmetics frame is only as tall as the services strip (15.3125 rem) from 48 rem and shows the whole picture at 3 : 1 below that; a 3 : 1 picture
 * covered into a box at least 735 px wide and 245 px tall is always exactly as wide as the window (the window is 960 px or more there), and stacked it is the window wide at 3 : 1 as well, so the one `sizes` is `100vw` at every
 * width (it was 150 and 225 vw while the box was taller than its width allowed). The rule is checked in a browser against the file the browser picked (the rig `fit-dpr.py`), not assumed.
 */
const EXPLORE_SIZES = 'max(100vw, 48rem)';
const COSMETICS_SIZES = '100vw';

type Picture = typeof EXPLORE_BANNER | typeof COSMETICS_BANNER;

function BannerPicture({ picture, sizes }: { picture: Picture; sizes: string }) {
  const first = picture.sources[0];
  return (
    <ImageFrame
      src={first.url}
      srcSet={picture.sources.map((source) => `${source.url} ${String(source.width)}w`).join(', ')}
      sizes={sizes}
      width={picture.width}
      height={picture.height}
      alt=""
      ratio="16/9"
      holdCommit={false}
      loading="lazy"
      className="ls-ex-photo"
    />
  );
}

export function ExploreBanner({ locale, id }: { locale: Locale; id: string }) {
  const text = getSiteText(locale).exploreBanner;
  return (
    <section className="ls-ex-banner" data-variant="explore" aria-labelledby={id}>
      <BannerPicture picture={EXPLORE_BANNER} sizes={EXPLORE_SIZES} />
      <div className="ls-ex-body">
        <h2 className="ls-ex-title" id={id}>
          {text.title}
        </h2>
        <div className="ls-ex-actions">
          <Link
            href={`/${locale}/products`}
            prefetch
            transitionTypes={NAV_TRANSITION}
            className={buttonClass('primary', 'md', `ls-ex-link ${CTA_SHEEN}`)}
          >
            {text.cosmetics}
          </Link>
          <Link
            href={`/${locale}/services`}
            prefetch
            transitionTypes={NAV_TRANSITION}
            className={buttonClass('secondary', 'md', 'ls-ex-link')}
          >
            {text.services}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function CosmeticsBanner({ locale, id }: { locale: Locale; id: string }) {
  const text = getSiteText(locale).cosmeticsBanner;
  return (
    <section className="ls-ex-banner" data-variant="cosmetics" aria-labelledby={id}>
      <BannerPicture picture={COSMETICS_BANNER} sizes={COSMETICS_SIZES} />
      <div className="ls-ex-body">
        <h2 className="ls-ex-title" id={id}>
          {text.title}
        </h2>
        <p className="ls-ex-lead">{text.lead}</p>
        <div className="ls-ex-actions">
          <Link
            href={`/${locale}/contact`}
            prefetch
            transitionTypes={NAV_TRANSITION}
            className={buttonClass('primary', 'md', `ls-ex-link ${CTA_SHEEN}`)}
          >
            {text.cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
