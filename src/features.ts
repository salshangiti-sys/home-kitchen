// Which parts of the app are switched on.
//
// The app started big (ingredients, shopping list, cook mode, cooking history, food groups, prep review)
// and is now used small: find a recipe by name or tag, plan the week, keep the freezer, check new
// OneNote recipes' name and tags, and add a prep step only where it is wanted.
//
// Nothing below was deleted. A switch set to false hides the screen or the section; the code, the data
// and the database stay as they were, so turning one on again brings it back. The full app before this
// change is also kept as the git tag `full-version-v1`.
//
// In tests every part is on, so the tests of the big app keep checking it; tests of the small app turn
// parts off with `setFeatures`.

export type Feature =
  | 'shopping' // «المقاضي», the week's shopping list and its button on the plan
  | 'ingredients' // «المقادير» review, ingredient lists on a recipe and on the review page
  | 'cooking' // cook mode and the cooking history on a recipe
  | 'foodGroups' // the food groups under each plan meal
  | 'prepReview' // «no prep» / «cut missing» as things to fix on the review page
  | 'autoPrep' // writing a starting set of prep steps and food groups when a new recipe is approved
  | 'importer' // «استيراد», the bulk file import
  | 'reviewNotes' // the export's review marks at the bottom of a recipe

const ALL_ON = import.meta.env.MODE === 'test'

export const FEATURES: Record<Feature, boolean> = {
  shopping: ALL_ON,
  ingredients: ALL_ON,
  cooking: ALL_ON,
  foodGroups: ALL_ON,
  prepReview: ALL_ON,
  autoPrep: ALL_ON,
  importer: ALL_ON,
  reviewNotes: ALL_ON,
}

// For tests: set some parts on or off, and get a function that puts them back.
export function setFeatures(changes: Partial<Record<Feature, boolean>>): () => void {
  const before = { ...FEATURES }
  Object.assign(FEATURES, changes)
  return () => Object.assign(FEATURES, before)
}
