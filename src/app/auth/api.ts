import { z } from 'zod'
import { queryOptions } from '@tanstack/react-query'
import { MOCK_DEMO_USER } from '@/app/mock/session-fixtures'
import type { ApiResult } from '@/types/api'
import type {
  AuthUser,
  CaptchaPayload,
  LoginCommand,
  LoginPayload,
} from '@/types/auth'
import { apiClient, unwrap } from '@/lib/http'
import { queryKeys } from '@/lib/query-keys'

// Only the fields the authorization path depends on. Loose so every other
// backend field passes through untouched.
const authUserSchema = z.looseObject({
  id: z.union([z.string(), z.number()]).transform(String),
  username: z.string().min(1),
  nickname: z.string().default(''),
  roles: z.array(z.string()).default([]),
  permissions: z.array(z.string()).default([]),
  canClearAuditLogs: z.boolean().default(false),
  pwdResetRequired: z.boolean().optional(),
})

/** The `/auth/info` user plus whether an admin-set password must be changed first. */
export type SessionUser = AuthUser & { pwdResetRequired?: boolean }

/**
 * Validates an `/auth/info` payload at the network trust boundary.
 *
 * @param payload - Raw `data` field of the backend response.
 * @returns The user, guaranteed to carry id / username / roles / permissions.
 * @throws {z.ZodError} When the payload is absent or lacks an identity, so the
 * caller fails closed instead of proceeding with a null user.
 */
export function parseAuthUser(payload: unknown): SessionUser {
  // Safe: the schema enforces every field AuthUser requires, and looseObject
  // preserves the optional ones the backend sends verbatim.
  return authUserSchema.parse(payload) as SessionUser
}

export async function fetchCaptcha() {
  return unwrap(apiClient.get<ApiResult<CaptchaPayload>>('/auth/captcha'))
}

export async function loginByPassword(payload: LoginCommand) {
  return unwrap(apiClient.post<ApiResult<LoginPayload>>('/auth/login', payload))
}

export async function fetchCurrentUser(
  signal?: AbortSignal
): Promise<SessionUser> {
  // Bare import.meta.env comparison (not a helper call) so a production build —
  // where vite pins the flag to 'false' — folds this to `if (false)` and
  // tree-shakes MOCK_DEMO_USER + fixtures out of the bundle. See src/lib/mock.
  if (import.meta.env.VITE_FEATURE_MOCK === 'true') {
    return MOCK_DEMO_USER
  }

  const data = await unwrap(
    apiClient.get<ApiResult<unknown>>('/auth/info', {
      signal,
    })
  )

  return parseAuthUser(data)
}

export function currentUserQueryOptions(generation: number) {
  return queryOptions({
    queryKey: queryKeys.currentUser(generation),
    queryFn: ({ signal }) => fetchCurrentUser(signal),
  })
}

export async function logoutCurrentUser() {
  return unwrap(apiClient.post<ApiResult<null>>('/auth/logout'))
}

export interface UpdateProfileCommand {
  version: string
  nickname: string
  email?: string
  phone?: string
  sex: number
  remark?: string
}

export async function updateProfile(payload: UpdateProfileCommand) {
  return unwrap(apiClient.put<ApiResult<null>>('/auth/info', payload))
}

export interface ChangePasswordCommand {
  oldPassword: string
  newPassword: string
}

/** On success the backend revokes every session of the user, this one included. */
export async function changeOwnPassword(payload: ChangePasswordCommand) {
  return unwrap(
    apiClient.put<ApiResult<null>>('/system/user/profile/password', payload)
  )
}
