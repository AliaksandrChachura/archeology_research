import { memo, useCallback, useMemo, useState } from 'react'
import { PageWrapper } from '../components/PageWrapper/PageWrapper'
import { VirtualGrid } from '../components/virtual/VirtualGrid'
import { VirtualList } from '../components/virtual/VirtualList'
import { FIND_KINDS, findSearchText, generateSampleFinds, type Find, type FindKind } from '../data/finds'
import { useFilteredItems } from '../hooks/useFilteredItems'
import './FindsPage.css'

// Created once for the whole app session, not on every render
const SAMPLE_FINDS = generateSampleFinds(10_000)

const ROW_HEIGHT = 48
const CARD_HEIGHT = 150

type ItemProps = {
  find: Find
  selected: boolean
  onToggle: (id: string) => void
}

// memo(): a row re-renders only when its own find or its `selected` flag changes,
// so ticking one checkbox updates one row, not 10 000.
const FindRow = memo(function FindRow({ find, selected, onToggle }: ItemProps) {
  return (
    <div className={`find-row ${selected ? 'is-selected' : ''}`}>
      <input
        type="checkbox"
        checked={selected}
        onChange={() => onToggle(find.id)}
        aria-label={`Select ${find.code}`}
      />
      <span className="mono">{find.code}</span>
      <span className="find-kind">{find.kind}</span>
      <span>{find.fabric}</span>
      <span className="mono">
        {find.siteCode} [{find.contextNumber}]
      </span>
      <span>{find.period}</span>
      <span className="muted">{find.vesselId ?? 'unassigned'}</span>
    </div>
  )
})

const FindCard = memo(function FindCard({ find, selected, onToggle }: ItemProps) {
  return (
    <label className={`find-card ${selected ? 'is-selected' : ''}`}>
      <span className="find-card__top">
        <span className="mono">{find.code}</span>
        <input type="checkbox" checked={selected} onChange={() => onToggle(find.id)} />
      </span>
      <span className="find-card__kind">{find.kind} sherd</span>
      <span className="muted">{find.fabric}</span>
      <span className="find-card__meta">
        <span>{find.period}</span>
        <span className="mono">[{find.contextNumber}]</span>
      </span>
    </label>
  )
})

type View = 'table' | 'cards'

export function FindsPage() {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<FindKind | 'all'>('all')
  const [view, setView] = useState<View>('table')
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set())

  // useMemo keeps the same function while `kind` is unchanged, so filtering is not redone needlessly
  const predicate = useMemo(() => (kind === 'all' ? undefined : (f: Find) => f.kind === kind), [kind])

  const { results, isStale } = useFilteredItems(SAMPLE_FINDS, {
    query,
    getSearchText: findSearchText,
    predicate,
  })

  // Stable callback (no dependencies): memoized rows never re-render because of it
  const toggle = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const renderRow = useCallback(
    (find: Find) => <FindRow find={find} selected={selectedIds.has(find.id)} onToggle={toggle} />,
    [selectedIds, toggle],
  )
  const renderCard = useCallback(
    (find: Find) => <FindCard find={find} selected={selectedIds.has(find.id)} onToggle={toggle} />,
    [selectedIds, toggle],
  )
  const getKey = useCallback((find: Find) => find.id, [])

  const resetKey = `${query}|${kind}`

  return (
    <PageWrapper
      title="Finds catalog"
      subtitle={`${SAMPLE_FINDS.length.toLocaleString()} sample sherds · select the ones that belong to one jar`}
      actions={
        <>
          <button type="button" className="btn btn--secondary" onClick={() => setSelectedIds(new Set())}>
            Clear selection
          </button>
          <button type="button" className="btn btn--primary" disabled={selectedIds.size === 0}>
            Group {selectedIds.size} into vessel
          </button>
        </>
      }
    >
      <div className="finds-toolbar card" role="search">
        <label className="field field--grow">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Code, fabric, site, context, period…"
          />
        </label>
        <label className="field">
          Type
          <select value={kind} onChange={(e) => setKind(e.target.value as FindKind | 'all')}>
            <option value="all">All sherds</option>
            {FIND_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <div className="view-switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>
            Table
          </button>
          <button type="button" aria-pressed={view === 'cards'} onClick={() => setView('cards')}>
            Cards
          </button>
        </div>
      </div>

      <p className="finds-count" aria-live="polite">
        Showing {results.length.toLocaleString()} of {SAMPLE_FINDS.length.toLocaleString()}
        {isStale && ' · updating…'}
      </p>

      <div className={isStale ? 'is-stale' : undefined}>
        {view === 'table' ? (
          <>
            <div className="find-row find-row--head" aria-hidden="true">
              <span />
              <span>Code</span>
              <span>Type</span>
              <span>Fabric</span>
              <span>Site [context]</span>
              <span>Period</span>
              <span>Vessel</span>
            </div>
            <VirtualList
              items={results}
              rowHeight={ROW_HEIGHT}
              height="60vh"
              getKey={getKey}
              renderItem={renderRow}
              ariaLabel="Finds"
              emptyText="No finds match your search"
              resetScrollKey={resetKey}
            />
          </>
        ) : (
          <VirtualGrid
            items={results}
            minColumnWidth={220}
            itemHeight={CARD_HEIGHT}
            height="65vh"
            getKey={getKey}
            renderItem={renderCard}
            ariaLabel="Finds"
            emptyText="No finds match your search"
            resetScrollKey={resetKey}
          />
        )}
      </div>
    </PageWrapper>
  )
}
