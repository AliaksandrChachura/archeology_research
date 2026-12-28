import { useCallback, useLayoutEffect, useRef, useState } from 'react'

type VirtualizerOptions = {
  /** Number of rows */
  count: number
  /** Fixed height of one row in px (all rows must be the same height) */
  rowHeight: number
  /** Extra rows rendered above and below the visible area, so fast scrolling does not show gaps */
  overscan?: number
  /**
   * For grids: how many items fit in one row for a given container width.
   * `count` is then the number of items, and rows = ceil(count / columns).
   */
  getColumns?: (width: number) => number
}

/**
 * Core of list virtualization: works out which rows are visible inside a scroll
 * container, so only those (plus a few extra) are put in the DOM.
 *
 * 10 000 rows × 40 px = a 400 000 px tall list, but only ~20 rows are rendered.
 */
export function useVirtualizer({ count: itemCount, rowHeight, overscan = 6, getColumns }: VirtualizerOptions) {
  const scrollRef = useRef<HTMLDivElement>(null)
  // Store the index of the first visible row, not the raw scrollTop: React skips the
  // re-render when the value is unchanged, so scrolling inside one row costs nothing.
  const [firstVisible, setFirstVisible] = useState(0)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return

    const measure = () => setViewport({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(el)

    // Read scroll position at most once per animation frame
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setFirstVisible(Math.floor(el.scrollTop / rowHeight)))
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      resizeObserver.disconnect()
      el.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [rowHeight])

  const columns = getColumns ? Math.max(1, getColumns(viewport.width)) : 1
  const count = Math.ceil(itemCount / columns) // number of rows
  const visibleCount = Math.ceil(viewport.height / rowHeight)
  const startIndex = Math.max(0, Math.min(firstVisible, count - 1) - overscan)
  const endIndex = Math.min(count, firstVisible + visibleCount + overscan)

  const scrollToIndex = useCallback(
    (index: number) => scrollRef.current?.scrollTo({ top: index * rowHeight }),
    [rowHeight],
  )

  return {
    scrollRef,
    /** Full height of the list, keeps the scrollbar the right size */
    totalHeight: count * rowHeight,
    /** First row to render (inclusive) */
    startIndex,
    /** Last row to render (exclusive) */
    endIndex,
    /** Distance from the top to the first rendered row */
    offsetTop: startIndex * rowHeight,
    /** Items per row (always 1 for a plain list) */
    columns,
    /** Scrolls so that the given row is at the top */
    scrollToIndex,
  }
}
