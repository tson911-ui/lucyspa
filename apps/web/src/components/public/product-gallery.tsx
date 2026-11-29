'use client';

import type { PublicSlideImage } from '@lucy-spa/contracts';
import { Dialog, FallbackImage, Icon, IconButton, useExitHold } from '@lucy-spa/ui';
import { useRef, useState } from 'react';
import { ProductImage } from './product-image';
import { SharedPhoto } from './shared-photo';

/**
 * The pictures of a product: one frame you can swipe (or scroll with the arrow keys once it has focus) and a row of small
 * pictures that jump to one. A product with no picture shows a quiet placeholder, never a made-up photo. With one picture
 * there is no row. v2 (DESIGN.md 18.0.3): the frame is a white mat, and a real picture opens a large view (a dialog: the arrows and Escape
 * work, focus returns to the button); it is never drawn for the placeholder.
 */
export function ProductGallery({
  images,
  shareName,
  label,
  thumbLabel,
  previousLabel,
  nextLabel,
  zoomLabel,
  closeLabel,
}: {
  images: readonly PublicSlideImage[];
  /** The first picture is the one a list card's photo travels to (the card names it the same). */
  shareName?: string | undefined;
  /** The frame's accessible name, e.g. "Ảnh sản phẩm". */
  label: string;
  /** With {n}: the name of the thumbnail that shows picture n. */
  thumbLabel: string;
  /** The names of the two arrow buttons (shown with several pictures). */
  previousLabel: string;
  nextLabel: string;
  /** The enlarge button's name and the large view's close button. */
  zoomLabel: string;
  closeLabel: string;
}) {
  const viewport = useRef<HTMLDivElement | null>(null);
  const [current, setCurrent] = useState(0);
  const [large, setLarge] = useState(false);
  const heldLarge = useExitHold(large);
  const zoomRef = useRef<HTMLButtonElement | null>(null);

  const show = (index: number) => {
    const element = viewport.current;
    if (!element) return;
    // A visitor who asked for less motion (or the off switch) gets the jump, not the glide.
    const still =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset['lsFx'] === 'off' ||
      document.documentElement.dataset['lsMotion'] === 'reduced';
    element.scrollTo({ left: index * element.clientWidth, behavior: still ? 'auto' : 'smooth' });
    setCurrent(index);
  };

  return (
    <div className="ls-prod-gallery">
      <div className="ls-prod-stage">
        <div
          ref={viewport}
          className="ls-prod-viewport"
          role="group"
          aria-roledescription="carousel"
          aria-label={label}
          tabIndex={images.length > 1 ? 0 : -1}
          onScroll={(event) => {
            const element = event.currentTarget;
            const index = Math.round(element.scrollLeft / Math.max(1, element.clientWidth));
            if (index !== current) setCurrent(index);
          }}
        >
          {images.length === 0 ? (
            // The flat placeholder has the frame of a real picture and the same name as the card's, so the card still travels into it.
            shareName ? (
              <SharedPhoto name={shareName}>
                <div className="ls-prod-slide" data-empty="true" aria-hidden="true">
                  <Icon name="droplet" size={24} />
                </div>
              </SharedPhoto>
            ) : (
              <div className="ls-prod-slide" data-empty="true" aria-hidden="true">
                <Icon name="droplet" size={24} />
              </div>
            )
          ) : (
            images.map((image, index) => {
              const slide = (
                <figure key={image.sources[0]?.url ?? index} className="ls-prod-slide">
                  <ProductImage
                    placeholderSize={48}
                    image={image}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    priority={index === 0}
                  />
                </figure>
              );
              return index === 0 && shareName ? (
                <SharedPhoto key={shareName} name={shareName}>
                  {slide}
                </SharedPhoto>
              ) : (
                slide
              );
            })
          )}
        </div>
        {images.length > 0 ? (
          <button
            ref={zoomRef}
            type="button"
            className="ls-prod-zoom"
            aria-label={zoomLabel}
            onClick={() => setLarge(true)}
          >
            <Icon name="maximize" size={20} aria-hidden="true" />
          </button>
        ) : null}
        {images.length > 1 ? (
          <>
            <IconButton
              className="ls-prod-arrow"
              data-side="start"
              icon="chevron-left"
              label={previousLabel}
              disabled={current <= 0}
              onClick={() => show(current - 1)}
            />
            <IconButton
              className="ls-prod-arrow"
              data-side="end"
              icon="chevron-right"
              label={nextLabel}
              disabled={current >= images.length - 1}
              onClick={() => show(current + 1)}
            />
          </>
        ) : null}
      </div>
      {heldLarge && images.length > 0 ? (
        <Dialog
          open={large}
          size="lg"
          title={label}
          closeLabel={closeLabel}
          className="ls-prod-large"
          onClose={() => {
            setLarge(false);
            // The dialog hands focus back to what opened it; the button is the one that did.
            zoomRef.current?.focus();
          }}
        >
          <figure className="ls-prod-large-frame">
            <ProductImage
              placeholderSize={48}
              image={images[Math.min(current, images.length - 1)]!}
              sizes="(min-width: 1024px) 900px, 100vw"
              priority
            />
          </figure>
          {images.length > 1 ? (
            <div className="ls-prod-large-nav">
              <IconButton
                icon="chevron-left"
                label={previousLabel}
                disabled={current <= 0}
                onClick={() => show(current - 1)}
              />
              <span aria-live="polite">{thumbLabel.replace('{n}', String(current + 1))}</span>
              <IconButton
                icon="chevron-right"
                label={nextLabel}
                disabled={current >= images.length - 1}
                onClick={() => show(current + 1)}
              />
            </div>
          ) : null}
        </Dialog>
      ) : null}
      {images.length > 1 ? (
        <div className="ls-prod-thumbs">
          {images.map((image, index) => (
            <button
              key={image.sources[0]?.url ?? index}
              type="button"
              className="ls-prod-thumb"
              aria-label={thumbLabel.replace('{n}', String(index + 1))}
              aria-current={index === current ? 'true' : undefined}
              onClick={() => show(index)}
            >
              {image.sources[0] ? (
                <FallbackImage
                  src={image.sources[0].url}
                  width={image.width}
                  height={image.height}
                  fallback={<Icon name="droplet" size={20} aria-hidden="true" />}
                />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
