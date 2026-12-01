import type { Transition } from 'motion/react'

/** Durations in seconds; mirror `--dur-*` in src/styles/theme.css. */
export const duration = {
  fast: 0.12,
  base: 0.2,
  slow: 0.32,
} as const

/**
 * Damped spring behind `--ease-spring` played over `--dur-base`.
 * Damping ratio 0.7, natural frequency 10 rad per curve length,
 * i.e. 10 / 0.2s = 50 rad/s: stiffness = 50², damping = 2 * 0.7 * 50.
 */
export const spring = {
  type: 'spring',
  stiffness: 2500,
  damping: 70,
  mass: 1,
} as const satisfies Transition
