import { AxiosError, AxiosHeaders } from 'axios'
import { MutationObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { toast } from 'sonner'
import { createAppQueryClient } from './query-client'

function axiosErrorWith(status: number, data: unknown) {
  return new AxiosError('Request failed', undefined, undefined, undefined, {
    config: { headers: new AxiosHeaders() },
    data,
    headers: {},
    status,
    statusText: String(status),
  })
}

async function failMutation(error: unknown) {
  const observer = new MutationObserver(
    createAppQueryClient(() => null),
    {
      mutationFn: () => Promise.reject(error),
    }
  )
  await observer.mutate().catch(() => undefined)
}

let toastError: ReturnType<typeof spyOn<typeof toast, 'error'>>

beforeEach(() => {
  toastError = spyOn(toast, 'error').mockImplementation(() => 0)
})

afterEach(() => {
  toastError.mockRestore()
})

describe('global mutation onError', () => {
  test('toasts the backend message for mutations without their own onError', async () => {
    await failMutation(
      axiosErrorWith(400, { code: 400, message: '角色已存在' })
    )
    expect(toastError).toHaveBeenCalledWith('角色已存在')
  })

  test('toasts the 304 hint', async () => {
    await failMutation(axiosErrorWith(304, null))
    expect(toastError).toHaveBeenCalledWith('内容未修改。')
  })

  test('uses the generic fallback when the body has no message', async () => {
    await failMutation(Object.assign(new Error('boom'), { status: 204 }))
    expect(toastError).toHaveBeenCalledWith('操作失败，请稍后重试。')
  })
})
