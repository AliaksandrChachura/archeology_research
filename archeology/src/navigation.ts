import { useEffect, useState } from 'react'

export type PageId = 'sites' | 'contexts' | 'finds' | 'periods' | 'vessels'

export type NavItem = {
  id: PageId
  label: string
  description: string
}

// Order here = order in the left menu
export const NAV_ITEMS: NavItem[] = [
  { id: 'sites', label: 'Sites map', description: 'Excavation sites on a map' },
  { id: 'contexts', label: 'Layers & contexts', description: 'Stratigraphy of each trench' },
  { id: 'finds', label: 'Finds catalog', description: 'Sherds and small finds' },
  { id: 'periods', label: 'Periods timeline', description: 'Sites and finds by period' },
  { id: 'vessels', label: 'Jar reconstruction', description: 'Profiles and Blender export' },
]

const DEFAULT_PAGE: PageId = 'sites'

export const hrefFor = (id: PageId) => `#/${id}`

function readPage(): PageId {
  const id = window.location.hash.replace(/^#\/?/, '').split('/')[0]
  return NAV_ITEMS.some((item) => item.id === id) ? (id as PageId) : DEFAULT_PAGE
}

/**
 * Tiny hash router: the URL looks like /#/finds.
 * Works without extra packages; can be swapped for React Router later.
 */
export function useCurrentPage(): PageId {
  const [page, setPage] = useState<PageId>(readPage)

  useEffect(() => {
    const onChange = () => setPage(readPage())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return page
}
