// @vitest-environment node
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

// jsdom does not apply stylesheets, so this pins the shared cursor and focus
// rules in the global stylesheet (they were checked in the browser): they are
// the one place that gives controls a pointer, disabled controls not-allowed
// and draggable elements grab, so screens never repeat them.
describe('global interaction styles', () => {
  it('declares pointer, not-allowed, grab and the focus ring in the base layer', async () => {
    const css = await readFile('src/shared/styles/index.css', 'utf8')
    const base = css.slice(css.indexOf('@layer base'))
    expect(base).toMatch(/button,[\s\S]*?\[role='tab'][\s\S]*?cursor: pointer/)
    expect(base).toMatch(
      /:disabled,\s*\[aria-disabled='true'\][\s\S]*?cursor: not-allowed/,
    )
    expect(base).toMatch(/\[draggable='true'\]\)\s*\{\s*cursor: grab/)
    expect(base).toMatch(
      /\[draggable='true'\]:active\)\s*\{\s*cursor: grabbing/,
    )
    expect(base).toMatch(
      /:focus-visible\s*\{\s*outline: 2px solid var\(--color-focus\)/,
    )
    // text fields keep the browser's text cursor: they are not in the pointer list
    expect(base.split('cursor: pointer')[0]).not.toMatch(/\btextarea\b/)
  })
})
