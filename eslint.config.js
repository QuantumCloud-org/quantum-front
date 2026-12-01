import globals from 'globals'
import js from '@eslint/js'
import pluginQuery from '@tanstack/eslint-plugin-query'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig } from 'eslint/config'
import { readdirSync } from 'node:fs'
import tseslint from 'typescript-eslint'

// monitor/system group independent features one level deeper.
const featureGroups = new Set(['monitor', 'system'])

function listEntries(path) {
  return readdirSync(new URL(path, import.meta.url), { withFileTypes: true })
}

function listDirs(path) {
  return listEntries(path)
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
}

// Module names of a group's root files (e.g. monitor/log-clean.ts), shared by
// the group's sub-features.
function listGroupRootModules(group) {
  return listEntries(`./src/features/${group}/`)
    .filter((entry) => entry.isFile() && /^[^.]+\.tsx?$/.test(entry.name))
    .map((entry) => entry.name.replace(/\.tsx?$/, ''))
}

const features = listDirs('./src/features/').flatMap((name) =>
  featureGroups.has(name)
    ? listDirs(`./src/features/${name}/`).map((sub) => `${name}/${sub}`)
    : [name]
)

// Covers axios subpaths (axios/unsafe/...) as well as the bare package.
const axiosRestriction = {
  regex: '^axios(/|$)',
  message: 'Use the error helpers and types exported from @/lib instead.',
}

const crossFeatureMessage =
  'Features must not import other features; lift shared code to @/lib or @/app.'

function featureRestriction(files, allowedRegex) {
  return {
    files,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            axiosRestriction,
            {
              regex: `^@/features/(?!${allowedRegex})`,
              message: crossFeatureMessage,
            },
          ],
        },
      ],
    },
  }
}

// Alias of a group's root shared modules, e.g. `monitor/(log-clean)$`.
function groupRootRegex(group) {
  const modules = listGroupRootModules(group)
  return modules.length ? `${group}/(${modules.join('|')})$` : null
}

// Sub-features may also reach their group's root shared files by alias.
const featureBoundaries = features.map((feature) => {
  const groupRoot = feature.includes('/')
    ? groupRootRegex(feature.split('/')[0])
    : null
  return featureRestriction(
    [`src/features/${feature}/**/*.{ts,tsx}`],
    groupRoot ? `${feature}(/|$)|${groupRoot}` : `${feature}(/|$)`
  )
})

// Group root files (monitor/log-clean.ts) may only import their group root.
const groupRootBoundaries = [...featureGroups].map((group) =>
  featureRestriction(
    [`src/features/${group}/*.{ts,tsx}`],
    groupRootRegex(group) ?? '$'
  )
)

export default defineConfig(
  { ignores: ['dist', '.npm-cache', '.tmp', 'src/components/ui'] },
  {
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      ...pluginQuery.configs['flat/recommended'],
    ],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
      parserOptions: {
        project: [
          './tsconfig.app.json',
          './tsconfig.node.json',
          './tsconfig.test.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      'no-console': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      // Enforce type-only imports for TypeScript types
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'inline-type-imports',
          disallowTypeAnnotations: false,
        },
      ],
      // Prevent duplicate imports from the same module
      'no-duplicate-imports': 'error',
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [axiosRestriction] }],
    },
  },
  ...featureBoundaries,
  ...groupRootBoundaries,
  {
    files: [
      'src/lib/**/*.{ts,tsx}',
      'src/components/**/*.{ts,tsx}',
      'src/hooks/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/app', '@/app/**', '@/features', '@/features/**'],
              message:
                'Shared layers must not depend on @/app or @/features; inject via props or move the module.',
            },
          ],
        },
      ],
    },
  }
)
