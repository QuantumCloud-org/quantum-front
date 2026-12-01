import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { sha256File } from './sha256-file'

describe('sha256File', () => {
  test('hashes an empty file', async () => {
    expect(await sha256File(new Blob([]))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    )
  })

  test('hashes a small file', async () => {
    expect(await sha256File(new Blob(['abc']))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    )
  })

  test('hashes across chunk boundaries', async () => {
    const text = 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'
    expect(await sha256File(new Blob([text]), { chunkSize: 7 })).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
    )
  })

  test('matches node crypto when size is not a chunk multiple', async () => {
    const bytes = new Uint8Array(10_000).map((_, i) => (i * 31) % 256)
    const expected = createHash('sha256').update(bytes).digest('hex')
    expect(await sha256File(new Blob([bytes]), { chunkSize: 4096 })).toBe(
      expected
    )
  })

  test('reports progress per chunk ending at 100', async () => {
    const progress: number[] = []
    await sha256File(new Blob(['0123456789']), {
      chunkSize: 4,
      onProgress: (percent) => progress.push(percent),
    })
    expect(progress).toEqual([40, 80, 100])
  })
})
