import { readdirSync } from 'node:fs'
import js from '@eslint/js'
import prettierConfig from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'

// Architecture dependency boundaries (see docs/architecture.md, section 9).
//
// Built-in rules only, no plugin. This is syntax-based enforcement of import
// SPECIFIERS, not resolved-path analysis, so it has known limits:
// - `no-restricted-imports` checks static imports, side-effect imports and
//   re-exports, but ESLint does not check dynamic `import()` with it. Literal
//   dynamic specifiers are covered by `no-restricted-syntax` selectors below.
// - Dynamic imports whose specifier is a variable or a template with
//   expressions cannot be analysed.
// - Relative specifiers are matched by the folder names they contain (a `../`
//   path with an `app` segment, for example), not by where they resolve to.
// - Circular dependencies are NOT detected.
// Each override below sets BOTH rules in full: when several config objects set
// the same rule, the last matching one replaces the earlier options, so every
// scope lists all of its own restrictions.
const escapeSlashes = (value) => value.replaceAll('/', '\\/')

const BOUNDARIES = {
  app: {
    alias: '@/app',
    segment: 'app',
    message:
      'Architecture rule: this code must not import from the application layer (src/app). Move the shared code into src/shared, or pass what it needs in from src/app through props or function arguments.',
  },
  modules: {
    alias: '@/modules',
    segment: 'modules',
    message:
      'Architecture rule: shared code must not import from business modules (src/modules). Keep reusable code in src/shared and let the module import it instead.',
  },
  test: {
    alias: '@/test',
    segment: 'test',
    message:
      'Architecture rule: production code must not import test-only infrastructure (src/test). Test helpers belong in test files only.',
  },
  dev: {
    alias: '@/dev',
    segment: 'dev',
    message:
      'Architecture rule: development-only preview code (src/dev) must not be imported by shared code or business modules. Only the guarded lazy import in src/app/routes may reference it.',
  },
  sharedUi: {
    alias: '@/shared/ui',
    segment: 'ui',
    message:
      'Architecture rule: shared infrastructure (config, API client, query client) must stay independent of presentation components. Keep the UI-specific code in src/shared/ui or src/app, and let it depend on the infrastructure instead. The only approved exception is ErrorBoundary importing ErrorFallback.',
  },
}

const relativeSegmentPattern = (segment) =>
  `^(?:\\.\\./)+(?:.*/)?${segment}(?:/|$)`

const boundaryRules = (boundaries) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: boundaries.flatMap(({ alias, segment, message }) => [
        { group: [alias, `${alias}/**`], message },
        { regex: relativeSegmentPattern(segment), message },
      ]),
    },
  ],
  'no-restricted-syntax': [
    'error',
    ...boundaries.flatMap(({ alias, segment, message }) => {
      const aliasRegex = `/^${escapeSlashes(alias)}(\\/|$)/`
      const relativeRegex = `/^(\\.\\.\\/)+(.*\\/)?${segment}(\\/|$)/`
      return [
        {
          selector: `ImportExpression[source.value=${aliasRegex}]`,
          message,
        },
        {
          selector: `ImportExpression[source.value=${relativeRegex}]`,
          message,
        },
        {
          selector: `ImportExpression > TemplateLiteral.source[expressions.length=0][quasis.0.value.cooked=${aliasRegex}]`,
          message,
        },
      ]
    }),
  ],
})

// Module public interfaces: code outside a module (src/app, and other modules)
// may import it only as `@/modules/<name>` (its index.js), never
// `@/modules/<name>/...`. A module may import its own internals through the
// alias. `self` is the module whose files the rules are for (none for src/app).
const publicInterfaceRules = (base, self) => {
  const message = self
    ? `Architecture rule: another module's internals must not be imported from module "${self}". Import it only through its public interface (@/modules/<name>) and add what is missing to that module's index.js.`
    : 'Architecture rule: a module must be imported only through its public interface (@/modules/<name>), never its internals (@/modules/<name>/...).'
  const group = self
    ? ['@/modules/*/**', `!@/modules/${self}/**`]
    : ['@/modules/*/**']
  const dynamic = self
    ? `/^@\\/modules\\/(?!${self}\\/)[^/]+\\//`
    : '/^@\\/modules\\/[^/]+\\//'
  return {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          ...(base?.['no-restricted-imports'][1].patterns ?? []),
          { group, message },
          { regex: relativeSegmentPattern('modules'), message },
        ],
      },
    ],
    'no-restricted-syntax': [
      'error',
      ...(base?.['no-restricted-syntax'].slice(1) ?? []),
      { selector: `ImportExpression[source.value=${dynamic}]`, message },
    ],
  }
}

// Boundaries apply to production files only; test files are not covered.
const PRODUCTION_ONLY = ['**/*.test.{js,jsx}', 'src/test/**']

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // Capitalised names are JSX components, which core ESLint cannot see as "used".
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    // Node-context config files.
    files: [
      'vite.config.js',
      'vite.api-proxy.js',
      'eslint.config.js',
      'playwright.config.js',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    // Shared layer: no application layer, no business modules, no test-only code.
    files: ['src/shared/**/*.{js,jsx}'],
    ignores: PRODUCTION_ONLY,
    rules: boundaryRules([
      BOUNDARIES.app,
      BOUNDARIES.modules,
      BOUNDARIES.test,
      BOUNDARIES.dev,
    ]),
  },
  {
    // The generic DataGrid (src/shared/ui/data-grid) must stay independent of
    // data fetching, client state, routing and every business concept, on top
    // of the shared-layer rules. It receives rows and callbacks and renders.
    files: ['src/shared/ui/data-grid/**/*.{js,jsx}'],
    ignores: PRODUCTION_ONLY,
    rules: (() => {
      const message =
        'Architecture rule: the shared DataGrid must not depend on the API client, server state, client state, routing or configuration. Pass data and callbacks in through props instead.'
      const base = boundaryRules([
        BOUNDARIES.app,
        BOUNDARIES.modules,
        BOUNDARIES.test,
        BOUNDARIES.dev,
        { alias: '@/shared/lib/api', segment: 'api', message },
        { alias: '@/shared/lib/query', segment: 'query', message },
        { alias: '@/shared/config', segment: 'config', message },
      ])
      return {
        ...base,
        'no-restricted-imports': [
          'error',
          {
            ...base['no-restricted-imports'][1],
            paths: [
              'axios',
              'react-redux',
              '@reduxjs/toolkit',
              '@tanstack/react-query',
              'react-router',
              'react-router-dom',
            ].map((name) => ({ name, message })),
          },
        ],
      }
    })(),
  },
  {
    // Shared infrastructure must also stay independent of presentation
    // components. ErrorBoundary.jsx is excluded below: it is the one approved
    // exception (it renders ErrorFallback), and the exclusion names that single
    // file, not its folder, so any other file in shared/lib/error stays
    // restricted. It still gets the shared-layer rules from the block above.
    files: [
      'src/shared/config/**/*.{js,jsx}',
      'src/shared/lib/api/**/*.{js,jsx}',
      'src/shared/lib/query/**/*.{js,jsx}',
      'src/shared/lib/error/**/*.{js,jsx}',
    ],
    ignores: [...PRODUCTION_ONLY, 'src/shared/lib/error/ErrorBoundary.jsx'],
    rules: boundaryRules([
      BOUNDARIES.app,
      BOUNDARIES.modules,
      BOUNDARIES.test,
      BOUNDARIES.dev,
      BOUNDARIES.sharedUi,
    ]),
  },
  {
    // The application layer composes modules through their public interfaces.
    files: ['src/app/**/*.{js,jsx}'],
    ignores: PRODUCTION_ONLY,
    rules: publicInterfaceRules(null, null),
  },
  // Business modules: no application layer, no development code, and other
  // modules only through their public interface. One block per module folder,
  // so a new module is covered as soon as its folder exists.
  ...readdirSync('src/modules', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => ({
      files: [`src/modules/${name}/**/*.{js,jsx}`],
      ignores: PRODUCTION_ONLY,
      rules: publicInterfaceRules(
        boundaryRules([BOUNDARIES.app, BOUNDARIES.dev]),
        name,
      ),
    })),
  {
    // Development-only preview code: independent of the application layer and
    // of business modules, so it can only demonstrate shared components.
    files: ['src/dev/**/*.{js,jsx}'],
    ignores: PRODUCTION_ONLY,
    rules: (() => {
      // Approved narrow exception: dev previews may import a business module
      // through its public interface (@/modules/<name>) so they consume the
      // same production components as the application. Deeper paths stay
      // forbidden.
      const message =
        'Architecture rule: development previews may import a business module only through its public interface (@/modules/<name>), never its internals.'
      const base = boundaryRules([BOUNDARIES.app])
      return {
        ...base,
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              ...base['no-restricted-imports'][1].patterns,
              { group: ['@/modules/*/**'], message },
              { regex: relativeSegmentPattern('modules'), message },
            ],
          },
        ],
        'no-restricted-syntax': [
          ...base['no-restricted-syntax'],
          {
            selector:
              'ImportExpression[source.value=/^@\\/modules\\/[^/]+\\//]',
            message,
          },
        ],
      }
    })(),
  },
  // Must stay last: turns off stylistic rules that conflict with Prettier.
  prettierConfig,
])
