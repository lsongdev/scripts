/**
 * Observe a loading target near a viewport or scroll root.
 * Returns an idempotent disposer. The caller owns loading state, errors and pagination.
 * Re-observe after each completed load if the target may still be visible.
 */
export function observeInfiniteScroll(target, onReach, {
  root = null, rootMargin = '0px 0px 200px 0px', signal,
  Observer = globalThis.IntersectionObserver,
} = {}) {
  if (signal?.aborted || !Observer) return () => {};
  let active = true;
  const observer = new Observer(entries => {
    if (!active || !entries.some(entry => entry.target === target && entry.isIntersecting)) return;
    onReach();
  }, { root, rootMargin });
  function dispose() {
    if (!active) return;
    active = false;
    observer.disconnect();
    signal?.removeEventListener('abort', dispose);
  }
  signal?.addEventListener('abort', dispose, { once: true });
  observer.observe(target);
  return dispose;
}
