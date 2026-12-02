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
    expect(markup).toContain('min-h-0 flex-1 overflow-auto')
    expect(markup.indexOf('footer')).toBeGreaterThan(markup.indexOf('body'))
  })
})
