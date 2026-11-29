import { FallbackImage, Icon } from '@lucy-spa/ui';

/**
 * The picture of a cart or checkout line (28 and 30 PNG pairs): the product's public rendition in a rounded square, or a quiet droplet on the
 * same square when the product has none (or the picture cannot be loaded), so every row keeps one height. Decorative: the name beside it is the text.
 */
export function ShopThumb({ src }: { src: string | null }) {
  const placeholder = <Icon name="droplet" size={24} aria-hidden="true" />;
  return (
    <span className="ls-sh-thumb-frame">
      {src ? (
        <FallbackImage
          src={src}
          width={112}
          height={112}
          loading="lazy"
          decoding="async"
          fallback={placeholder}
        />
      ) : (
        placeholder
      )}
    </span>
  );
}
