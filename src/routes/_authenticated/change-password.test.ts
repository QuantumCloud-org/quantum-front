import { isRedirect } from '@tanstack/react-router'
import { describe, expect, test } from 'bun:test'
import { useAuthStore } from '@/stores/auth-store'
import { Route } from './change-password'

type BeforeLoad = () => void

function runBeforeLoad() {
  const beforeLoad = Route.options.beforeLoad as unknown as BeforeLoad
  try {
    beforeLoad()
    return null
  } catch (error) {
    return error
  }
}

describe('/change-password guard', () => {
  test('sends sessions without a pending forced change to the normal form', () => {
    useAuthStore.getState().setPasswordChangeRequired(false)
    const result = runBeforeLoad()
    expect(isRedirect(result)).toBe(true)
    expect((result as { options: { to: string } }).options.to).toBe(
      '/settings/password'
    )
  })

  test('renders the forced card when the backend flagged the session', () => {
    useAuthStore.getState().setPasswordChangeRequired(true)
    expect(runBeforeLoad()).toBeNull()
    useAuthStore.getState().setPasswordChangeRequired(false)
  })
})
