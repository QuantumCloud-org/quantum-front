import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { QueryClient } from '@tanstack/react-query'
import { AppProviders } from '@/app/providers'
import { describe, expect, test } from 'bun:test'
import { MotionConfig } from 'motion/react'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { duration, spring } from '@/lib/motion'

const themeCss = readFileSync(join(import.meta.dir, 'theme.css'), 'utf8')
const uiDir = join(import.meta.dir, '../components/ui')
const uiSources = readdirSync(uiDir)
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => ({ file, text: readFileSync(join(uiDir, file), 'utf8') }))

function declaration(css: string, name: string) {
  const match = css.match(new RegExp(`${name}:\\s*([^;]+);`))
  return match?.[1].trim()
}

function springStops() {
  const value = declaration(themeCss, '--ease-spring') ?? ''
  const body = value.match(/^linear\(([^)]+)\)$/)?.[1] ?? ''
  return body.split(',').map((stop) => Number(stop.trim()))
}

function springPosition(seconds: number) {
  const omega = Math.sqrt(spring.stiffness / spring.mass)
  const zeta = spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass))
  const omegaD = omega * Math.sqrt(1 - zeta * zeta)
  const decay = Math.exp(-zeta * omega * seconds)
  return (
    1 -
    decay *
      (Math.cos(omegaD * seconds) +
        (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(omegaD * seconds))
  )
}

function findElement(node: ReactNode, type: unknown): ReactElement | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, type)
      if (found) return found
    }
    return null
  }
  if (!isValidElement(node)) return null
  if (node.type === type) return node
  const element = node as ReactElement<{ children?: ReactNode }>
  return findElement(element.props.children, type)
}

describe('motion tokens', () => {
  test('defines duration tokens that lib/motion mirrors', () => {
    expect(declaration(themeCss, '--dur-fast')).toBe(
      `${duration.fast * 1000}ms`
    )
    expect(declaration(themeCss, '--dur-base')).toBe(
      `${duration.base * 1000}ms`
    )
    expect(declaration(themeCss, '--dur-slow')).toBe(
      `${duration.slow * 1000}ms`
    )
  })

  test('exposes durations and easings as Tailwind utilities', () => {
    expect(declaration(themeCss, '--transition-duration-fast')).toBe(
      'var(--dur-fast)'
    )
    expect(declaration(themeCss, '--transition-duration-base')).toBe(
      'var(--dur-base)'
    )
    expect(declaration(themeCss, '--transition-duration-slow')).toBe(
      'var(--dur-slow)'
    )
    expect(declaration(themeCss, '--default-transition-duration')).toBe(
      'var(--dur-fast)'
    )
    expect(declaration(themeCss, '--ease-out')).toStartWith('cubic-bezier(')
    expect(declaration(themeCss, '--ease-in')).toStartWith('cubic-bezier(')
  })

  test('samples a lightly overshooting spring that lib/motion reproduces', () => {
    const stops = springStops()

    expect(stops.length).toBeGreaterThanOrEqual(20)
    expect(stops.length).toBeLessThanOrEqual(30)
    expect(stops[0]).toBe(0)
    expect(stops.at(-1)).toBe(1)
    expect(Math.max(...stops)).toBeGreaterThan(1.02)
    expect(Math.max(...stops)).toBeLessThan(1.08)

    stops.forEach((stop, index) => {
      const seconds = (index / (stops.length - 1)) * duration.base
      expect(Math.abs(stop - springPosition(seconds))).toBeLessThan(0.005)
    })
  })

  test('zeroes token durations and press scale under reduced motion', () => {
    const block =
      themeCss.match(
        /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/
      )?.[1] ?? ''

    expect(declaration(block, '--dur-fast')).toBe('0ms')
    expect(declaration(block, '--dur-base')).toBe('0ms')
    expect(declaration(block, '--dur-slow')).toBe('0ms')
    expect(block).toMatch(/scale:\s*none !important/)
  })

  test('mounts MotionConfig reducedMotion="user" at the provider root', () => {
    const element = AppProviders({
      children: null,
      queryClient: new QueryClient(),
    })
    const config = findElement(element, MotionConfig) as ReactElement<{
      reducedMotion?: string
    }> | null

    expect(config?.props.reducedMotion).toBe('user')
  })

  test('ui components carry no hard-coded durations', () => {
    for (const { file, text } of uiSources) {
      expect({ file, matches: text.match(/\bduration-\d+/g) }).toEqual({
        file,
        matches: null,
      })
      expect({ file, matches: text.match(/duration:\s*[\d.]+/g) }).toEqual({
        file,
        matches: null,
      })
    }
  })
})
