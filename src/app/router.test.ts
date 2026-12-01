import { QueryClient } from '@tanstack/react-query'
import { describe, expect, test } from 'bun:test'
import { createAppRouter } from './router'

describe('app router', () => {
  test('enables view transitions for every navigation', () => {
    const router = createAppRouter(new QueryClient())

    expect(router.options.defaultViewTransition).toBe(true)
  })
})
