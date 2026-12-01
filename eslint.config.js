import globals from 'globals'
import js from '@eslint/js'
import pluginQuery from '@tanstack/eslint-plugin-query'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig } from 'eslint/config'
import { readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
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
// Group root tests are integration tests spanning the group's sub-features.
const groupRootBoundaries = [...featureGroups].map((group) => ({
  ...featureRestriction(
    [`src/features/${group}/*.{ts,tsx}`],
    groupRootRegex(group) ?? '$'
  ),
  ignores: [`src/features/${group}/*.test.{ts,tsx}`],
}))

const featureSet = new Set(features)

// Feature owning a src-relative path: `system/dept` for sub-feature files,
// `monitor` for group root files, null outside src/features.
function featureOwner(path) {
  const [src, root, first, second] = path.split('/')
  if (src !== 'src' || root !== 'features' || !first) return null
  if (!featureGroups.has(first)) return first
  return featureSet.has(`${first}/${second}`) ? `${first}/${second}` : first
}

// no-restricted-imports only sees the import string, so `../dept/api` slips
// past the alias patterns; resolve relative imports against the file instead.
const noRelativeCrossFeature = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    const fileOwner = featureOwner(
      relative(import.meta.dirname, context.filename)
    )
    function check(node) {
      const source = node.source?.value
      if (!fileOwner || typeof source !== 'string' || !source.startsWith('.')) {
        return
      }
      const target = relative(
        import.meta.dirname,
        join(dirname(context.filename), source)
      )
      const targetOwner = featureOwner(target)
      if (
        targetOwner === null ||
        targetOwner === fileOwner ||
        targetOwner === fileOwner.split('/')[0]
      ) {
        return
      }
      context.report({ node: node.source, message: crossFeatureMessage })
    }
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    }
  },
}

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
    files: ['src/features/**/*.{ts,tsx}'],
    plugins: {
      boundaries: {
        rules: { 'no-relative-cross-feature': noRelativeCrossFeature },
      },
    },
    rules: { 'boundaries/no-relative-cross-feature': 'error' },
  },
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
