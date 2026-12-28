/**
 * Loaders for API responses and data files: JSON, NDJSON, CSV/TSV, SQL dumps, XML/GML, GeoJSON, text.
 *
 * Every loader accepts a URL *or* a File/Blob (e.g. from <input type="file">), so the same code
 * handles third-party APIs and files people upload. No dependencies.
 *
 *   const rows = await loadCsv('/data/sherds.csv')
 *   const tables = await loadSql(fileFromInput)            // { sherds: [{...}, ...] }
 *   const { format, data } = await loadAny(url)            // format picked from extension / content type
 */

export type Source = string | URL | Blob

export type FetchOptions = {
  signal?: AbortSignal
  headers?: Record<string, string>
  /** Abort after this many ms (default 30 s). */
  timeoutMs?: number
  /** Extra attempts on network errors, 429 and 5xx (default 2). */
  retries?: number
  /** Keep the response in memory for this session (URLs only). */
  cache?: boolean
}

export type DataFormat = 'json' | 'ndjson' | 'geojson' | 'csv' | 'tsv' | 'sql' | 'xml' | 'text'

export type Row = Record<string, string | number | boolean | null>

export class LoadError extends Error {
  readonly status?: number
  readonly source: string
  constructor(message: string, source: string, status?: number) {
    super(message)
    this.name = 'LoadError'
    this.source = source
    this.status = status
  }
}

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

const textCache = new Map<string, Promise<{ text: string; contentType: string }>>()

const sourceName = (source: Source) => (source instanceof Blob ? ((source as File).name ?? 'blob') : String(source))

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => (clearTimeout(t), reject(signal.reason)), { once: true })
  })

/** fetch() with timeout, retries (exponential back-off) and a readable error. */
export async function fetchWithRetry(url: string, options: FetchOptions = {}): Promise<Response> {
  const { signal, headers, timeoutMs = 30_000, retries = 2 } = options

  for (let attempt = 0; ; attempt++) {
    const timeout = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
    try {
      const res = await fetch(url, { signal: combined, headers })
      const retryable = res.status === 429 || res.status >= 500
      if (res.ok) return res
      if (!retryable || attempt >= retries) {
        throw new LoadError(`${res.status} ${res.statusText}`, url, res.status)
      }
    } catch (err) {
      if (err instanceof LoadError || signal?.aborted || attempt >= retries) {
        if (err instanceof LoadError) throw err
        if (timeout.aborted) throw new LoadError(`Timed out after ${timeoutMs} ms`, url)
        throw new LoadError(err instanceof Error ? err.message : String(err), url)
      }
    }
    await sleep(500 * 2 ** attempt, signal)
  }
}

/** Reads a URL or File/Blob as text. Returns the content type too, for format detection. */
export async function loadText(source: Source, options: FetchOptions = {}): Promise<{ text: string; contentType: string }> {
  if (source instanceof Blob) return { text: await source.text(), contentType: source.type }

  const url = String(source)
  if (options.cache && textCache.has(url)) return textCache.get(url)!

  const request = fetchWithRetry(url, options).then(async (res) => ({
    text: await res.text(),
    contentType: res.headers.get('content-type') ?? '',
  }))
  if (options.cache) {
    textCache.set(url, request)
    request.catch(() => textCache.delete(url)) // don't cache failures
  }
  return request
}

export const clearLoaderCache = () => textCache.clear()

// ---------------------------------------------------------------------------
// Typed loaders
// ---------------------------------------------------------------------------

export async function loadJson<T = unknown>(source: Source, options?: FetchOptions): Promise<T> {
  const { text } = await loadText(source, { ...options, headers: { Accept: 'application/json', ...options?.headers } })
  try {
    return JSON.parse(text) as T
  } catch {
    throw new LoadError(`Not valid JSON (starts with: ${text.slice(0, 60)})`, sourceName(source))
  }
}

/** Newline-delimited JSON: one object per line. */
export async function loadNdjson<T = unknown>(source: Source, options?: FetchOptions): Promise<T[]> {
  const { text } = await loadText(source, options)
  return parseNdjson<T>(text)
}

export type GeoJsonFeature<P = Record<string, unknown>> = {
  type: 'Feature'
  properties: P
  geometry: { type: string; coordinates: unknown } | null
}
export type GeoJsonCollection<P = Record<string, unknown>> = { type: 'FeatureCollection'; features: GeoJsonFeature<P>[] }

export async function loadGeoJson<P = Record<string, unknown>>(source: Source, options?: FetchOptions) {
  const data = await loadJson<GeoJsonCollection<P>>(source, {
    ...options,
    headers: { Accept: 'application/geo+json, application/json', ...options?.headers },
  })
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new LoadError('Not a GeoJSON FeatureCollection', sourceName(source))
  }
  return data
}

export async function loadCsv(source: Source, options?: FetchOptions & CsvOptions): Promise<Row[]> {
  const { text } = await loadText(source, options)
  return parseCsv(text, options)
}

export async function loadTsv(source: Source, options?: FetchOptions & CsvOptions): Promise<Row[]> {
  const { text } = await loadText(source, options)
  return parseCsv(text, { ...options, delimiter: '\t' })
}

/** SQL dump (MySQL / PostgreSQL / SQLite INSERT statements) → rows per table. */
export async function loadSql(source: Source, options?: FetchOptions): Promise<Record<string, Row[]>> {
  const { text } = await loadText(source, options)
  return parseSqlInserts(text)
}

/** XML / GML / KML / OAI-PMH. Browser only (uses DOMParser). */
export async function loadXml(source: Source, options?: FetchOptions): Promise<Document> {
  const { text } = await loadText(source, {
    ...options,
    headers: { Accept: 'application/xml, text/xml', ...options?.headers },
  })
  return parseXml(text, sourceName(source))
}

// ---------------------------------------------------------------------------
// Auto-detect
// ---------------------------------------------------------------------------

const EXTENSIONS: Record<string, DataFormat> = {
  json: 'json', jsonld: 'json', ndjson: 'ndjson', jsonl: 'ndjson', geojson: 'geojson',
  csv: 'csv', tsv: 'tsv', tab: 'tsv', sql: 'sql',
  xml: 'xml', gml: 'xml', kml: 'xml', rdf: 'xml',
  txt: 'text',
}

export function detectFormat(name: string, contentType = '', sample = ''): DataFormat {
  // 1. Extension (also handles ".../format/json" style API paths)
  const path = name.split(/[?#]/)[0].toLowerCase()
  const ext = path.match(/\.([a-z0-9]+)$/)?.[1] ?? path.match(/\/format\/([a-z]+)$/)?.[1]
  if (ext && EXTENSIONS[ext]) return EXTENSIONS[ext]

  // 2. Content type
  const ct = contentType.toLowerCase()
  if (ct.includes('geo+json')) return 'geojson'
  if (ct.includes('ndjson') || ct.includes('jsonl')) return 'ndjson'
  if (ct.includes('json')) return 'json'
  if (ct.includes('csv')) return 'csv'
  if (ct.includes('tab-separated')) return 'tsv'
  if (ct.includes('sql')) return 'sql'
  if (ct.includes('xml') || ct.includes('gml')) return 'xml'

  // 3. Content sniffing
  const s = sample.trimStart().slice(0, 2000)
  if (s.startsWith('{') || s.startsWith('[')) {
    if (/"type"\s*:\s*"FeatureCollection"/.test(s)) return 'geojson'
    return /^\{.*\}\s*\n\s*\{/s.test(s) ? 'ndjson' : 'json'
  }
  if (s.startsWith('<')) return 'xml'
  if (/^\s*(--|\/\*|INSERT\s+INTO|CREATE\s+TABLE|SET\s|BEGIN)/im.test(s) && /INSERT\s+INTO/i.test(s)) return 'sql'
  const firstLine = s.split(/\r?\n/)[0]
  if (firstLine.includes('\t')) return 'tsv'
  if (/[,;]/.test(firstLine)) return 'csv'
  return 'text'
}

export type Loaded =
  | { format: 'json'; data: unknown }
  | { format: 'ndjson'; data: unknown[] }
  | { format: 'geojson'; data: GeoJsonCollection }
  | { format: 'csv' | 'tsv'; data: Row[] }
  | { format: 'sql'; data: Record<string, Row[]> }
  | { format: 'xml'; data: Document }
  | { format: 'text'; data: string }

/** Loads anything: picks the parser from extension, content type, then content. */
export async function loadAny(source: Source, options?: FetchOptions & { format?: DataFormat }): Promise<Loaded> {
  const { text, contentType } = await loadText(source, options)
  const name = sourceName(source)
  const format = options?.format ?? detectFormat(name, contentType, text)

  switch (format) {
    case 'json':
      return { format, data: JSON.parse(text) }
    case 'ndjson':
      return { format, data: parseNdjson(text) }
    case 'geojson':
      return { format, data: JSON.parse(text) as GeoJsonCollection }
    case 'csv':
      return { format, data: parseCsv(text) }
    case 'tsv':
      return { format, data: parseCsv(text, { delimiter: '\t' }) }
    case 'sql':
      return { format, data: parseSqlInserts(text) }
    case 'xml':
      return { format, data: parseXml(text, name) }
    default:
      return { format: 'text', data: text }
  }
}

// ---------------------------------------------------------------------------
// Parsers (exported so they can be used on strings you already have)
// ---------------------------------------------------------------------------

export function parseNdjson<T = unknown>(text: string): T[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line, i) => {
      try {
        return JSON.parse(line) as T
      } catch {
        throw new Error(`NDJSON line ${i + 1} is not valid JSON`)
      }
    })
}

export type CsvOptions = {
  /** Auto-detected from the first line (, ; or tab) when omitted. */
  delimiter?: string
  /** First row holds column names (default true). If false, columns are named col1, col2, … */
  header?: boolean
  /** Turn "12" → 12, "true" → true, "" → null (default true). Codes like "00123" stay strings. */
  coerce?: boolean
}

/** RFC 4180 CSV: quoted fields, "" escapes, newlines inside quotes, BOM, CRLF. */
export function parseCsv(text: string, { delimiter, header = true, coerce = true }: CsvOptions = {}): Row[] {
  text = text.replace(/^﻿/, '')
  const firstLine = text.slice(0, text.search(/\r?\n|$/))
  const sep = delimiter ?? ([',', ';', '\t'] as const).reduce((a, b) => (firstLine.split(b).length > firstLine.split(a).length ? b : a))

  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++
      else if (c === '"') inQuotes = false
      else field += c
    } else if (c === '"' && field === '') inQuotes = true
    else if (c === sep) record.push(field), (field = '')
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      record.push(field), records.push(record), (field = ''), (record = [])
    } else field += c
  }
  if (field !== '' || record.length) record.push(field), records.push(record)

  const nonEmpty = records.filter((r) => r.some((v) => v.trim() !== ''))
  if (!nonEmpty.length) return []

  const columns = header
    ? uniqueNames(nonEmpty[0].map((h) => h.trim()))
    : nonEmpty[0].map((_, i) => `col${i + 1}`)
  const body = header ? nonEmpty.slice(1) : nonEmpty

  return body.map((values) => {
    const row: Row = {}
    columns.forEach((col, i) => (row[col] = coerce ? coerceValue(values[i] ?? '') : (values[i] ?? '')))
    return row
  })
}

/**
 * Reads INSERT statements from a SQL dump into rows per table.
 * Column names come from the INSERT column list, or from the matching CREATE TABLE.
 * Handles multi-row VALUES, 'quoted' strings with '' and \' escapes, NULL, numbers, comments.
 * It does not run SQL – for queries, load the rows and filter in JS.
 */
export function parseSqlInserts(sql: string): Record<string, Row[]> {
  const tables: Record<string, Row[]> = {}
  const tableColumns: Record<string, string[]> = {}
  const stripName = (s: string) => s.trim().replace(/^[`"[]|[`"\]]$/g, '').split('.').pop()!.replace(/^[`"[]|[`"\]]$/g, '')

  for (const statement of splitSqlStatements(sql)) {
    const create = statement.match(/^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)\s*\(([\s\S]*)\)/i)
    if (create) {
      tableColumns[stripName(create[1])] = splitTopLevel(create[2], ',')
        .map((def) => def.trim())
        .filter((def) => def && !/^(PRIMARY|UNIQUE|KEY|INDEX|CONSTRAINT|FOREIGN|CHECK|FULLTEXT)\b/i.test(def))
        .map((def) => stripName(def.split(/\s+/)[0]))
      continue
    }

    const insert = statement.match(/^\s*INSERT\s+(?:IGNORE\s+)?INTO\s+([^\s(]+)\s*(\(([^)]*)\))?\s*VALUES\s*([\s\S]*)$/i)
    if (!insert) continue

    const table = stripName(insert[1])
    const columns = insert[3] ? insert[3].split(',').map(stripName) : tableColumns[table]
    const rows = (tables[table] ??= [])

    for (const tuple of splitTopLevel(insert[4], ',').map((t) => t.trim()).filter((t) => t.startsWith('('))) {
      const values = splitTopLevel(tuple.slice(1, tuple.lastIndexOf(')')), ',').map(sqlValue)
      const names = columns ?? values.map((_, i) => `col${i + 1}`)
      const row: Row = {}
      names.forEach((name, i) => (row[name] = values[i] ?? null))
      rows.push(row)
    }
  }
  return tables
}

export function parseXml(text: string, name = 'xml'): Document {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  const error = doc.querySelector('parsererror')
  if (error) throw new LoadError(`Invalid XML: ${error.textContent?.slice(0, 120)}`, name)
  return doc
}

/** Flat records from XML: every element named `recordTag` becomes { childTag: text, @attr: value }. */
export function xmlToRows(doc: Document, recordTag: string): Row[] {
  return Array.from(doc.getElementsByTagNameNS('*', recordTag.replace(/^.*:/, ''))).map((el) => {
    const row: Row = {}
    for (const attr of Array.from(el.attributes)) row[`@${attr.localName}`] = attr.value
    for (const child of Array.from(el.children)) {
      if (child.children.length === 0) row[child.localName] = coerceValue(child.textContent?.trim() ?? '')
    }
    return row
  })
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function coerceValue(raw: string): string | number | boolean | null {
  const v = raw.trim()
  if (v === '') return null
  if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true'
  // Leading zeros (find codes, AZP sheet "042-003") stay text
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(v)) return Number(v)
  return raw
}

function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>()
  return names.map((n, i) => {
    const base = n || `col${i + 1}`
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count ? `${base}_${count + 1}` : base
  })
}

/** Splits on `;` outside quotes and comments. */
function splitSqlStatements(sql: string): string[] {
  const out: string[] = []
  let current = ''
  let quote: string | null = null

  for (let i = 0; i < sql.length; i++) {
    const c = sql[i]
    if (quote) {
      current += c
      if (c === '\\' && quote !== '"') current += sql[++i] ?? ''
      else if (c === quote && sql[i + 1] === quote) current += sql[++i]
      else if (c === quote) quote = null
    } else if (c === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++
    } else if (c === '#' && (i === 0 || sql[i - 1] === '\n')) {
      while (i < sql.length && sql[i] !== '\n') i++
    } else if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2)
      i = end === -1 ? sql.length : end + 1
    } else if (c === "'" || c === '"' || c === '`') {
      quote = c
      current += c
    } else if (c === ';') {
      if (current.trim()) out.push(current)
      current = ''
    } else current += c
  }
  if (current.trim()) out.push(current)
  return out
}

/** Splits on `sep` at bracket depth 0, outside quotes. */
function splitTopLevel(text: string, sep: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let start = 0

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote && text[i + 1] === quote) i++
      else if (c === quote) quote = null
    } else if (c === "'" || c === '"' || c === '`') quote = c
    else if (c === '(') depth++
    else if (c === ')') depth--
    else if (c === sep && depth === 0) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts
}

function sqlValue(raw: string): string | number | boolean | null {
  const v = raw.trim()
  if (/^NULL$/i.test(v)) return null
  if (/^(TRUE|FALSE)$/i.test(v)) return v.toUpperCase() === 'TRUE'
  const quoted = v.match(/^[Ee]?'([\s\S]*)'$/)
  if (quoted) {
    return quoted[1].replace(/''/g, "'").replace(/\\(.)/g, (_, ch: string) => ({ n: '\n', r: '\r', t: '\t', '0': '\0' })[ch] ?? ch)
  }
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v)) return Number(v)
  return v // functions like NOW(), casts etc. are kept as written
}
