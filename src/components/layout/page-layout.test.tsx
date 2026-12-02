import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { Main } from './main'
import { PageHeader } from './page-header'

describe('Main', () => {
  test('fixed fills the remaining height without page scroll', () => {
    const markup = renderToStaticMarkup(<Main fixed />)

    expect(markup).toContain('data-layout="fixed"')
    expect(markup).toMatch(/class="[^"]*\bmin-h-0\b[^"]*\boverflow-hidden\b/)
    // Equal block padding gives the same top and bottom inset.
    expect(markup).toContain('py-6')
  })

  test('auto stays content height', () => {
    const markup = renderToStaticMarkup(<Main />)

    expect(markup).toContain('data-layout="auto"')
    expect(markup).not.toContain('overflow-hidden')
  })

  test('authenticated shell bounds a fixed page to the viewport', () => {
    const shell = readFileSync(
      new URL('../../app/layout/authenticated-layout.tsx', import.meta.url),
      'utf8'
    )

    expect(shell).toContain('has-data-[layout=fixed]:h-svh')
  })
})

describe('PageHeader', () => {
  test('renders title and actions with no description', () => {
    const markup = renderToStaticMarkup(
      <PageHeader title='字典管理' actions={<button>刷新缓存</button>} />
    )

    expect(markup).toMatch(/<h1[^>]*>字典管理<\/h1>/)
    expect(markup).toContain('<button>刷新缓存</button>')
    expect(markup).not.toContain('<p')
  })
})
