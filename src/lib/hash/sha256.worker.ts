import { sha256File } from './sha256-file'

export type Sha256WorkerMessage =
  | { type: 'progress'; percent: number }
  | { type: 'done'; hash: string }
  | { type: 'error'; message: string }

function reply(message: Sha256WorkerMessage) {
  self.postMessage(message)
}

self.onmessage = (event: MessageEvent<File>) => {
  sha256File(event.data, {
    onProgress: (percent) => reply({ type: 'progress', percent }),
  }).then(
    (hash) => reply({ type: 'done', hash }),
    (err: unknown) =>
      reply({
        type: 'error',
        message: err instanceof Error ? err.message : String(err),
      })
  )
}
