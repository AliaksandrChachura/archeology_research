import type { ReactElement } from 'react'
import { Layout } from './components/Layout/Layout'
import { useCurrentPage, type PageId } from './navigation'
import { FindsPage } from './pages/FindsPage'
import { ContextsPage, PeriodsPage, SitesPage, VesselsPage } from './pages/Pages'

const PAGES: Record<PageId, () => ReactElement> = {
  sites: SitesPage,
  contexts: ContextsPage,
  finds: FindsPage,
  periods: PeriodsPage,
  vessels: VesselsPage,
}

function App() {
  const currentPage = useCurrentPage()
  const Page = PAGES[currentPage]

  return (
    <Layout currentPage={currentPage}>
      <Page />
    </Layout>
  )
}

export default App
