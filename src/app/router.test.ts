import { QueryClient } from '@tanstack/react-query'
import { type ParsedLocation } from '@tanstack/react-router'
import { describe, expect, test } from 'bun:test'
import { createAppRouter } from './router'

// The gate only reads pathChanged, so an empty location is enough.
const change = (pathChanged: boolean) => ({
  toLocation: {} as ParsedLocation,
  pathChanged,
  hrefChanged: true,
  hashChanged: false,
})

describe('app router', () => {
  test('starts view transitions only when the pathname changes', () => {
    const router = createAppRouter(new QueryClient())
    const transition = router.options.defaultViewTransition
    const types = typeof transition === 'object' ? transition.types : undefined

    expect(typeof types).toBe('function')
    if (typeof types !== 'function') return
    expect(types(change(true))).toEqual([])
    expect(types(change(false))).toBe(false)
  })
})
