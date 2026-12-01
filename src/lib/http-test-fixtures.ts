// App lib stops at ES2023; this test-only helper runs on Bun, which ships ES2024.
/// <reference lib="es2024.promise" />
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from 'axios'

/** Creates a controllable axios response using the same rejection convention as XHR. */
export function reply(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown = null,
  headers: Record<string, string> = {}
): ReturnType<AxiosAdapter> {
  const response = {
    config,
    status,
    statusText: String(status),
    data,
    headers: new AxiosHeaders(headers),
  }
  return status < 400
    ? Promise.resolve(response)
    : Promise.reject(
        new AxiosError('测试响应', undefined, config, undefined, response)
      )
}

/** Creates a failed-request error carrying the given HTTP status and body. */
export function apiError(status: number, data: unknown = null) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('测试响应', undefined, config, undefined, {
    config,
    status,
    statusText: String(status),
    data,
    headers: {},
  })
}

export function gate() {
  const { promise: wait, resolve: release } = Promise.withResolvers<void>()
  return { wait, release }
}
