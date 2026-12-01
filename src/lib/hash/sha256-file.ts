import { createSHA256 } from 'hash-wasm'

const DEFAULT_CHUNK_SIZE = 4 * 1024 * 1024

export type Sha256FileOptions = {
  chunkSize?: number
  onProgress?: (percent: number) => void
}

/**
 * Streams a file through an incremental SHA-256 and returns lowercase hex.
 * Reads one chunk at a time so memory stays bounded by `chunkSize`, unlike
 * `crypto.subtle.digest`, which needs the whole file in memory.
 */
export async function sha256File(
  file: Blob,
  { chunkSize = DEFAULT_CHUNK_SIZE, onProgress }: Sha256FileOptions = {}
): Promise<string> {
  const hasher = await createSHA256()
  hasher.init()
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const end = Math.min(offset + chunkSize, file.size)
    const chunk = await file.slice(offset, end).arrayBuffer()
    hasher.update(new Uint8Array(chunk))
    onProgress?.(Math.round((end * 100) / file.size))
  }
  return hasher.digest('hex')
}
