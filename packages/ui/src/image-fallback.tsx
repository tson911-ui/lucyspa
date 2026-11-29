'use client';

import { useCallback, useState, type ImgHTMLAttributes, type ReactNode } from 'react';

/**
 * Whether the picture at `src` failed to load, so a neutral placeholder can take its place instead of the browser's broken-image
 * icon. It listens to `error` and also checks a picture that had already failed before React took over the page (a server-drawn
 * page whose image answered 404 before hydration never fires the event again). A new `src` starts fresh.
 */
export function useImageFailure(src: string | null | undefined) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = src != null && failedSrc === src;
  const ref = useCallback(
    (image: HTMLImageElement | null) => {
      if (image && src != null && image.complete && image.naturalWidth === 0) setFailedSrc(src);
    },
    [src],
  );
  const onError = useCallback(() => {
    if (src != null) setFailedSrc(src);
  }, [src]);
  return { failed, ref, onError };
}

const noop = () => undefined;

/**
 * A decorative picture that is replaced by `fallback` when it cannot be loaded. The caller's frame (its size, background and
 * centring) is unchanged, so a broken picture looks exactly like one that was never set.
 */
export function FallbackImage({
  src,
  fallback,
  alt = '',
  holdCommit = true,
  onLoad,
  ...rest
}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onError' | 'ref'> & {
  src: string;
  fallback: ReactNode;
  /**
   * React 19 holds the commit of a route change until a new `<img>` with a `src`, no `onLoad` and no `loading="lazy"` is decoded, and the route's `loading.tsx` shows its skeleton
   * while it waits (react-dom 19.3.0 `maySuspendCommit`). `false` gives the picture an `onLoad`, so it never holds a page change: the customer site passes it (Owner 2026-10-28, the
   * bottom tab bar flash; apps/web `PageImg` is the same rule for its own pictures). The default keeps what staff screens did before.
   */
  holdCommit?: boolean | undefined;
}) {
  const { failed, ref, onError } = useImageFailure(src);
  if (failed) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- this package cannot use next/image
    <img
      ref={ref}
      src={src}
      alt={alt}
      onError={onError}
      onLoad={holdCommit ? onLoad : (onLoad ?? noop)}
      {...rest}
    />
  );
}
