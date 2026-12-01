import { Navigate, Outlet, useLocation } from '@tanstack/react-router'
import { CHANGE_PASSWORD_PATH } from '@/app/auth/password-change-guard'
import { AuthenticatedLayout } from '@/app/layout/authenticated-layout'
import { useAuthStore } from '@/stores/auth-store'

/** Swaps the app shell for the bare forced password change page while it is required. */
export function AuthenticatedRoute() {
  const passwordChangeRequired = useAuthStore(
    (state) => state.passwordChangeRequired
  )
  const pathname = useLocation({ select: (location) => location.pathname })

  if (!passwordChangeRequired) return <AuthenticatedLayout />
  if (pathname !== CHANGE_PASSWORD_PATH) {
    return <Navigate to={CHANGE_PASSWORD_PATH} replace />
  }
  return <Outlet />
}
