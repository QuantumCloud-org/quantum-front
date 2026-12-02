import { afterEach, expect, test } from 'bun:test'
import { apiClient } from '@/lib/http'
import { reply } from '@/lib/http-test-fixtures'
import { uploadFile } from './api'

const defaultAdapter = apiClient.defaults.adapter
afterEach(() => {
  apiClient.defaults.adapter = defaultAdapter
})

test('上传不受全局请求超时限制', async () => {
  let timeout: number | undefined
  apiClient.defaults.adapter = (config) => {
    timeout = config.timeout
    return reply(config, 200, { code: 200, data: { id: '1' } })
  }
  await uploadFile({ file: new File(['x'], 'a.txt') })
  expect(timeout).toBe(0)
})
