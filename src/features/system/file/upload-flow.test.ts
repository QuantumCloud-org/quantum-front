import { describe, expect, test } from 'bun:test'
import { apiError } from '@/lib/http-test-fixtures'
import type { SysFile } from './model'
import {
  type UploadFlowApi,
  type UploadProgress,
  uploadWithDedupe,
} from './upload-flow'

const HASH = 'a'.repeat(64)
const file = new File(['hello'], 'hello.txt')
const uploaded = { id: 'u1' } as SysFile
const instantFile = { id: 'i1' } as SysFile

function fakeApi(options: { hit: boolean; instantError?: unknown }) {
  const calls: string[] = []
  const api: UploadFlowApi = {
    hash: async (_file, onProgress) => {
      calls.push('hash')
      onProgress(50)
      onProgress(100)
      return HASH
    },
    check: async (sha256, size) => {
      calls.push(`check:${sha256}:${size}`)
      return options.hit
    },
    instant: async (params) => {
      calls.push(
        `instant:${params.sha256}:${params.size}:${params.originalName}`
      )
      if (options.instantError) throw options.instantError
      return instantFile
    },
    upload: async (params) => {
      calls.push('upload')
      params.onProgress?.(30)
      params.onProgress?.(100)
      return uploaded
    },
  }
  return { api, calls }
}

describe('uploadWithDedupe', () => {
  test('check hit uses instant and skips upload', async () => {
    const { api, calls } = fakeApi({ hit: true })
    const result = await uploadWithDedupe(api, { file, bizType: 'other' })
    expect(result).toBe(instantFile)
    expect(calls).toEqual([
      'hash',
      `check:${HASH}:5`,
      `instant:${HASH}:5:hello.txt`,
    ])
  })

  test('instant 404 falls back to upload', async () => {
    const { api, calls } = fakeApi({ hit: true, instantError: apiError(404) })
    const result = await uploadWithDedupe(api, { file })
    expect(result).toBe(uploaded)
    expect(calls).toEqual([
      'hash',
      `check:${HASH}:5`,
      `instant:${HASH}:5:hello.txt`,
      'upload',
    ])
  })

  test('instant errors other than 404 propagate', async () => {
    const error = apiError(500)
    const { api, calls } = fakeApi({ hit: true, instantError: error })
    await expect(uploadWithDedupe(api, { file })).rejects.toBe(error)
    expect(calls).not.toContain('upload')
  })

  test('check miss uploads directly', async () => {
    const { api, calls } = fakeApi({ hit: false })
    const result = await uploadWithDedupe(api, { file })
    expect(result).toBe(uploaded)
    expect(calls).toEqual(['hash', `check:${HASH}:5`, 'upload'])
  })

  test('progress covers hashing then uploading', async () => {
    const { api } = fakeApi({ hit: false })
    const progress: UploadProgress[] = []
    await uploadWithDedupe(api, {
      file,
      onProgress: (next) => progress.push(next),
    })
    expect(progress).toEqual([
      { phase: 'hashing', percent: 50 },
      { phase: 'hashing', percent: 100 },
      { phase: 'uploading', percent: 30 },
      { phase: 'uploading', percent: 100 },
    ])
  })
})
