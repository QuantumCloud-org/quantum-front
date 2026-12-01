import { createFileRoute } from '@tanstack/react-router'
import { ForcedPasswordChange } from '@/features/settings/password/forced-password-change'

export const Route = createFileRoute('/_authenticated/change-password')({
  component: ForcedPasswordChange,
})
