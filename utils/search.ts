// Search helpers for pickers. Kept free of React Native so they can be unit tested.

/** Lowercase, strip accents and unify apostrophes, so "cote" finds "Côte d’Ivoire". */
export function normalizeForSearch(text: string): string {
  let base = text;
  try {
    base = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch {
    // An engine without normalize() still searches, just accent-sensitively.
  }
  return base.replace(/[\u2018\u2019`]/g, "'").toLowerCase().trim();
}

export interface SearchableItem {
  key: string;
  label: string;
  /** Extra words that should also match, e.g. "usa" for United States. */
  keywords?: string;
}

/**
 * Filters items by a query. Items whose label (or a word in it) starts with
 * the query come first, then items that only contain it somewhere.
 * Original order is kept within each group.
 */
export function filterItems<T extends SearchableItem>(items: T[], query: string): T[] {
  const q = normalizeForSearch(query);
  if (!q) return items;
  const starts: T[] = [];
  const contains: T[] = [];
  for (const item of items) {
    const label = normalizeForSearch(item.label);
    const extra = item.keywords ? normalizeForSearch(item.keywords) : '';
    const words = `${label} ${extra}`.split(/[\s,()'-]+/);
    if (label.startsWith(q) || words.some((w) => w.startsWith(q))) {
      starts.push(item);
    } else if (label.includes(q) || extra.includes(q)) {
      contains.push(item);
    }
  }
  return [...starts, ...contains];
}
