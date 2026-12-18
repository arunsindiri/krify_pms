// @vitest-environment node
//
// Verifies, with a real production build, that the development-only component
// preview (src/dev) is not part of the shipped bundle: not its text, its route
// path, its fixtures or its CSS classes. A runtime flag alone would not prove
// that; this builds the app and inspects the output.
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import process from 'node:process'
import { join } from 'node:path'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

let outDir
let files

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? listFiles(join(dir, entry.name))
        : [join(dir, entry.name)],
    ),
  )
  return nested.flat()
}

beforeAll(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'krify-prod-build-'))
  // Vitest sets NODE_ENV to "test", and Vite then treats the build as
  // development (import.meta.env.DEV stays true). A real production build has
  // NODE_ENV=production.
  vi.stubEnv('NODE_ENV', 'production')
  await build({
    configFile: join(process.cwd(), 'vite.config.js'),
    mode: 'production',
    logLevel: 'silent',
    build: { outDir, emptyOutDir: true, reportCompressedSize: false },
  })
  files = await listFiles(outDir)
}, 60000)

afterAll(async () => {
  vi.unstubAllEnvs()
  await rm(outDir, { recursive: true, force: true })
})

describe('production build', () => {
  const text = async (predicate) =>
    (
      await Promise.all(
        files.filter(predicate).map((file) => readFile(file, 'utf8')),
      )
    ).join('\n')

  it('contains the application', async () => {
    const js = await text((file) => file.endsWith('.js'))
    expect(js).toContain('Welcome back!') // the login page
    expect(files.some((file) => file.endsWith('index.html'))).toBe(true)
  })

  it('does not contain the development preview page, route or fixtures', async () => {
    const everything = await text((file) => /\.(js|css|html)$/.test(file))
    for (const marker of [
      'Component preview',
      '__preview',
      'preview-missing-avatar',
      'Form dialog (initial focus)',
      'Development only. Not available',
      'filler content',
      'Application shell preview',
      'Preview Admin',
      // The TaskGrid ships now (the project routes); its preview-only strings do not.
      'Simulate server rejection',
      // DataGrid preview (src/dev/data-grid).
      'DataGrid preview (development only)',
      'Virtualization threshold',
      'No rows in this preview dataset.',
      'The synthetic data could not be loaded',
      // Admin fixture backend (src/dev/admin). The shared DataGrid itself now
      // ships, through the Admin Members screen.
      'Not part of the contract',
      'preview-request',
      'Preview failure',
      'Power BI - Analytics',
      'Regression Testing',
      'preview only: nothing is stored',
      'Billing Revamp',
      // Workspace Home fixtures (src/dev/workspace).
      'Roadscope Implementation',
      'Vinodini',
      'BU-1 Figma Workspace',
      // Task Details fixtures and preview notes (src/dev/project-list).
      'Requirement Document.pdf',
      'Create wireframes for User module',
      'the backend has no task, comment or file API yet',
      // Sample workspace source and catalogue (src/dev/workspace).
      'Sample data: ',
      'Creative Casting',
      'Sample workspace',
      'nothing was created (sample data)',
    ]) {
      expect(everything).not.toContain(marker)
    }
  })

  it('splits the Admin area into a lazy chunk the login page does not load', async () => {
    const scripts = files.filter((file) => file.endsWith('.js'))
    const contents = await Promise.all(
      scripts.map(async (file) => [file, await readFile(file, 'utf8')]),
    )
    // Strings that only the Admin screens contain. The DataGrid ("treegrid") is
    // shared by the Admin and workspace chunks, so it may sit in its own chunk;
    // it must not be in the entry either.
    const adminMarkers = ['Send invitation', 'Member details']
    const withMarkers = contents.filter(([, text]) =>
      adminMarkers.every((marker) => text.includes(marker)),
    )
    expect(withMarkers).toHaveLength(1)
    const [adminChunk] = withMarkers[0]
    // The entry script (the one index.html loads) must not be that chunk.
    const html = await readFile(join(outDir, 'index.html'), 'utf8')
    const entry = /src="\/assets\/([^"]+\.js)"/.exec(html)[1]
    expect(adminChunk.endsWith(entry)).toBe(false)
    const entryText = contents.find(([file]) => file.endsWith(entry))[1]
    for (const marker of [...adminMarkers, 'treegrid']) {
      expect(entryText).not.toContain(marker)
    }
    expect(entryText).toContain('Welcome back!') // the login page stays eager
  })

  it('does not emit CSS used only by the preview page', async () => {
    const css = await text((file) => file.endsWith('.css'))
    expect(css).not.toContain('max-w-4xl') // used only in src/dev
  })
})
