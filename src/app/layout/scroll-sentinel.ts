/**
 * Reports whether the page has scrolled more than `threshold` pixels, using a
 * sentinel element at the page top instead of a per-frame scroll listener.
 * Returns a cleanup that stops observing.
 */
export function observeScrolledPast(
  sentinel: Element,
  threshold: number,
  onChange: (scrolled: boolean) => void,
  Observer: typeof IntersectionObserver = IntersectionObserver
) {
  // Extending the viewport top keeps the sentinel visible until the page has
  // scrolled past the threshold.
  const observer = new Observer(([entry]) => onChange(!entry.isIntersecting), {
    rootMargin: `${threshold}px 0px 0px 0px`,
  })
  observer.observe(sentinel)
  return () => observer.disconnect()
}
