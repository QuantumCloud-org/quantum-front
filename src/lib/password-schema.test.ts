import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  newPasswordSchema,
  passwordChangeSchema,
  withinPasswordByteLimit,
} from './password-schema'

const valid = {
  oldPassword: 'old-pass-1',
  newPassword: 'new-pass-1',
  confirmPassword: 'new-pass-1',
}

function errorPaths(values: typeof valid) {
  const result = passwordChangeSchema.safeParse(values)
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join('.'))
}

describe('AC2 password schema', () => {
  test('accepts a valid change', () => {
    expect(errorPaths(valid)).toEqual([])
  })

  test('requires the old password', () => {
    expect(errorPaths({ ...valid, oldPassword: ' ' })).toEqual(['oldPassword'])
  })

  test('limits the new password to 8-20 characters', () => {
    const at = (newPassword: string) =>
      errorPaths({ ...valid, newPassword, confirmPassword: newPassword })
    expect(at('a'.repeat(7))).toEqual(['newPassword'])
    expect(at('a'.repeat(8))).toEqual([])
    expect(at('a'.repeat(20))).toEqual([])
    expect(at('a'.repeat(21))).toEqual(['newPassword'])
    expect(at(' '.repeat(8))).toEqual(['newPassword'])
  })

  test('limits the new password to 72 UTF-8 bytes', () => {
    expect(withinPasswordByteLimit('密'.repeat(24))).toBe(true)
    expect(withinPasswordByteLimit('密'.repeat(25))).toBe(false)
    expect(withinPasswordByteLimit('😀'.repeat(18))).toBe(true)
    expect(withinPasswordByteLimit('😀'.repeat(19))).toBe(false)
    const tooLong = '密'.repeat(25)
    expect(
      errorPaths({ ...valid, newPassword: tooLong, confirmPassword: tooLong })
    ).toContain('newPassword')
  })

  test('requires the confirmation to match', () => {
    expect(errorPaths({ ...valid, confirmPassword: 'new-pass-2' })).toEqual([
      'confirmPassword',
    ])
  })

  test('rejects reusing the old password', () => {
    expect(
      errorPaths({
        ...valid,
        newPassword: valid.oldPassword,
        confirmPassword: valid.oldPassword,
      })
    ).toEqual(['newPassword'])
  })
})

describe('admin password reset reuses the new-password rule', () => {
  test('applies the shared length and byte rules', () => {
    expect(newPasswordSchema.safeParse('new-pass-1').success).toBe(true)
    expect(newPasswordSchema.safeParse('short1').success).toBe(false)
    expect(newPasswordSchema.safeParse('a'.repeat(21)).success).toBe(false)
  })

  test('the reset dialog has no copy of the rule', () => {
    const dialog = readFileSync(
      new URL(
        '../features/system/user/components/users-reset-password-dialog.tsx',
        import.meta.url
      ),
      'utf8'
    )
    expect(dialog).toContain('newPasswordSchema')
    expect(dialog).not.toMatch(/\.(min|max)\((8|20)\b/)
  })
})
