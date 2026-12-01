import { expect, test } from 'bun:test'
import { hashFileInWorker } from './hash-file'

test('an already aborted signal rejects before starting a worker', async () => {
  const controller = new AbortController()
  controller.abort()

  await expect(
    hashFileInWorker(new File(['x'], 'x.txt'), undefined, controller.signal)
  ).rejects.toMatchObject({ name: 'AbortError' })
})
