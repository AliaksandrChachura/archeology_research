export type FindKind = 'rim' | 'body' | 'base' | 'handle'

export type Find = {
  id: string
  code: string
  kind: FindKind
  fabric: string
  siteCode: string
  contextNumber: number
  period: string
  vesselId: string | null
  /** Where the record came from. Missing = generated sample data. */
  source?: FindSourceId
  /** Link to the original record on the third-party site */
  sourceUrl?: string
}

export const FIND_KINDS: FindKind[] = ['rim', 'body', 'base', 'handle']

// ---------------------------------------------------------------------------
// Third-party data sources
// ---------------------------------------------------------------------------

export type FindSourceId = 'pas' | 'openContext' | 'europeana'

/**
 * Portable Antiquities Scheme (British Museum) – finds recorded in England & Wales.
 * Open data, CC-BY. Search URLs are path-style: /key/value/key/value/.../format/json
 * Response: { meta: { currentPage, totalResults, resultsPerPage }, results: [...] }
 */
export const PAS_BASE_URL = 'https://finds.org.uk'
export const PAS_SEARCH_PATH = '/database/search/results'
export const PAS_RECORD_PATH = '/database/artefacts/record/id'
export const PAS_JSON_SUFFIX = '/format/json'

/**
 * Open Context – published excavation/survey data (incl. ceramics), JSON-LD, CORS enabled.
 * Add `.json` before the `?`. `rows` = page size (default 20, max 1000).
 * Site may reject requests without a User-Agent; browsers send one automatically.
 */
export const OPEN_CONTEXT_BASE_URL = 'https://opencontext.org'
export const OPEN_CONTEXT_QUERY_PATH = '/query/.json'
export const OPEN_CONTEXT_SUBJECTS_PATH = '/subjects'

/**
 * PeriodO – gazetteer of scholarly period definitions (Neolithic, Bronze Age, …).
 * Whole dataset as one JSON-LD file. It is large (tens of MB): fetch once and cache,
 * don't load it on every page view.
 */
export const PERIODO_DATASET_URL = 'https://n2t.net/ark:/99152/p0d.json'

// --- Lithuania & Poland ------------------------------------------------------

/**
 * Europeana Search API – the best open route to Lithuanian and Polish museum finds.
 * Lithuanian records come from LIMIS (museum system) via the National Library of Lithuania,
 * e.g. sherds from the Dubingiai castle excavations. Needs a free API key:
 * https://pro.europeana.eu/page/get-api – put it in `.env.local` as VITE_EUROPEANA_KEY.
 */
export const EUROPEANA_API_URL = 'https://api.europeana.eu/record/v2/search.json'
export const EUROPEANA_ITEM_URL = 'https://www.europeana.eu/item'
/** Europeana's public demo key. Fine for trying things out, rate-limited, don't ship it. */
export const EUROPEANA_DEMO_KEY = 'api2demo'

/** Ready-made Europeana searches for pottery fragments, in the local language. */
export const EUROPEANA_PRESETS = {
  // ~1,600 results, almost all sherds (Kernavė, Palace of the Grand Dukes, National Museum…)
  lithuania: { country: 'lithuania', query: 'šukė OR šukės' },
  // ~480 results, vessel fragments
  poland: { country: 'poland', query: '"fragment naczynia" OR skorupa OR "ułamek naczynia"' },
} as const

/**
 * Lithuania – Kultūros vertybių registras (Register of Cultural Property, KPD).
 * Immovable heritage incl. archaeological sites (hillforts, burial grounds). Sites, not finds.
 * Published on data.gov.lt as XLSX only (CC BY 4.0); not on the get.data.gov.lt API.
 * The public site kvr.kpd.lt uses an internal API with session IDs – don't build on it.
 */
export const LT_KVR_DATASET_URL = 'https://data.gov.lt/datasets/2945/'
export const LT_KVR_SITE_URL = 'https://kvr.kpd.lt'

/**
 * Poland – Narodowy Instytut Dziedzictwa (NID) map services.
 * WFS_AZP returns the grid of AZP survey sheets (Archeologiczne Zdjęcie Polski) – useful for
 * mapping AZP sheet numbers to an area. GeoJSON: outputFormat=application/vnd.geo+json.
 * Feature properties: GODLO (sheet code, e.g. "042-003"), PAS (row), KOL (column).
 * Note: the server errors on / ignores a bbox filter – page with count + startIndex instead.
 * Registered archaeological monuments (rejestr C) are only a WMS (map image) service.
 */
export const PL_NID_AZP_WFS_URL = 'https://usluga.zabytek.gov.pl/WFS_AZP/service.svc/get'
export const PL_NID_AZP_SHEET_TYPE = 'gmgml:Sekcja_arkusza_AZP'
export const PL_NID_ARCH_MONUMENTS_WMS_URL = 'https://usluga.zabytek.gov.pl/INSPIRE_AMD/service.svc/get'
/** Bulk vector downloads per municipality (manual, via the map portal). */
export const PL_NID_MAP_PORTAL_URL = 'https://mapy.zabytek.gov.pl'

export const FIND_SOURCES = {
  pas: { label: 'Portable Antiquities Scheme', url: PAS_BASE_URL, licence: 'CC BY' },
  openContext: { label: 'Open Context', url: OPEN_CONTEXT_BASE_URL, licence: 'per project (mostly CC BY)' },
  periodo: { label: 'PeriodO', url: 'https://perio.do', licence: 'CC0' },
  europeana: { label: 'Europeana (LIMIS, Polish museums)', url: 'https://www.europeana.eu', licence: 'per item, see `rights`' },
  ltKvr: { label: 'Kultūros vertybių registras (LT)', url: LT_KVR_SITE_URL, licence: 'CC BY 4.0' },
  plNid: { label: 'Narodowy Instytut Dziedzictwa (PL)', url: 'https://zabytek.pl', licence: 'open, no conditions' },
} as const

const FABRICS = ['Coarse red, grit temper', 'Fine buff', 'Burnished black', 'Glazed, wheel-made', 'Grey sandy']
const SITES = ['SITE-01', 'SITE-02', 'SITE-03', 'SITE-04']
const PERIODS = ['Neolithic', 'Bronze Age', 'Iron Age', 'Roman', 'Medieval']

// Small seeded random generator, so the sample data is the same on every reload
function seededRandom(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Makes `count` fake sherds for testing big lists. Not real excavation data. */
export function generateSampleFinds(count: number): Find[] {
  const random = seededRandom(42)
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]

  return Array.from({ length: count }, (_, i) => {
    const n = String(i + 1).padStart(5, '0')
    return {
      id: `find-${n}`,
      code: `SH-${n}`,
      kind: pick(FIND_KINDS),
      fabric: pick(FABRICS),
      siteCode: pick(SITES),
      contextNumber: 101 + Math.floor(random() * 30),
      period: pick(PERIODS),
      vesselId: random() < 0.15 ? `VES-${String(1 + Math.floor(random() * 40)).padStart(3, '0')}` : null,
    }
  })
}

/** Text the catalog search looks in. Defined once, outside components, so it is stable. */
export const findSearchText = (f: Find) =>
  `${f.code} ${f.kind} ${f.fabric} ${f.siteCode} ${f.contextNumber} ${f.period} ${f.vesselId ?? ''}`

// ---------------------------------------------------------------------------
// Import from third-party sources
// ---------------------------------------------------------------------------

/** Guess sherd type from free text. Third-party records rarely have this as a field. */
function guessKind(text: string): FindKind {
  const t = text.toLowerCase()
  // English | Lithuanian | Polish
  if (/\brims?\b|kraštel|kaklel|wylew|brzeg|krawęd/.test(t)) return 'rim'
  if (/\bhandles?\b|ąsel|ąsa|ucho|uch[ae]\b/.test(t)) return 'handle'
  if (/\bbases?\b|dugn|\bdno\b|dna\b|przydenn/.test(t)) return 'base'
  return 'body'
}

const toTitleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} – ${url}`)
  return res.json() as Promise<T>
}

// --- Portable Antiquities Scheme -------------------------------------------

type PasRecord = {
  id: number
  old_findID: string
  objecttype?: string
  broadperiod?: string
  description?: string
  materialTerm?: string
  county?: string
}

type PasResponse = {
  meta: { currentPage: number; totalResults: number; resultsPerPage: number }
  results: PasRecord[]
}

export type PasQuery = {
  /** Free text, e.g. 'sherd' */
  q?: string
  /** e.g. 'VESSEL' */
  objecttype?: string
  /** e.g. 'ROMAN', 'BRONZE AGE' */
  broadperiod?: string
  page?: number
  /** Results per page */
  show?: number
}

/** Builds e.g. https://finds.org.uk/database/search/results/q/sherd/objecttype/VESSEL/format/json */
export function buildPasSearchUrl(query: PasQuery = {}): string {
  const parts = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}/${encodeURIComponent(String(v)).replace(/%20/g, '+')}`)
  return `${PAS_BASE_URL}${PAS_SEARCH_PATH}${parts.length ? '/' + parts.join('/') : ''}${PAS_JSON_SUFFIX}`
}

export function mapPasRecord(r: PasRecord): Find {
  const text = `${r.objecttype ?? ''} ${r.description ?? ''}`
  return {
    id: `pas-${r.id}`,
    code: r.old_findID,
    kind: guessKind(text),
    fabric: r.materialTerm ?? 'Unknown',
    siteCode: r.county ?? 'PAS',
    contextNumber: 0, // PAS records are chance finds, there is no excavation context
    period: r.broadperiod ? toTitleCase(r.broadperiod) : 'Unknown',
    vesselId: null,
    source: 'pas',
    sourceUrl: `${PAS_BASE_URL}${PAS_RECORD_PATH}/${r.id}`,
  }
}

export async function importPasFinds(query: PasQuery = { q: 'sherd', objecttype: 'VESSEL' }, signal?: AbortSignal) {
  const data = await getJson<PasResponse>(buildPasSearchUrl(query), signal)
  return { finds: data.results.map(mapPasRecord), total: data.meta.totalResults, page: data.meta.currentPage }
}

// --- Open Context -----------------------------------------------------------

// Field names as used in Open Context search results; all optional because projects differ.
type OpenContextRecord = {
  uri?: string
  'citation uri'?: string
  label?: string
  'item category'?: string
  'context label'?: string
  'project label'?: string
  'early bce/ce'?: number
  'late bce/ce'?: number
}

type OpenContextResponse = {
  totalResults?: number
  'oc-api:has-results'?: OpenContextRecord[]
  features?: { properties?: OpenContextRecord }[]
}

export type OpenContextQuery = {
  /** Full-text search, e.g. 'sherd' */
  q?: string
  /** Project slug, e.g. '24-murlo' */
  proj?: string
  /** Page size, max 1000 */
  rows?: number
}

export function buildOpenContextUrl({ q = 'sherd', proj, rows = 100 }: OpenContextQuery = {}): string {
  const params = new URLSearchParams({ type: 'subjects', response: 'metadata,uri-meta', rows: String(rows) })
  if (q) params.set('q', q)
  if (proj) params.set('proj', proj)
  return `${OPEN_CONTEXT_BASE_URL}${OPEN_CONTEXT_QUERY_PATH}?${params}`
}

const formatYear = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`)

export function mapOpenContextRecord(r: OpenContextRecord, index: number): Find {
  const uri = (r.uri ?? r['citation uri'] ?? '').replace(/^http:/, 'https:')
  const uuid = uri.split('/').pop() || String(index)
  const early = r['early bce/ce']
  const late = r['late bce/ce']
  const context = r['context label'] ?? ''
  return {
    id: `oc-${uuid}`,
    code: r.label ?? uuid,
    kind: guessKind(`${r.label ?? ''} ${r['item category'] ?? ''}`),
    fabric: r['item category'] ?? 'Unknown',
    siteCode: r['project label'] ?? (context.split('/').filter(Boolean).pop() || 'Open Context'),
    contextNumber: Number(context.match(/(\d+)\D*$/)?.[1] ?? 0),
    period: early !== undefined && late !== undefined ? `${formatYear(early)} – ${formatYear(late)}` : 'Unknown',
    vesselId: null,
    source: 'openContext',
    sourceUrl: uri || undefined,
  }
}

export async function importOpenContextFinds(query: OpenContextQuery = {}, signal?: AbortSignal) {
  const data = await getJson<OpenContextResponse>(buildOpenContextUrl(query), signal)
  const records = data['oc-api:has-results'] ?? data.features?.map((f) => f.properties ?? {}) ?? []
  return { finds: records.map(mapOpenContextRecord), total: data.totalResults ?? records.length }
}

// --- PeriodO (reference data for the Period field) ---------------------------

type PeriodODataset = {
  authorities: Record<string, { periods: Record<string, { label?: string; spatialCoverageDescription?: string }> }>
}

/** Distinct period labels, optionally only those whose spatial coverage mentions `region`. */
export async function importPeriodLabels(region?: string, signal?: AbortSignal): Promise<string[]> {
  const data = await getJson<PeriodODataset>(PERIODO_DATASET_URL, signal)
  const labels = new Set<string>()
  for (const authority of Object.values(data.authorities)) {
    for (const p of Object.values(authority.periods)) {
      if (!p.label) continue
      if (region && !p.spatialCoverageDescription?.toLowerCase().includes(region.toLowerCase())) continue
      labels.add(p.label)
    }
  }
  return [...labels].sort()
}

// --- Europeana (Lithuania, Poland) -------------------------------------------

type EuropeanaItem = {
  id: string
  title?: string[]
  dcDescription?: string[]
  dataProvider?: string[]
  country?: string[]
  year?: string[]
  rights?: string[]
  guid?: string
}

type EuropeanaResponse = {
  success: boolean
  error?: string
  totalResults: number
  nextCursor?: string
  items?: EuropeanaItem[]
}

export type EuropeanaQuery = {
  query: string
  /** Europeana country facet, lowercase English: 'lithuania', 'poland' */
  country?: string
  rows?: number
  /** For paging: pass `nextCursor` from the previous call. '*' starts at the beginning. */
  cursor?: string
  apiKey?: string
}

export function buildEuropeanaUrl({ query, country, rows = 100, cursor = '*', apiKey }: EuropeanaQuery): string {
  const key = apiKey ?? import.meta.env.VITE_EUROPEANA_KEY ?? EUROPEANA_DEMO_KEY
  const params = new URLSearchParams({ wskey: key, query, rows: String(rows), cursor, profile: 'standard' })
  if (country) params.append('qf', `COUNTRY:${country}`)
  return `${EUROPEANA_API_URL}?${params}`
}

export function mapEuropeanaItem(item: EuropeanaItem): Find {
  const title = item.title?.[0] ?? item.id
  const description = item.dcDescription?.[0] ?? ''
  const year = item.year?.[0]
  return {
    id: `eu-${item.id.replace(/^\//, '').replace(/\//g, '-')}`,
    code: item.id.split('/').pop() ?? item.id,
    kind: guessKind(`${title} ${description}`),
    fabric: 'Ceramic',
    siteCode: item.dataProvider?.[0] ?? item.country?.[0] ?? 'Europeana',
    contextNumber: 0, // museum objects carry no context number in Europeana
    period: year ?? 'Unknown',
    vesselId: null,
    source: 'europeana',
    sourceUrl: `${EUROPEANA_ITEM_URL}${item.id}`,
  }
}

export async function importEuropeanaFinds(query: EuropeanaQuery, signal?: AbortSignal) {
  const data = await getJson<EuropeanaResponse>(buildEuropeanaUrl(query), signal)
  if (!data.success) throw new Error(`Europeana: ${data.error ?? 'request failed'}`)
  return { finds: (data.items ?? []).map(mapEuropeanaItem), total: data.totalResults, nextCursor: data.nextCursor }
}

/** Sherds held in Lithuanian museums (LIMIS). */
export const importLithuanianFinds = (rows = 100, signal?: AbortSignal) =>
  importEuropeanaFinds({ ...EUROPEANA_PRESETS.lithuania, rows }, signal)

/** Pottery fragments held in Polish collections. */
export const importPolishFinds = (rows = 100, signal?: AbortSignal) =>
  importEuropeanaFinds({ ...EUROPEANA_PRESETS.poland, rows }, signal)

/** Builds a WFS request for AZP sheets as GeoJSON in lon/lat (EPSG:4326). Page with startIndex. */
export function buildAzpSheetsUrl(count = 100, startIndex = 0): string {
  const params = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: PL_NID_AZP_SHEET_TYPE,
    outputFormat: 'application/vnd.geo+json',
    srsName: 'EPSG:4326',
    count: String(count),
    startIndex: String(startIndex),
  })
  return `${PL_NID_AZP_WFS_URL}?${params}`
}
