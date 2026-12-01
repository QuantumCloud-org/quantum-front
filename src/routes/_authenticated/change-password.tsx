import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { ForcedPasswordChange } from '@/features/settings/password/forced-password-change'

export const Route = createFileRoute('/_authenticated/change-password')({
  // The forced card is only for sessions the backend flagged; anyone else
  // (e.g. a stale ?redirect=/change-password after sign-out) gets the normal form.
  beforeLoad: () => {
    if (!useAuthStore.getState().passwordChangeRequired) {
      throw redirect({ to: '/settings/password', replace: true })
    }
  },
  component: ForcedPasswordChange,
})
