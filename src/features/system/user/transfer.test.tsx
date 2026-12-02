import { afterEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { apiClient } from '@/lib/http'
import { reply } from '@/lib/http-test-fixtures'
import { getUserManagementAccess } from './access'
import { UsersImportResults } from './components/users-import-dialog'
import * as transferApi from './transfer-api'
import { exportUsers, importUsers } from './transfer-api'

const defaultAdapter = apiClient.defaults.adapter
afterEach(() => {
  apiClient.defaults.adapter = defaultAdapter
})

const file = new File(['test'], 'users.xlsx')
const failure = {
  row: 2,
  username: null,
  success: false,
  message: '<b>格式错误</b>',
}
const success = {
  row: 3,
  username: 'tester',
  success: true,
  message: '导入成功',
}

describe('用户导入和导出', () => {
  test('上传 Excel 和更新选项，返回逐行结果', async () => {
    apiClient.defaults.adapter = (config) => {
      expect(config.url).toBe('/system/user/import')
      expect(config.method).toBe('post')
      expect(config.headers.get('Content-Type')).toBe('multipart/form-data')
      const body = config.data as FormData
      expect(body.get('file')).toEqual(
        expect.objectContaining({ name: file.name, size: file.size })
      )
      expect(body.get('updateSupport')).toBe('true')
      return reply(config, 200, { code: 200, data: [success] })
    }
    await expect(importUsers(file, true)).resolves.toEqual([success])
  })

  for (const status of [200, 400]) {
    test(`HTTP ${status} 的回滚响应保留失败行`, async () => {
      apiClient.defaults.adapter = (config) =>
        reply(config, status, {
          code: 400,
          message: '数据有误',
          data: [failure],
        })
      await expect(importUsers(file, false)).resolves.toEqual([failure])
    })
  }

  test('没有逐行数据的导入失败保留服务端提示', async () => {
    apiClient.defaults.adapter = (config) =>
      reply(config, 200, { code: 500, message: '导入最多 1000 行' })
    await expect(importUsers(file, false)).rejects.toThrow('导入最多 1000 行')
  })

  test('消息和用户名使用文本渲染', () => {
    const markup = renderToStaticMarkup(
      <UsersImportResults
        rows={[failure, { ...success, username: '<i>tester</i>' }]}
      />
    )
    expect(markup).toContain('<td')
    expect(markup).toContain('>2</td>')
    expect(markup).toContain('>失败</td>')
    expect(markup).toContain('>成功</td>')
    expect(markup).toContain('&lt;b&gt;格式错误&lt;/b&gt;')
    expect(markup).toContain('&lt;i&gt;tester&lt;/i&gt;')
    expect(markup).not.toContain('<b>格式错误</b>')
  })

  test('导出使用当前筛选条件且覆盖全部分页', async () => {
    const blob = new Blob(['test spreadsheet'])
    apiClient.defaults.adapter = (config) => {
      expect(config.url).toBe('/system/user/export')
      expect(config.method).toBe('post')
      expect(config.responseType).toBe('blob')
      expect(config.params).toMatchObject({ username: 'tester' })
      expect(config.params).not.toHaveProperty('pageNum')
      expect(config.params).not.toHaveProperty('pageSize')
      return reply(config, 200, blob)
    }
    await expect(
      exportUsers({ username: 'tester', page: 2, pageSize: 50 })
    ).resolves.toBe(blob)
  })

  test('导入和导出不受全局请求超时限制', async () => {
    const timeouts: (number | undefined)[] = []
    apiClient.defaults.adapter = (config) => {
      timeouts.push(config.timeout)
      return config.url === '/system/user/import'
        ? reply(config, 200, { code: 200, data: [success] })
        : reply(config, 200, new Blob(['x']))
    }
    await importUsers(file, false)
    await exportUsers({})
    expect(timeouts).toEqual([0, 0])
  })

  test('导出按钮不显示行数上限', () => {
    // SSR reads the auth store's initial (signed-out) snapshot, so the
    // permission-gated button cannot be rendered here; check the source.
    const buttons = readFileSync(
      new URL('./components/users-primary-buttons.tsx', import.meta.url),
      'utf8'
    )
    expect(buttons).toContain("'导出中…' : '导出用户'")
    expect(buttons).not.toMatch(/最多|行）/)
  })

  test('导出超限时显示后端提示', async () => {
    const message = '导出最多 10000 行，请缩小查询范围'
    apiClient.defaults.adapter = (config) =>
      reply(
        config,
        400,
        new Blob([JSON.stringify({ message })], { type: 'application/json' })
      )
    await expect(exportUsers({})).rejects.toThrow(message)
  })

  test('导出返回 JSON 错误体时显示后端提示', async () => {
    const message = '超出导出上限'
    apiClient.defaults.adapter = (config) =>
      reply(
        config,
        200,
        new Blob([JSON.stringify({ code: 500, message })], {
          type: 'application/json',
        })
      )
    await expect(exportUsers({})).rejects.toThrow(message)
  })

  test('导入和导出权限独立，行数上限只由后端执行', () => {
    const user = { roles: [], permissions: ['system:user:import'] }
    expect(getUserManagementAccess(user)).toMatchObject({
      canImportUsers: true,
      canExportUsers: false,
    })
    expect(Object.keys(transferApi)).not.toContain('USER_IMPORT_LIMIT')
    expect(Object.keys(transferApi)).not.toContain('USER_EXPORT_LIMIT')
  })
})
