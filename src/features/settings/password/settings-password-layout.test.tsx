import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from '@tanstack/react-router'
import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { SettingsPassword } from './index'

async function renderSettingsPassword() {
  const router = createRouter({
    routeTree: createRootRoute({ component: SettingsPassword }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  return renderToString(<RouterProvider router={router} />)
}

describe('settings password page layout', () => {
  test('wraps the form in a width-capped card', async () => {
    const html = await renderSettingsPassword()
    expect(html).toContain('data-slot="card"')
    expect(html).toMatch(/data-slot="card"[^>]*class="[^"]*max-w-md/)
  })

  test('right-aligns a non full-width submit button', async () => {
    const html = await renderSettingsPassword()
    expect(html).toMatch(
      /<div class="[^"]*flex justify-end[^"]*"><button[^>]*type="submit"/
    )
  })
})
