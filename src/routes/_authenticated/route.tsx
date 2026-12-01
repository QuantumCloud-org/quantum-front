import { isAxiosError } from 'axios'
import { createFileRoute, redirect } from '@tanstack/react-router'
import {
  CHANGE_PASSWORD_PATH,
  mustRedirectToPasswordChange,
} from '@/app/auth/password-change-guard'
import { bootstrapAuthSession } from '@/app/auth/session'
import { AuthenticatedRoute } from '@/app/layout/authenticated-route'
import { navigationQueryOptions } from '@/app/navigation/api'
import { useAuthStore } from '@/stores/auth-store'
import { getApiErrorMessage } from '@/lib/api-error'
import { SessionClosedError } from '@/lib/http'
import { sanitizeRedirect } from '@/lib/sanitize-redirect'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context, location }) => {
    const authState = useAuthStore.getState()

    if (!authState.user) {
      try {
        await bootstrapAuthSession()
      } catch (error) {
        const status = isAxiosError(error) ? error.response?.status : undefined

        if (status === 401 || error instanceof SessionClosedError) {
          throw redirect({
            to: '/sign-in',
            search: { redirect: sanitizeRedirect(location.href) },
          })
        }

        if (status === 403) {
          throw redirect({
            to: '/403',
            search: {
              redirect: sanitizeRedirect(location.href),
              message: getApiErrorMessage(error, '账号已被禁用'),
            },
          })
        }

        throw error
      }
    }

    if (mustRedirectToPasswordChange(location.pathname)) {
      throw redirect({ to: CHANGE_PASSWORD_PATH, replace: true })
    }
    // The forced change page renders without the menu, which the backend rejects.
    if (useAuthStore.getState().passwordChangeRequired) return

    try {
      await context.queryClient.ensureQueryData(
        navigationQueryOptions(useAuthStore.getState().sessionGeneration)
      )
    } catch (error) {
      // A 40301 from the menu request marks the session mid-flight.
      if (mustRedirectToPasswordChange(location.pathname)) {
        throw redirect({ to: CHANGE_PASSWORD_PATH, replace: true })
      }
      throw error
    }
  },
  component: AuthenticatedRoute,
})
