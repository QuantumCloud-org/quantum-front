import type { ReactElement } from 'react'
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buttonVariants } from './button'
import { Checkbox } from './checkbox'
import { sidebarMenuButtonVariants } from './sidebar'
import { Switch } from './switch'

type ClassElement = ReactElement<{
  className?: string
  children?: ClassElement
}>

const pressedVariants = [
  'default',
  'destructive',
  'outline',
  'secondary',
  'ghost',
] as const

describe('press feedback classes', () => {
  test('buttons scale to 0.97 with a spring, except the link variant', () => {
    for (const variant of pressedVariants) {
      const classes = buttonVariants({ variant })
      expect(classes).toContain('active:not-disabled:scale-97')
      expect(classes).toContain('ease-spring')
    }

    expect(buttonVariants({ variant: 'link' })).not.toContain('scale-')
  })

  test('sidebar menu buttons scale to 0.98 with a spring', () => {
    const classes = sidebarMenuButtonVariants()

    expect(classes).toContain('active:not-disabled:scale-98')
    expect(classes).toContain('transition-[width,height,padding,scale]')
    expect(classes).toContain(
      'ease-[var(--ease-out),var(--ease-out),var(--ease-out),var(--ease-spring)]'
    )
    expect(classes.split(' ')).not.toContain('ease-spring')
  })

  test('switch thumb stretches while the enabled switch is pressed', () => {
    const root = Switch({}) as ClassElement
    const thumb = root.props.children as ClassElement

    expect(thumb.props.className).toContain(
      'group-enabled/switch:group-active/switch:scale-x-115'
    )
    expect(thumb.props.className).toContain('ease-spring')
    expect(thumb.props.className).toContain('motion-reduce:scale-none')
  })

  test('checkbox scales to 0.92 and pops its check in', () => {
    const root = Checkbox({}) as ClassElement
    const indicator = root.props.children as ClassElement

    expect(root.props.className).toContain('active:not-disabled:scale-92')
    expect(root.props.className).toContain('ease-spring')
    expect(indicator.props.className).toContain('starting:scale-50')
  })

  test('bulk actions toolbar uses motion tokens and skips hover scale under reduced motion', () => {
    const text = readFileSync(
      join(import.meta.dir, '../data-table/bulk-actions.tsx'),
      'utf8'
    )

    expect(text).not.toContain('transition-all')
    expect(text).not.toContain('duration-300')
    expect(text).toContain('duration-base')
    expect(text).toContain('motion-reduce:hover:scale-none')
  })

  test('ui components list transition properties explicitly', () => {
    const dir = import.meta.dir
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
      const text = readFileSync(join(dir, file), 'utf8')
      expect({ file, all: text.includes('transition-all') }).toEqual({
        file,
        all: false,
      })
    }
  })
})

// Tailwind 4 canonical spellings (what designSystem.canonicalizeCandidates
// suggests) that compile to the same CSS as the legacy forms they replace.
// rem/px arbitrary values are kept as written: html.elder sets an 18px root
// font size, so turning px into spacing steps would change the elder layout.
const legacySpellings: [string, RegExp][] = [
  ['bare data attribute: data-[x] -> data-x', /data-\[[a-z-]+\]/],
  ['descendant selector: [&_[x]] -> **:[[x]]', /\[&_\[[^\]]+\]\]:/],
  ['child selector: [&>[x]] -> *:[[x]]', /\[&>\[[^\]]+\]\]:/],
  ['CSS variable: -[var(--x)] -> -(--x)', /-\[var\(--[\w-]+\)\]/],
  ['spacing: calc(var(--spacing)*n) -> --spacing(n)', /calc\(var\(--spacing\)/],
  ['leading important: !x-y -> x-y!', /(^|[\s'"`:])![a-z]+-/],
  [
    'logical inset: start-/end- -> inset-s-/inset-e-',
    /(^|[\s'"`:])-?(start|end)-/,
  ],
  ['overflow-wrap: break-words -> wrap-break-word', /\bbreak-words\b/],
  [
    'rem on the spacing scale: -[8rem] -> -32',
    /\b(min-|max-)?(w|h|size|leading)-\[(\d+|\d*\.(0|125|25|375|5|625|75|875))rem\]/,
  ],
  ['calc spacing: _-_ -> -', /\[calc\([^\]]*_[-+]_/],
]

describe('tailwind canonical class names', () => {
  test('ui components use the Tailwind 4 canonical spelling', () => {
    const dir = import.meta.dir
    const found: string[] = []
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
      const text = readFileSync(join(dir, file), 'utf8')
      for (const [rule, pattern] of legacySpellings) {
        const match = text.match(pattern)
        if (match) found.push(`${file}: ${rule} (${match[0].trim()})`)
      }
    }
    expect(found).toEqual([])
  })
})
