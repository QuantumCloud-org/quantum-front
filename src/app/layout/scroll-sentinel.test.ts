import { expect, test } from 'bun:test'
import { observeScrolledPast } from './scroll-sentinel'

class FakeObserver {
  static last: FakeObserver
  observed: Element[] = []
  disconnected = false
  options?: IntersectionObserverInit

  constructor(
    readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit
  ) {
    this.options = options
    FakeObserver.last = this
  }

  observe(target: Element) {
    this.observed.push(target)
  }

  disconnect() {
    this.disconnected = true
  }

  emit(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    )
  }
}

test('reports scrolled once the page-top sentinel leaves the viewport', () => {
  const sentinel = {} as Element
  const changes: boolean[] = []

  const stop = observeScrolledPast(
    sentinel,
    10,
    (scrolled) => changes.push(scrolled),
    FakeObserver as unknown as typeof IntersectionObserver
  )
  const observer = FakeObserver.last
  observer.emit(false)
  observer.emit(true)
  stop()

  expect(observer.observed).toEqual([sentinel])
  expect(observer.options?.rootMargin).toBe('10px 0px 0px 0px')
  expect(changes).toEqual([true, false])
  expect(observer.disconnected).toBe(true)
})

test('header does not listen to scroll events', async () => {
  const source = await Bun.file(new URL('./header.tsx', import.meta.url)).text()

  expect(source).not.toContain("'scroll'")
  expect(source).toContain('observeScrolledPast')
})
