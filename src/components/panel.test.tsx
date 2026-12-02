import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { Panel } from './panel'

describe('Panel', () => {
  test('header is the title plus actions, with no second line', () => {
    const markup = renderToStaticMarkup(
      <Panel title='字典项' actions={<button>添加</button>}>
        body
      </Panel>
    )
    const header = markup.slice(0, markup.indexOf('body'))

    expect(header).toMatch(/<h2[^>]*>字典项<\/h2>/)
    expect(header).toContain('<button>添加</button>')
    expect(markup).not.toContain('<p')
  })

  test('only the body scrolls and the footer is pinned below it', () => {
    const markup = renderToStaticMarkup(
      <Panel footer={<span>footer</span>}>body</Panel>
    )

    expect(markup).not.toContain('<h2')
    expect(markup).toMatch(/class="[^"]*\boverflow-auto\b/)
    expect(markup.indexOf('footer')).toBeGreaterThan(markup.indexOf('body'))
  })

  test('body keeps a usable height below the fit viewport', () => {
    const markup = renderToStaticMarkup(<Panel>body</Panel>)

    expect(markup).toContain('min-h-80')
    expect(markup).toContain('max-h-[32rem]')
    expect(markup).toContain('fit:max-h-none')
    expect(markup).toContain('min-h-min')
  })

  test('info and form panels size to content below the fit viewport', () => {
    const markup = renderToStaticMarkup(<Panel sizing='content'>body</Panel>)

    expect(markup).not.toContain('min-h-80')
    expect(markup).not.toContain('max-h-[32rem]')
    expect(markup).toContain('fit:min-h-40')
  })

  test('any table inside a panel keeps its header row pinned', () => {
    const markup = renderToStaticMarkup(<Panel>body</Panel>)

    expect(markup).toContain('[&amp;_thead]:sticky')
  })
})
