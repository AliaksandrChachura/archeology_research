import { useEffect, type CSSProperties, type Key, type ReactNode } from 'react'
import { useVirtualizer } from './useVirtualizer'
import './virtual.css'

type VirtualListProps<T> = {
  items: readonly T[]
  /** Fixed height of every row in px */
  rowHeight: number
  /** Height of the scroll area, e.g. 480 or '60vh' */
  height: number | string
  getKey: (item: T, index: number) => Key
  /** Keep this stable with useCallback and return a memo() component for best speed */
  renderItem: (item: T, index: number) => ReactNode
  ariaLabel: string
  overscan?: number
  emptyText?: ReactNode
  className?: string
  /** When this value changes the list scrolls back to the top (e.g. pass the search query) */
  resetScrollKey?: unknown
}

/** Scrollable list that only renders the rows you can see. */
export function VirtualList<T>({
  items,
  rowHeight,
  height,
  getKey,
  renderItem,
  ariaLabel,
  overscan,
  emptyText = 'Nothing to show',
  className = '',
  resetScrollKey,
}: VirtualListProps<T>) {
  const { scrollRef, totalHeight, startIndex, endIndex, offsetTop, scrollToIndex } = useVirtualizer({
    count: items.length,
    rowHeight,
    overscan,
  })

  useEffect(() => {
    scrollToIndex(0)
  }, [resetScrollKey, scrollToIndex])

  const visible = items.slice(startIndex, endIndex)
  const rowStyle: CSSProperties = { height: rowHeight }

  return (
    <div
      ref={scrollRef}
      className={`vlist ${className}`}
      style={{ height }}
      tabIndex={0}
      role="list"
      aria-label={ariaLabel}
    >
      {items.length === 0 ? (
        <p className="vlist__empty">{emptyText}</p>
      ) : (
        <div className="vlist__spacer" style={{ height: totalHeight }}>
          <div className="vlist__window" style={{ transform: `translateY(${offsetTop}px)` }}>
            {visible.map((item, i) => {
              const index = startIndex + i
              return (
                <div
                  key={getKey(item, index)}
                  role="listitem"
                  aria-setsize={items.length}
                  aria-posinset={index + 1}
                  className="vlist__row"
                  style={rowStyle}
                >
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
