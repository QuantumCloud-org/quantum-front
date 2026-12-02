import { z } from 'zod'

// Mirrors the backend PasswordConstraints and BcryptPasswords.MAX_BYTES.
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_MAX_LENGTH = 20
const PASSWORD_MAX_BYTES = 72

const encoder = new TextEncoder()

/** BCrypt ignores bytes past 72, so the backend rejects longer UTF-8 passwords. */
export function withinPasswordByteLimit(value: string) {
  return encoder.encode(value).length <= PASSWORD_MAX_BYTES
}

function notBlank(value: string) {
  return value.trim().length > 0
}

/** New-password rule shared by self-service change and the admin reset. */
export const newPasswordSchema = z
  .string()
  .refine(notBlank, '请输入新密码')
  .refine(
    (value) =>
      value.length >= PASSWORD_MIN_LENGTH &&
      value.length <= PASSWORD_MAX_LENGTH,
    `密码长度必须在${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH}之间`
  )
  .refine(
    withinPasswordByteLimit,
    `密码不能超过 ${PASSWORD_MAX_BYTES} 个 UTF-8 字节`
  )

/** Shared by the forced change page and the settings form. */
export const passwordChangeSchema = z
  .object({
    oldPassword: z.string().refine(notBlank, '请输入旧密码'),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.confirmPassword === values.newPassword, {
    error: '两次输入的密码不一致',
    path: ['confirmPassword'],
  })
  .refine((values) => values.newPassword !== values.oldPassword, {
    error: '新密码不能与旧密码相同',
    path: ['newPassword'],
  })

export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>
