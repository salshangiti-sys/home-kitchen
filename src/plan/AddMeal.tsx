// Adding a meal to a day and slot: pick a recipe (searching the library) or write free text, with
// optional servings and the people it is for.

import { useEffect, useMemo, useState } from 'react'
import { Button } from '../ui'
import { matchesQuery, normalizeAr } from '../library/normalize'
import { inSection, sectionsOf } from '../library/sections'
import type { RecipeSummary } from '../library/api'
import { tintFor } from '../tints'
import type { NewMeal, Person } from './api'

interface Props {
  day: string
  slot: string
  people: Person[]
  loadRecipes: () => Promise<RecipeSummary[]>
  busy: boolean
  onAdd: (meal: NewMeal, title: string) => void // the title is for showing the meal while it waits to be sent
  onCancel: () => void
}

export default function AddMeal({ day, slot, people, loadRecipes, busy, onAdd, onCancel }: Props) {
  const [mode, setMode] = useState<'recipe' | 'text'>('recipe')
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null)
  const [section, setSection] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [chosenTags, setChosenTags] = useState<string[]>([]) // a recipe must have all of them
  const [picked, setPicked] = useState<RecipeSummary | null>(null)
  const [text, setText] = useState('')
  const [servings, setServings] = useState('')
  const [chosen, setChosen] = useState<string[]>([])

  useEffect(() => {
    loadRecipes().then(setRecipes, () => setRecipes([]))
  }, [loadRecipes])

  const sections = useMemo(() => sectionsOf(recipes ?? []), [recipes])
  // Sections first: nothing is listed until she picks a section, types a search or picks a tag. A search
  // looks in the picked section, or in all of them; tags narrow it further (every chosen tag must match).
  const searching = query.trim() !== '' || chosenTags.length > 0
  const inScope = useMemo(() => (recipes ?? []).filter((r) => section === null || inSection(r.section, section)), [recipes, section])
  const found = useMemo(
    () => inScope.filter((r) => chosenTags.every((t) => r.custom_tags?.includes(t)) && matchesQuery(r.search_norm || normalizeAr(r.title), query)),
    [inScope, query, chosenTags],
  )
  // Her tags, the most used first, to tap instead of typing.
  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of inScope) for (const name of r.custom_tags ?? []) counts.set(name, (counts.get(name) ?? 0) + 1)
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ar'))
  }, [inScope])
  const toggleTag = (name: string) => setChosenTags((c) => (c.includes(name) ? c.filter((t) => t !== name) : [...c, name]))
  const ready = mode === 'recipe' ? picked !== null : text.trim() !== ''
  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-accent p-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!ready) return
        onAdd(
          {
            day,
            slot,
            recipeId: mode === 'recipe' ? picked!.id : null,
            freeText: mode === 'text' ? text.trim() : null,
            servings: servings.trim() === '' ? null : Number(servings),
            people: chosen,
          },
          mode === 'recipe' ? picked!.title : text.trim(),
        )
      }}
    >
      <div role="tablist" className="flex gap-1 bg-surface p-1 rounded-2xl ring-1 ring-line">
        {([['recipe', 'وصفة'], ['text', 'نص حر']] as const).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => setMode(value)} className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-medium ${mode === value ? 'bg-accent text-on-accent' : 'text-muted'}`}>
            {label}
          </button>
        ))}
      </div>

      {mode === 'recipe' ? (
        <div className="flex flex-col gap-2">
          {picked ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-surface ring-1 ring-line">
              <span dir="auto" className="font-medium">{picked.title}</span>
              <Button kind="plain" onClick={() => setPicked(null)}>غيّري</Button>
            </div>
          ) : (
            <>
              <input type="search" dir="auto" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحثي عن وصفة…" aria-label="بحث عن وصفة" className="min-h-11 border border-line bg-bg px-3 text-base rounded-2xl" />
              {tags.length > 0 && (
                <div role="group" aria-label="الوسوم" className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
                  {chosenTags.length > 0 && (
                    <button type="button" onClick={() => setChosenTags([])} className="min-h-9 rounded-full border border-line px-3 text-sm">
                      إلغاء الوسوم ({chosenTags.length})
                    </button>
                  )}
                  {tags.map(([name, count]) => (
                    <button
                      key={name}
                      type="button"
                      dir="auto"
                      aria-pressed={chosenTags.includes(name)}
                      onClick={() => toggleTag(name)}
                      className={`min-h-9 rounded-full px-3 text-sm font-medium ${chosenTags.includes(name) ? 'bg-accent text-on-accent' : tintFor(name)}`}
                    >
                      #{name} ({count})
                    </button>
                  ))}
                </div>
              )}
              {recipes === null && <p className="text-sm text-muted">جارٍ التحميل…</p>}
              {recipes !== null && recipes.length === 0 && <p className="text-sm text-muted">لا وصفات في المكتبة بعد. يمكنك كتابة نص حر.</p>}
              {section !== null && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button kind="plain" onClick={() => setSection(null)}>← الأقسام</Button>
                  <span dir="auto" className="font-medium">{section}</span>
                </div>
              )}
              {section === null && !searching && recipes !== null && recipes.length > 0 && (
                <div role="group" aria-label="أقسام الوصفات" className="grid grid-cols-2 gap-2">
                  {sections.map(([name, count]) => (
                    <button key={name} type="button" onClick={() => setSection(name)} className="flex min-h-12 items-center justify-between gap-2 border border-line px-3 text-start rounded-2xl">
                      <span dir="auto" className="text-sm font-medium">{name}</span>
                      <span className="shrink-0 text-xs text-muted">{count}</span>
                    </button>
                  ))}
                </div>
              )}
              {(section !== null || searching) && recipes !== null && recipes.length > 0 && found.length === 0 && <p className="text-sm text-muted">لا نتائج.</p>}
              {(section !== null || searching) && (
                <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto">
                  {found.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => setPicked(r)} className="flex min-h-11 w-full items-center justify-between gap-2 border border-line px-3 text-start rounded-2xl">
                        <span dir="auto" className="truncate">{r.title}</span>
                        {section === null && <span dir="auto" className="shrink-0 text-xs text-muted">{r.section}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      ) : (
        <label className="flex flex-col gap-1 text-sm font-medium">
          الوجبة
          <input dir="auto" maxLength={120} value={text} onChange={(e) => setText(e.target.value)} placeholder="مثال: أرز أبيض وسلطة" className="min-h-11 border border-line bg-bg px-3 text-base font-normal rounded-2xl" />
        </label>
      )}

      <label className="flex flex-col gap-1 text-sm font-medium">
        عدد الحصص (اختياري)
        <input type="number" min="1" max="100" step="any" inputMode="decimal" value={servings} onChange={(e) => setServings(e.target.value)} className="min-h-11 border border-line bg-bg px-3 text-base font-normal rounded-2xl" />
      </label>

      {people.length > 0 && (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-sm font-medium">لمن؟ (اختياري)</legend>
          {people.map((p) => (
            <label key={p.id} className="flex min-h-11 items-center gap-2 border border-line px-3 text-sm rounded-2xl">
              <input type="checkbox" checked={chosen.includes(p.id)} onChange={() => toggle(p.id)} className="size-5 accent-[var(--accent)]" />
              {p.name}
            </label>
          ))}
        </fieldset>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !ready}>أضيفي إلى الخطة</Button>
        <Button kind="plain" onClick={onCancel}>إلغاء</Button>
      </div>
    </form>
  )
}
