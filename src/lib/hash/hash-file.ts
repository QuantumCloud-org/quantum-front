import type { Sha256WorkerMessage } from './sha256.worker'

/** Hashes a file off the main thread; resolves to lowercase hex SHA-256. */
export function hashFileInWorker(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const worker = new Worker(new URL('./sha256.worker.ts', import.meta.url), {
    type: 'module',
  })
  return new Promise<string>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<Sha256WorkerMessage>) => {
      const message = event.data
      if (message.type === 'progress') {
        onProgress?.(message.percent)
        return
      }
      if (message.type === 'done') resolve(message.hash)
      else reject(new Error(message.message))
      worker.terminate()
    }
    worker.onerror = (event) => {
      reject(new Error(event.message))
      worker.terminate()
    }
    worker.postMessage(file)
  })
}
