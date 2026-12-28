import { useDeferredValue, useMemo } from 'react'

type FilterOptions<T> = {
  /** Text typed in the search box */
  query: string
  /** Text of an item that the search looks in. Keep it stable (define outside the component). */
  getSearchText: (item: T) => string
  /** Extra condition, e.g. kind === 'rim'. Wrap it in useCallback. */
  predicate?: (item: T) => boolean
}

/**
 * Memoized search + filter for big lists.
 *
 * - The lowercase search text of every item is built once, not on every key press.
 * - useDeferredValue keeps typing smooth: React updates the input first and
 *   recalculates the (slower) list right after.
 * - The result array keeps the same identity until something really changes,
 *   so memoized children do not re-render.
 */
export function useFilteredItems<T>(items: readonly T[], { query, getSearchText, predicate }: FilterOptions<T>) {
  const index = useMemo(() => items.map((item) => getSearchText(item).toLowerCase()), [items, getSearchText])

  const deferredQuery = useDeferredValue(query.trim().toLowerCase())
  const isStale = deferredQuery !== query.trim().toLowerCase()

  const results = useMemo(() => {
    if (!deferredQuery && !predicate) return items
    const words = deferredQuery.split(/\s+/).filter(Boolean)
    return items.filter((item, i) => {
      if (predicate && !predicate(item)) return false
      return words.every((word) => index[i].includes(word))
    })
  }, [items, index, deferredQuery, predicate])

  return { results, isStale }
}
