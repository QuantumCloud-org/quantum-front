/**
 * Selectable font names; each maps to a `font-<name>` class. A new font also
 * needs `@font-face` rules in src/styles/fonts.css (files under public/fonts/)
 * and a `--font-<name>` entry in the `@theme inline` block of index.css.
 */
export const fonts = ['inter', 'manrope', 'system'] as const
