import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { Main } from './main'
import { PageHeader } from './page-header'

describe('Main', () => {
  test('fixed fills the remaining height without page scroll', () => {
    const markup = renderToStaticMarkup(<Main fixed />)

    expect(markup).toContain('data-layout="fixed"')
    // Only wide and tall viewports pin the height; smaller ones scroll.
    expect(markup).toContain('fit:min-h-0')
    expect(markup).toContain('fit:overflow-y-auto')
    expect(markup).not.toMatch(/(^|[\s"])(min-h-0|grow|overflow-hidden)[\s"]/)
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

    expect(shell).toContain('fit:has-data-[layout=fixed]:h-svh')
    expect(shell).not.toMatch(/'has-data-\[layout=fixed\]:h-svh/)
  })
})

test('fit variant means lg width and at least 640px height', () => {
  const css = readFileSync(
    new URL('../../styles/index.css', import.meta.url),
    'utf8'
  )

  expect(css).toMatch(
    /@custom-variant fit \(@media \(width >= 64rem\) and \(height >= 40rem\)\)/
  )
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
