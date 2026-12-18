import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

// Reuses the application's Vite configuration (the `@/` alias, React plugin)
// so tests resolve modules exactly as the app does, and adds test settings.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // DOM by default; pure-logic test files opt into Node with a
      // `// @vitest-environment node` comment at the top of the file.
      environment: 'jsdom',
      // Tests see what production shows (the API source), never the sample
      // workspace data that `vite` serves by default; the sample source has its own tests.
      env: { VITE_WORKSPACE_DATA: 'api' },
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}'],
      // Undo spies, stubbed environment variables and stubbed globals after
      // every test so nothing leaks between tests.
      restoreMocks: true,
      unstubEnvs: true,
      unstubGlobals: true,
      coverage: {
        provider: 'v8',
        // Listing the source files makes untested files appear in the report.
        include: ['src/**/*.{js,jsx}'],
        exclude: [
          'src/**/*.test.{js,jsx}',
          'src/test/**',
          // Benchmark entry (scratch tooling builds it; nothing to test).
          'src/dev/data-grid/bench/**',
        ],
        reporter: ['text', 'html', 'json-summary'],
        reportsDirectory: 'coverage',
      },
    },
  }),
)
