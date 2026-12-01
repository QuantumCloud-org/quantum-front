import { describe, expect, test } from 'bun:test'
import { buildDeptFormDefaults } from '@/features/system/dept/model'
import { buildMenuFormDefaults } from '@/features/system/menu/model'
import { editFormValues } from './edit-form-values'

const loaded = buildMenuFormDefaults({
  menuId: '7',
  version: '4',
  menuName: '旧菜单',
})
const refetched = buildMenuFormDefaults({
  menuId: '7',
  version: '5',
  menuName: '别人改过的菜单',
})

describe('edit form values', () => {
  test('a clean form follows the refetched record and its new version', () => {
    expect(editFormValues(loaded, refetched, { isDirty: false, id: '7' })).toBe(
      refetched
    )
  })

  test('a background refetch keeps the unsaved draft and its version', () => {
    expect(editFormValues(loaded, refetched, { isDirty: true, id: '7' })).toBe(
      loaded
    )
  })

  test('selecting another record replaces a draft of the previous one', () => {
    const other = buildDeptFormDefaults({ deptId: '9', version: '1' })
    const current = buildDeptFormDefaults({ deptId: '7', version: '4' })

    expect(editFormValues(current, other, { isDirty: true, id: '7' })).toBe(
      other
    )
  })

  test('a record that is still loading leaves the form alone', () => {
    expect(editFormValues(loaded, undefined, { isDirty: false, id: '7' })).toBe(
      loaded
    )
  })

  test('an identical refetch keeps the current values object', () => {
    expect(
      editFormValues(loaded, { ...loaded }, { isDirty: false, id: '7' })
    ).toBe(loaded)
  })
})

test('features sync forms through RHF values, not useEffect calling reset', async () => {
  const offenders: string[] = []
  for await (const path of new Bun.Glob('src/features/**/*.tsx').scan('.')) {
    const source = await Bun.file(path).text()
    const effects = source.match(/useEffect\(\(\) => \{[\s\S]*?\n {2}\}, \[/g)
    if (effects?.some((effect) => effect.includes('form.reset('))) {
      offenders.push(path)
    }
  }

  expect(offenders).toEqual([])
})
