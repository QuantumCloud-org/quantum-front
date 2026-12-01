import { expect, test } from 'bun:test'
import { roleManagementSearchSchema } from './search-schema'

test('list filters normalize old arrays and whitespace before building query keys', () => {
  const roleSearch = roleManagementSearchSchema.parse({
    roleName: '  Operator ',
    status: ['active', 'inactive'],
  })
  expect(roleSearch).toMatchObject({
    roleName: 'Operator',
    status: ['active'],
  })
})
