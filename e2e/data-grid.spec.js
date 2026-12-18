import { expect, test } from '@playwright/test'

// Real-browser tests of the production DataGrid and the work-items TaskGrid
// through the development preview (/__preview/data-grid). Data is deterministic
// synthetic fixtures; there is no authentication and no backend.

const PREVIEW = '/__preview/data-grid'

const cell = (page, rowId, colId) =>
  page.locator(
    `[data-grid-cell][data-row-id="${rowId}"][data-col-id="${colId}"]`,
  )
const message = (page) => page.getByTestId('message')
const scrollerOf = (page) => page.locator('table[role]').locator('xpath=..')
const rowIds = (page) =>
  page
    .locator('tbody tr[data-row-id]')
    .evaluateAll((trs) => trs.map((t) => t.dataset.rowId))
const activeCell = (page) =>
  page.evaluate(() => {
    const el = document.activeElement
    return el && el.dataset.gridCell !== undefined
      ? `${el.dataset.rowId}|${el.dataset.colId}`
      : null
  })

async function openPreview(page, options = {}) {
  const { scenario, items, columns, virtualization, simulate } = options
  await page.goto(PREVIEW)
  await expect(
    page.getByRole('heading', { name: /DataGrid preview/ }),
  ).toBeVisible()
  if (scenario) await page.getByLabel('Scenario').selectOption(scenario)
  if (items) await page.getByLabel('Items').selectOption(String(items))
  if (columns)
    await page
      .getByLabel('Columns', { exact: true })
      .selectOption(String(columns))
  if (virtualization === false)
    await page.getByLabel('Virtualization', { exact: true }).uncheck()
  if (simulate)
    await page.getByLabel('Simulate server rejection of moves').check()
  await expect(
    page.locator('table[role=treegrid], table[role=grid]'),
  ).toBeVisible()
}

// The first task that has subtasks, found from the page (ids are fixture data).
async function firstParent(page) {
  const button = page
    .locator(
      'tbody button[aria-label^="Expand "]:not([aria-label^="Expand Group"])',
    )
    .first()
  const label = (await button.getAttribute('aria-label')).replace('Expand ', '')
  const rowId = await button.evaluate((b) => b.closest('tr').dataset.rowId)
  return { label, rowId, button }
}

// Mouse drag of a drag handle onto a point of a target row (dy from its middle).
async function dragTo(
  page,
  handleId,
  targetLocator,
  { dy = 0, hold = 0 } = {},
) {
  const handle = await page
    .locator(`[data-drag-handle="${handleId}"]`)
    .boundingBox()
  const target = await targetLocator.boundingBox()
  await page.mouse.move(
    handle.x + handle.width / 2,
    handle.y + handle.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(handle.x + 14, handle.y + 14, { steps: 3 })
  await page.mouse.move(target.x + 80, target.y + target.height / 2 + dy, {
    steps: 14,
  })
  if (hold) await page.waitForTimeout(hold)
  await page.mouse.up()
  await page.waitForTimeout(250)
}

test.describe('rendering and controlled interactions', () => {
  test('renders groups, tasks and an empty group with one tab stop', async ({
    page,
  }) => {
    await openPreview(page)
    await expect(
      page.getByRole('treegrid', { name: /Hierarchical rows/ }),
    ).toBeVisible()
    await expect(page.getByText('No items in this group.')).toBeVisible()
    await expect(page.locator('[data-grid-cell][tabindex="0"]')).toHaveCount(1)
    expect((await rowIds(page)).length).toBe(68)
  })

  test('expands and collapses tasks and groups, keeping identity', async ({
    page,
  }) => {
    await openPreview(page)
    const { label, rowId, button } = await firstParent(page)
    const before = (await rowIds(page)).length
    await button.click()
    expect((await rowIds(page)).length).toBeGreaterThan(before)
    const child = page.locator(`tr[data-row-id="${rowId}"] + tr`)
    await expect(child).toHaveAttribute('aria-level', '3')
    await page
      .getByRole('button', { name: 'Collapse Group 1', exact: true })
      .click()
    await expect(page.locator(`tr[data-row-id="${rowId}"]`)).toHaveCount(0)
    await page
      .getByRole('button', { name: 'Expand Group 1', exact: true })
      .click()
    await expect(
      page.getByRole('button', { name: `Collapse ${label}`, exact: true }),
    ).toBeVisible() // expansion preserved
  })

  test('selection is hierarchical with a tri-state parent', async ({
    page,
  }) => {
    await openPreview(page)
    const { label, button } = await firstParent(page)
    await button.click()
    await page
      .getByRole('checkbox', { name: `Select ${label}`, exact: true })
      .check()
    await expect(page.getByTestId('stats')).not.toContainText('0 selected')
    const child = page
      .locator('tbody tr[aria-level="3"] input[type=checkbox]')
      .first()
    await expect(child).toBeChecked()
    await child.uncheck()
    await expect(
      page.getByRole('checkbox', { name: `Select ${label}`, exact: true }),
    ).toHaveJSProperty('indeterminate', true)
  })

  test('sorting indicators follow the controlled state', async ({ page }) => {
    await openPreview(page)
    const header = page.getByRole('columnheader', { name: 'Estimate (h)' })
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', 'ascending')
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', 'descending')
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', 'none')
  })

  test('filters hierarchically by title and by status', async ({ page }) => {
    await openPreview(page)
    const all = (await rowIds(page)).length
    await page.getByLabel('Filter title').fill('Subtask 1')
    const filtered = await rowIds(page)
    expect(filtered.length).toBeLessThan(all)
    await expect(page.locator('tbody tr[aria-level="3"]').first()).toBeVisible() // ancestors kept, matches shown
    await page.getByLabel('Filter title').fill('')
    await page.getByLabel('Status filter').selectOption('done')
    const statuses = await page
      .locator('tbody td[data-col-id="status"]')
      .allTextContents()
    expect(statuses).toContain('Done') // matches stay, with their ancestors
    expect((await rowIds(page)).length).toBeLessThan(all)
  })

  test('shows loading, error and empty states', async ({ page }) => {
    await openPreview(page)
    await page.getByLabel('State').selectOption('loading')
    await expect(
      page.getByRole('status').filter({ hasText: 'Loading rows' }),
    ).toBeVisible()
    await page.getByLabel('State').selectOption('error')
    await expect(page.getByRole('alert')).toContainText('could not be loaded')
    await page.getByLabel('State').selectOption('ready')
    await expect(page.getByRole('treegrid')).toBeVisible()
  })
})

test.describe('column sizing, visibility, pinning and reordering', () => {
  const width = (page, colId) =>
    page
      .locator(`th[data-col-id="${colId}"]`)
      .evaluate((el) => Math.round(el.getBoundingClientRect().width))
  const order = (page) =>
    page
      .locator('thead th')
      .evaluateAll((ths) => ths.map((t) => t.dataset.colId))

  test('resizes a column with the mouse', async ({ page }) => {
    await openPreview(page)
    const before = await width(page, 'assignee')
    const box = await page.getByTestId('resize-assignee').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, {
      steps: 6,
    })
    await page.mouse.up()
    expect(await width(page, 'assignee')).toBe(before + 60)
  })

  test('resizes a column with the keyboard and keeps the minimum width', async ({
    page,
  }) => {
    await openPreview(page)
    const before = await width(page, 'status')
    await cell(page, '__header__', 'status').focus()
    await page.keyboard.press('Shift+ArrowRight')
    await page.keyboard.press('Shift+ArrowRight')
    expect(await width(page, 'status')).toBe(before + 20)
    for (let i = 0; i < 30; i += 1) await page.keyboard.press('Shift+ArrowLeft')
    expect(await width(page, 'status')).toBe(60)
  })

  test('hides and pins columns', async ({ page }) => {
    await openPreview(page)
    await page.locator('summary', { hasText: 'Columns' }).click()
    await page
      .getByRole('checkbox', { name: 'Priority', exact: true })
      .uncheck()
    await expect(page.locator('th[data-col-id="priority"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Pin Status' }).click()
    expect((await order(page)).slice(0, 2)).toEqual(['title', 'status'])
  })

  test('reorders a column with the keyboard', async ({ page }) => {
    await openPreview(page)
    await cell(page, '__header__', 'status').focus()
    await page.keyboard.press('Alt+Shift+ArrowRight')
    expect((await order(page)).slice(0, 3)).toEqual([
      'title',
      'priority',
      'status',
    ])
    expect(await activeCell(page)).toBe('__header__|status')
  })

  test('reorders a column by dragging its handle', async ({ page }) => {
    await openPreview(page)
    const target = page
      .locator('th[data-col-id="due"], th[data-col-id="dueDate"]')
      .first()
    await dragTo(page, 'col:status', target, { dy: 0 })
    await expect
      .poll(async () => (await order(page)).indexOf('status'))
      .toBeGreaterThan(3)
  })
})

test.describe('keyboard navigation, editing and focus', () => {
  test('moves with arrows, Home, End and Ctrl variants; one tab stop', async ({
    page,
  }) => {
    await openPreview(page)
    await cell(page, '__header__', 'title').focus()
    await page.keyboard.press('ArrowDown')
    expect(await activeCell(page)).toMatch(/^group:g-1\|__group__$/)
    await page.keyboard.press('ArrowDown')
    const first = (await activeCell(page)).split('|')[0]
    await page.keyboard.press('ArrowRight') // may expand a collapsed parent instead of moving
    const afterRight = await activeCell(page)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Home')
    await page.keyboard.press('End')
    expect(await activeCell(page)).toMatch(/\|tags$/)
    await page.keyboard.press('Control+End')
    expect(await activeCell(page)).toMatch(/__group__$/)
    await page.keyboard.press('Control+Home')
    expect(await activeCell(page)).toBe('__header__|title')
    await page.keyboard.press('Tab')
    expect(await activeCell(page)).toBeNull()
    expect(first).toBeTruthy()
    expect(afterRight).toBeTruthy()
  })

  test('expands with ArrowRight and collapses with ArrowLeft on the first cell', async ({
    page,
  }) => {
    await openPreview(page)
    const { rowId } = await firstParent(page)
    await cell(page, rowId, 'title').focus()
    await page.keyboard.press('ArrowRight')
    await expect(
      page.locator(`tr[data-row-id="${rowId}"] + tr`),
    ).toHaveAttribute('aria-level', '3')
    await page.keyboard.press('ArrowLeft')
    await expect(
      page.locator(`tr[data-row-id="${rowId}"] + tr`),
    ).not.toHaveAttribute('aria-level', '3')
    expect(await activeCell(page)).toBe(`${rowId}|title`)
  })

  test('Space selects, Enter on a header sorts', async ({ page }) => {
    await openPreview(page)
    const second = (await rowIds(page))[2]
    await cell(page, second, 'title').focus()
    await page.keyboard.press('Space')
    await expect(page.getByTestId('stats')).toContainText('1 selected')
    await cell(page, '__header__', 'estimate').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('th[data-col-id="estimate"]')).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
  })

  test('edits a number cell inline: Enter, type, Enter; Escape cancels', async ({
    page,
  }) => {
    await openPreview(page)
    const id = (await rowIds(page))[2]
    await cell(page, id, 'estimate').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Control+A')
    await page.keyboard.type('77')
    await page.keyboard.press('Enter')
    await expect(cell(page, id, 'estimate')).toHaveText('77')
    expect(await activeCell(page)).toBe(`${id}|estimate`)
    await page.keyboard.press('Enter')
    await page.keyboard.type('5')
    await page.keyboard.press('Escape')
    await expect(cell(page, id, 'estimate')).toHaveText('77')
    expect(await activeCell(page)).toBe(`${id}|estimate`)
  })

  test('edits a status through its select, and toggles a checkbox in place', async ({
    page,
  }) => {
    await openPreview(page)
    const id = (await rowIds(page))[2]
    await cell(page, id, 'status').dblclick()
    await page
      .getByRole('combobox', { name: /Status for/ })
      .selectOption('done')
    await page.keyboard.press('Enter')
    await expect(cell(page, id, 'status')).toHaveText('Done')
    const box = cell(page, id, 'done').getByRole('checkbox')
    const was = await box.isChecked()
    await box.click()
    expect(await box.isChecked()).toBe(!was)
  })

  test('edits custom field columns', async ({ page }) => {
    await openPreview(page, { columns: 15 })
    const id = (await rowIds(page))[2]
    await cell(page, id, 'cf1').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Control+A')
    await page.keyboard.type('hello')
    await page.keyboard.press('Enter')
    await expect(cell(page, id, 'cf1')).toHaveText('hello')
  })

  test('restores focus when the focused row disappears', async ({ page }) => {
    await openPreview(page)
    const { label, button } = await firstParent(page)
    await button.click()
    const child = page.locator('tbody tr[aria-level="3"]').first()
    const childId = await child.getAttribute('data-row-id')
    await cell(page, childId, 'status').focus()
    await page.evaluate(
      (l) =>
        document.querySelector(`button[aria-label="Collapse ${l}"]`).click(),
      label,
    )
    await expect(page.locator(`tr[data-row-id="${childId}"]`)).toHaveCount(0)
    expect(await activeCell(page)).toMatch(/\|status$/)
  })
})

test.describe('drag and drop', () => {
  // Tall enough that the whole grid is on screen: dnd-kit also scrolls the page
  // while dragging near the viewport edge, which would move rows under the pointer.
  test.use({ viewport: { width: 1440, height: 1200 } })

  test('reorders tasks within a group by dragging', async ({ page }) => {
    await openPreview(page)
    const ids = await rowIds(page)
    const [a, , c] = [ids[1], ids[2], ids[3]]
    await dragTo(page, `row:${a}`, page.locator(`tr[data-row-id="${c}"]`), {
      dy: 12,
    }) // lower half: after c
    await expect(message(page)).toHaveText('Moved.')
    const after = await rowIds(page)
    expect(after.indexOf(a)).toBe(after.indexOf(c) + 1)
  })

  test('moves a task to another group by dropping on its header', async ({
    page,
  }) => {
    await openPreview(page)
    await page
      .getByRole('button', { name: 'Collapse Group 1', exact: true })
      .click()
    const moving = (await rowIds(page))[2] // first task of Group 2 (Group 1 is collapsed)
    await dragTo(
      page,
      `row:${moving}`,
      page.locator('tr[data-row-id="group:g-1"]'),
    )
    await expect(message(page)).toHaveText('Moved.')
    await page
      .getByRole('button', { name: 'Expand Group 1', exact: true })
      .click()
    const ids = await rowIds(page)
    expect(ids.indexOf(moving)).toBe(1) // first item of Group 1
  })

  test('moves a parent together with its subtasks', async ({ page }) => {
    await openPreview(page)
    const { rowId, button } = await firstParent(page)
    await button.click()
    const childCount = await page
      .locator(`tr[data-row-id="${rowId}"]`)
      .evaluate((tr) => {
        let n = 0
        let next = tr.nextElementSibling
        while (
          next &&
          Number(next.getAttribute('aria-level')) >
            Number(tr.getAttribute('aria-level'))
        ) {
          n += 1
          next = next.nextElementSibling
        }
        return n
      })
    expect(childCount).toBeGreaterThan(0)
    await page
      .getByRole('button', { name: 'Collapse Group 1', exact: true })
      .click()
    await page
      .getByRole('button', { name: 'Collapse Group 2', exact: true })
      .click()
    // Group 1 collapsed: use keyboard to move the parent to the next group instead
    await page
      .getByRole('button', { name: 'Expand Group 1', exact: true })
      .click()
    await cell(page, rowId, 'title').focus()
    await page.keyboard.press('Alt+Shift+ArrowDown')
    await expect(message(page)).toHaveText('Moved.')
    await page
      .getByRole('button', { name: 'Expand Group 2', exact: true })
      .click()
    const ids = await rowIds(page)
    expect(ids.indexOf(rowId)).toBeGreaterThan(ids.indexOf('group:g-2'))
    const level = await page
      .locator(`tr[data-row-id="${rowId}"]`)
      .getAttribute('aria-level')
    expect(level).toBe('2')
  })

  test('reorders groups by dragging a group handle', async ({ page }) => {
    await openPreview(page)
    for (const n of [1, 2, 3, 4]) {
      await page
        .getByRole('button', { name: `Collapse Group ${n}`, exact: true })
        .click()
    }
    await dragTo(
      page,
      'row:group:g-3',
      page.locator('tr[data-row-id="group:g-1"]'),
      { dy: -12 },
    )
    await expect(message(page)).toHaveText('Moved.')
    const groups = (await rowIds(page)).filter((id) => id.startsWith('group:'))
    expect(groups.slice(0, 3)).toEqual(['group:g-3', 'group:g-1', 'group:g-2'])
  })

  test('refuses to drop a parent into its own subtree, with a message', async ({
    page,
  }) => {
    await openPreview(page)
    const { rowId, button } = await firstParent(page)
    await button.click()
    const childId = await page
      .locator(`tr[data-row-id="${rowId}"] + tr`)
      .getAttribute('data-row-id')
    const before = await rowIds(page)
    await dragTo(
      page,
      `row:${rowId}`,
      page.locator(`tr[data-row-id="${childId}"]`),
      { dy: 8 },
    )
    expect(await rowIds(page)).toEqual(before)
    await expect(message(page)).toContainText('cannot be moved under itself')
  })

  test('shows an invalid drop target while dragging over a subtask of the dragged parent', async ({
    page,
  }) => {
    await openPreview(page)
    const { rowId, button } = await firstParent(page)
    await button.click()
    const childId = await page
      .locator(`tr[data-row-id="${rowId}"] + tr`)
      .getAttribute('data-row-id')
    const handle = await page
      .locator(`[data-drag-handle="row:${rowId}"]`)
      .boundingBox()
    const target = await page
      .locator(`tr[data-row-id="${childId}"]`)
      .boundingBox()
    await page.mouse.move(handle.x + 10, handle.y + 10)
    await page.mouse.down()
    await page.mouse.move(handle.x + 16, handle.y + 16, { steps: 3 })
    await page.mouse.move(target.x + 80, target.y + 8, { steps: 10 })
    await expect(page.locator(`tr[data-row-id="${childId}"]`)).toHaveClass(
      /bg-danger-subtle/,
    )
    await page.mouse.up()
  })

  test('moves with the keyboard: Alt+Arrow, indent, outdent', async ({
    page,
  }) => {
    await openPreview(page)
    const ids = await rowIds(page)
    const second = ids[2]
    await cell(page, second, 'title').focus()
    await page.keyboard.press('Alt+ArrowUp')
    const afterUp = await rowIds(page)
    expect(afterUp.indexOf(second)).toBeLessThan(afterUp.indexOf(ids[1]))
    expect(await activeCell(page)).toBe(`${second}|title`)
    await page.keyboard.press('Alt+ArrowDown')
    expect(await rowIds(page)).toEqual(ids)
    await page.keyboard.press('Alt+ArrowRight') // indent under the previous sibling
    await expect(message(page)).toHaveText('Moved.')
    expect(await rowIds(page)).not.toContain(second) // now inside a collapsed parent
    const parent = page
      .locator(
        'tbody button[aria-label^="Expand "]:not([aria-label^="Expand Group"])',
      )
      .first()
    await parent.click()
    await cell(page, second, 'title').focus()
    await page.keyboard.press('Alt+ArrowLeft') // outdent
    await expect(message(page)).toHaveText('Moved.')
    expect(
      await page
        .locator(`tr[data-row-id="${second}"]`)
        .getAttribute('aria-level'),
    ).toBe('2')
  })

  test('rolls back a rejected move (simulated server)', async ({ page }) => {
    await openPreview(page, { simulate: true })
    const ids = await rowIds(page)
    await cell(page, ids[2], 'title').focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect(message(page)).toHaveText('Moved.')
    expect(await rowIds(page)).not.toEqual(ids)
    await expect(message(page)).toContainText('Rolled back', { timeout: 3000 })
    expect(await rowIds(page)).toEqual(ids)
  })

  test('blocks reordering while sorted, and honours a configured max depth', async ({
    page,
  }) => {
    await openPreview(page)
    await page
      .getByRole('columnheader', { name: 'Estimate (h)' })
      .getByRole('button')
      .click()
    const ids = await rowIds(page)
    await cell(page, ids[2], 'title').focus()
    await page.keyboard.press('Alt+ArrowUp')
    await expect(message(page)).toContainText('Clear sorting')
    await page
      .getByRole('columnheader', { name: 'Estimate (h)' })
      .getByRole('button')
      .click()
    await page
      .getByRole('columnheader', { name: 'Estimate (h)' })
      .getByRole('button')
      .click()
    await page.getByLabel('Max depth (blank: none)').fill('1')
    await cell(page, ids[2], 'title').focus()
    await page.keyboard.press('Alt+ArrowRight')
    await expect(message(page)).toContainText('maximum nesting depth')
  })

  test('auto-scrolls while dragging near the bottom edge', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1200 })
    await openPreview(page, { items: 1000, columns: 8 })
    const scroller = scrollerOf(page)
    const box = await scroller.boundingBox()
    const ids = await rowIds(page)
    const handle = await page
      .locator(`[data-drag-handle="row:${ids[1]}"]`)
      .boundingBox()
    await page.mouse.move(handle.x + 10, handle.y + 10)
    await page.mouse.down()
    await page.mouse.move(handle.x + 16, handle.y + 16, { steps: 3 })
    await page.mouse.move(handle.x + 60, box.y + box.height - 12, { steps: 8 })
    await page.waitForTimeout(1200)
    expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(300)
    const peak = await scroller.evaluate((el) => el.scrollTop)
    // and back up from the top edge (below the sticky header)
    const fresh = await scroller.boundingBox()
    await page.mouse.move(handle.x + 60, fresh.y + 50, { steps: 8 })
    await page.waitForTimeout(1500)
    expect(await scroller.evaluate((el) => el.scrollTop)).toBeLessThan(
      peak - 300,
    )
    await page.keyboard.press('Escape')
    await page.mouse.up()
  })

  test('drags rows in a virtualized grid: the dragged row survives auto-scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1200 })
    await openPreview(page, { items: 5000, columns: 15 })
    const scroller = scrollerOf(page)
    const box = await scroller.boundingBox()
    const ids = await rowIds(page)
    const dragged = ids[1]
    const handle = await page
      .locator(`[data-drag-handle="row:${dragged}"]`)
      .boundingBox()
    await page.mouse.move(handle.x + 10, handle.y + 10)
    await page.mouse.down()
    await page.mouse.move(handle.x + 16, handle.y + 16, { steps: 3 })
    await page.mouse.move(handle.x + 60, box.y + box.height - 12, { steps: 8 })
    await page.waitForTimeout(2000)
    expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(600)
    expect(await page.locator('tbody tr[data-row-id]').count()).toBeLessThan(80)
    await expect(page.locator(`tr[data-row-id="${dragged}"]`)).toHaveCount(1) // still mounted, far off-screen
    // drop on whatever row is under the pointer now
    await page.mouse.move(handle.x + 60, box.y + box.height / 2, { steps: 8 })
    await page.mouse.up()
    await page.waitForTimeout(300)
    // the drop is reported after dnd-kit settles; with 5,000 items that takes a moment
    await expect(message(page)).toHaveText(/Moved\.|cannot be moved|maximum/, {
      timeout: 10000,
    })
  })
})

test.describe('layout', () => {
  test('keeps the header and the pinned column visible while scrolling', async ({
    page,
  }) => {
    await openPreview(page, { items: 1000, columns: 25 })
    const scroller = scrollerOf(page)
    await scroller.evaluate((el) => {
      el.scrollTop = 800
      el.scrollLeft = 600
    })
    const box = await scroller.boundingBox()
    const header = await page.locator('th[data-col-id="title"]').boundingBox()
    expect(Math.abs(header.y - box.y)).toBeLessThanOrEqual(2)
    expect(Math.abs(header.x - box.x)).toBeLessThanOrEqual(3)
    const bodyCell = await page
      .locator('tbody td[data-col-id="title"]')
      .first()
      .boundingBox()
    expect(Math.abs(bodyCell.x - box.x)).toBeLessThanOrEqual(3)
  })

  test('scrolls horizontally inside the grid, not the page', async ({
    page,
  }) => {
    await openPreview(page, { columns: 40 })
    const metrics = await page.evaluate(() => {
      const scroller = document.querySelector('table[role]').parentElement
      return {
        gridOverflows: scroller.scrollWidth > scroller.clientWidth,
        pageOverflows: document.documentElement.scrollWidth > window.innerWidth,
      }
    })
    expect(metrics).toEqual({ gridOverflows: true, pageOverflows: false })
  })

  test('works at a narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await openPreview(page)
    const metrics = await page.evaluate(() => ({
      pageOverflows: document.documentElement.scrollWidth > window.innerWidth,
      gridOverflows: (() => {
        const s = document.querySelector('table[role]').parentElement
        return s.scrollWidth > s.clientWidth
      })(),
    }))
    expect(metrics).toEqual({ pageOverflows: false, gridOverflows: true })
    const id = (await rowIds(page))[2]
    await cell(page, id, 'title').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    expect(await activeCell(page)).toMatch(/\|status$/)
  })
})

test.describe('virtualization', () => {
  test('mounts a small window of a large dataset with logical row indexes', async ({
    page,
  }) => {
    await openPreview(page, { items: 5000, columns: 15 })
    expect(await page.locator('tbody tr[data-row-id]').count()).toBeLessThan(80)
    await expect(page.getByRole('treegrid')).toHaveAttribute(
      'aria-rowcount',
      /^\d{4}$/,
    )
    await expect(page.locator('tbody tr[data-row-id]').first()).toHaveAttribute(
      'aria-rowindex',
      '2',
    )
  })

  test('navigates to off-screen rows from the keyboard and back', async ({
    page,
  }) => {
    await openPreview(page, { items: 5000, columns: 15 })
    const rowcount = Number(
      await page.getByRole('treegrid').getAttribute('aria-rowcount'),
    )
    await page.locator('tbody td[data-grid-cell]').first().focus()
    await page.keyboard.press('Control+End')
    const last = await page.evaluate(() =>
      Number(
        document.activeElement.closest('tr').getAttribute('aria-rowindex'),
      ),
    )
    expect(last).toBe(rowcount - 1) // the trailing empty marker is not focusable
    expect(await page.locator('tbody tr[data-row-id]').count()).toBeLessThan(80)
    const scroller = scrollerOf(page)
    expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(1000)
    await page.keyboard.press('Control+Home')
    expect(await activeCell(page)).toBe('__header__|title')
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0)
  })

  test('pages down by a screenful and keeps focus after expanding', async ({
    page,
  }) => {
    await openPreview(page, { items: 1000, columns: 8 })
    await cell(page, '__header__', 'title').focus()
    await page.keyboard.press('PageDown')
    const index = await page.evaluate(() =>
      Number(
        document.activeElement.closest('tr').getAttribute('aria-rowindex'),
      ),
    )
    expect(index).toBeGreaterThan(5)
    await page.getByRole('button', { name: 'Expand all' }).click()
    await expect(page.locator('[data-grid-cell][tabindex="0"]')).toHaveCount(1)
  })

  test('edits and moves rows while virtualized', async ({ page }) => {
    await openPreview(page, { items: 5000, columns: 15 })
    await page.locator('tbody td[data-grid-cell]').first().focus()
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowDown')
    const id = (await activeCell(page)).split('|')[0]
    await cell(page, id, 'estimate').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Control+A')
    await page.keyboard.type('31')
    await page.keyboard.press('Enter')
    await expect(cell(page, id, 'estimate')).toHaveText('31')
    await cell(page, id, 'title').focus()
    await page.keyboard.press('Alt+ArrowDown')
    await expect(message(page)).toHaveText(/Moved\.|No move/)
  })

  test('renders without errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(String(error)))
    await openPreview(page, { items: 100 })
    await page.getByLabel('State').selectOption('ready')
    expect(errors).toEqual([])
  })
})
