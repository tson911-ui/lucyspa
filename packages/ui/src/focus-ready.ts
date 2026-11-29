/**
 * Moves the focus into a panel that has just opened, trying again for a few frames. A panel is hidden until its first placement is written, so the first frame's `focus()` can fall on a hidden element and do
 * nothing: under reduced motion (no animation to cover that frame) the focus then stayed on the trigger for good and the arrow keys had nothing to move (found by tracing the focus per frame, 2026-10-27).
 * Returns the function that cancels the wait.
 */
export function focusWhenReady(
  pick: () => HTMLElement | null | undefined,
  inside: () => HTMLElement | null,
  tries = 8,
): () => void {
  let handle = 0;
  let attempts = 0;
  const attempt = () => {
    const panel = inside();
    pick()?.focus();
    attempts += 1;
    if (attempts < tries && panel && !panel.contains(document.activeElement)) {
      handle = requestAnimationFrame(attempt);
    }
  };
  handle = requestAnimationFrame(attempt);
  return () => cancelAnimationFrame(handle);
}
