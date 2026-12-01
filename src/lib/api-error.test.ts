import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, test } from 'bun:test'
import { getApiErrorMessage } from './api-error'

const FALLBACK = '操作失败'

function axiosErrorWith(data: unknown, status = 400) {
  return new AxiosError('Request failed', undefined, undefined, undefined, {
    config: { headers: new AxiosHeaders() },
    data,
    headers: {},
    status,
    statusText: String(status),
  })
}

describe('getApiErrorMessage', () => {
  test('returns the backend message from the ApiResult body', () => {
    const error = axiosErrorWith({ code: 400, message: '文件不存在' })
    expect(getApiErrorMessage(error, FALLBACK)).toBe('文件不存在')
  })

  test('ignores the legacy msg field', () => {
    const error = axiosErrorWith({ code: 400, msg: '旧字段' })
    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK)
  })

  test('falls back when the axios error has no response', () => {
    const error = new AxiosError('Network Error', AxiosError.ERR_NETWORK)
    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK)
  })

  test('falls back for non-axios errors', () => {
    expect(getApiErrorMessage(new Error('boom'), FALLBACK)).toBe(FALLBACK)
    expect(getApiErrorMessage(undefined, FALLBACK)).toBe(FALLBACK)
  })

  test('falls back when the message is empty', () => {
    const error = axiosErrorWith({ code: 500, message: '' }, 500)
    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK)
  })

  test('falls back when the body is not an ApiResult', () => {
    expect(getApiErrorMessage(axiosErrorWith('<html>'), FALLBACK)).toBe(
      FALLBACK
    )
    expect(getApiErrorMessage(axiosErrorWith(null), FALLBACK)).toBe(FALLBACK)
  })
  test('falls back when the message is not a string', () => {
    for (const message of [42, { text: '错误' }, ['错误'], true]) {
      const error = axiosErrorWith({ code: 400, message })
      expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK)
    }
  })

  test('falls back when a blob download fails with a Blob body', () => {
    const body = new Blob(
      [JSON.stringify({ code: 500, message: '导出失败' })],
      {
        type: 'application/json',
      }
    )
    expect(getApiErrorMessage(axiosErrorWith(body, 500), FALLBACK)).toBe(
      FALLBACK
    )
  })
})
