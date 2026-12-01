import { expect, setDefaultTimeout, test } from 'bun:test'

setDefaultTimeout(120_000)

test('modern-web-guidance legacy-scan reports no findings in src', async () => {
  const scan = Bun.spawn(
    ['npx', '-y', 'modern-web-guidance@latest', 'legacy-scan', 'src', '--json'],
    {
      env: { ...process.env, DISABLE_TELEMETRY: '1' },
      stdout: 'pipe',
      stderr: 'ignore',
    }
  )
  const output = await new Response(scan.stdout).text()

  expect(await scan.exited).toBe(0)
  expect(JSON.parse(output)).toMatchObject({ totalFindings: 0 })
})
