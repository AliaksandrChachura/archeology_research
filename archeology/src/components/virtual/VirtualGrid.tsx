import { useCallback, useEffect, type Key, type ReactNode } from 'react'
import { useVirtualizer } from './useVirtualizer'
import './virtual.css'

const GRID_PADDING = 16 // matches .vgrid__window padding in virtual.css

type VirtualGridProps<T> = {
  items: readonly T[]
  /** Smallest width of one card; the grid fits as many columns as the width allows */
  minColumnWidth: number
  /** Height of one card in px */
  itemHeight: number
  gap?: number
  height: number | string
  getKey: (item: T, index: number) => Key
  /** Keep this stable with useCallback and return a memo() component for best speed */
  renderItem: (item: T, index: number) => ReactNode
  ariaLabel: string
  overscan?: number
  emptyText?: ReactNode
  /** When this value changes the grid scrolls back to the top (e.g. pass the search query) */
  resetScrollKey?: unknown
}

/** Responsive card grid that only renders the rows of cards you can see. */
export function VirtualGrid<T>({
  items,
  minColumnWidth,
  itemHeight,
  gap = 16,
  height,
  getKey,
  renderItem,
  ariaLabel,
  overscan = 2,
  emptyText = 'Nothing to show',
  resetScrollKey,
}: VirtualGridProps<T>) {
  const getColumns = useCallback(
    (width: number) => Math.floor((width - GRID_PADDING * 2 + gap) / (minColumnWidth + gap)),
    [minColumnWidth, gap],
  )

  const { scrollRef, totalHeight, startIndex, endIndex, offsetTop, columns, scrollToIndex } = useVirtualizer({
    count: items.length,
    rowHeight: itemHeight + gap,
    overscan,
    getColumns,
  })

  useEffect(() => {
    scrollToIndex(0)
  }, [resetScrollKey, scrollToIndex])

  const visible = items.slice(startIndex * columns, endIndex * columns)

  return (
    <div ref={scrollRef} className="vlist" style={{ height }} tabIndex={0} role="list" aria-label={ariaLabel}>
      {items.length === 0 ? (
        <p className="vlist__empty">{emptyText}</p>
      ) : (
        <div className="vlist__spacer" style={{ height: totalHeight + GRID_PADDING * 2 }}>
          <div
            className="vgrid__window"
            style={{
              transform: `translateY(${offsetTop}px)`,
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridAutoRows: itemHeight,
              gap,
            }}
          >
            {visible.map((item, i) => {
              const index = startIndex * columns + i
              return (
                <div key={getKey(item, index)} role="listitem" aria-setsize={items.length} aria-posinset={index + 1}>
                  {renderItem(item, index)}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
