// The small version of the app: what is switched off stays out of sight, and what she asked to keep stays.

import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FEATURES, setFeatures } from './features'
import { autofillRecipe } from './review/apply'
import { buildOverview } from './review/overview'
import PrepTemplates from './prep/PrepTemplates'

let restore = () => {}
beforeEach(() => {
  restore = setFeatures({ shopping: false, ingredients: false, cooking: false, foodGroups: false, prepReview: false, autoPrep: false, importer: false, reviewNotes: false })
})
afterEach(() => {
  restore()
  cleanup()
})

describe('the switches', () => {
  it('are all on in tests unless a test turns them off, and are put back afterwards', () => {
    restore()
    expect(Object.values(FEATURES).every(Boolean)).toBe(true)
    restore = setFeatures({ shopping: false })
    expect(FEATURES.shopping).toBe(false)
    restore()
    expect(FEATURES.shopping).toBe(true)
  })
})

describe('approving a new OneNote page in the small version', () => {
  const doc = {
    title: 'مكرونة بشاميل',
    ingredient_groups: [{ name: null, items: [{ text: 'لحم مفروم' }, { text: 'مكرونة' }] }],
    steps: [],
    notes: [],
  }
  const deps = () => ({
    loadRecipe: vi.fn(async () => ({ doc })),
    bulkTag: vi.fn(async () => ({})),
    setFoodGroups: vi.fn(async () => undefined),
    saveTemplate: vi.fn(async () => 'id'),
  })

  it('writes the starting tags only: no prep steps and no food groups', async () => {
    const d = deps()
    const fill = await autofillRecipe('r1', d as never)
    expect(fill?.tags).toEqual(expect.arrayContaining(['لحم مفروم', 'بشاميل']))
    expect(d.bulkTag).toHaveBeenCalledTimes(1)
    expect(d.setFoodGroups).not.toHaveBeenCalled()
    expect(d.saveTemplate).not.toHaveBeenCalled()
    expect(fill?.prep).toEqual([])
    expect(fill?.groups).toEqual([])
  })

  it('still writes them when that part of the app is on', async () => {
    restore()
    const d = deps()
    await autofillRecipe('r1', d as never)
    expect(d.setFoodGroups.mock.calls.length + d.saveTemplate.mock.calls.length).toBeGreaterThan(0)
  })
})

describe('the review list in the small version', () => {
  const rows = () =>
    buildOverview({
      flags: [{ id: 'f1', recipe_id: 'r1', flag: 'added_from_onenote', status: 'open' }],
      recipes: [{ id: 'r1', title: 'وصفة', section: 'سلطات', custom_tags: [] }],
      lines: [],
      suggestions: [],
      templates: [{ id: 't1', recipe_id: 'r1', kind: 'wash_chop', timing: 'before_cooking', at_time: null, body: 'تقطيع الخضار: بصل', position: 1 }],
    })

  it('asks only about the name, the tags and approval: no missing ingredients, prep or cutting', () => {
    const [row] = rows()
    expect(row.problems).toEqual(['awaiting', 'no_tags'])
  })

  it('asks about them again when those parts are on', () => {
    restore()
    const [row] = rows()
    expect(row.problems).toEqual(expect.arrayContaining(['no_ingredients', 'cut_missing']))
  })
})

describe('prep on a recipe page', () => {
  const api = (templates: unknown[]) => ({
    listTemplates: vi.fn(async () => templates),
    saveTemplate: vi.fn(async () => 'id'),
    removeTemplate: vi.fn(async () => undefined),
  })

  it('is optional and closed while the recipe has none, with the button to add one', async () => {
    render(<PrepTemplates recipeId="r1" canEdit ingredientLines={[]} api={api([]) as never} />)
    expect(await screen.findByText('اختيارية')).toBeTruthy()
    const details = document.querySelector('details') as HTMLDetailsElement
    expect(details.open).toBe(false)
    expect(screen.getByRole('button', { name: 'أضيفي تجهيزًا' })).toBeTruthy()
  })

  it('is open, with a count, when the recipe has some', async () => {
    const t = { id: 't1', recipe_id: 'r1', kind: 'defrost', timing: 'day_before', at_time: null, body: 'أخرجي الدجاج', position: 0 }
    render(<PrepTemplates recipeId="r1" canEdit ingredientLines={[]} api={api([t]) as never} />)
    await waitFor(() => expect(screen.getByText('اختيارية (1)')).toBeTruthy())
    expect((document.querySelector('details') as HTMLDetailsElement).open).toBe(true)
  })
})
