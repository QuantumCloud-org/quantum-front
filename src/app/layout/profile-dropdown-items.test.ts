import { describe, expect, test } from 'bun:test'
import { profileDropdownSettingsItems } from '@/components/profile-dropdown-settings-items'

describe('profile dropdown settings items', () => {
  test('offers a change-password entry next to the profile entry', () => {
    expect(
      profileDropdownSettingsItems.map(({ label, to }) => ({ label, to }))
    ).toEqual([
      { label: '个人资料', to: '/settings' },
      { label: '修改密码', to: '/settings/password' },
    ])
  })
})
