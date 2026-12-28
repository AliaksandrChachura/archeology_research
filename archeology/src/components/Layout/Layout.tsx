import type { ReactNode } from 'react'
import type { PageId } from '../../navigation'
import { Sidebar } from '../Sidebar/Sidebar'
import './Layout.css'

type LayoutProps = {
  currentPage: PageId
  children: ReactNode
}

/** App shell: left menu + scrollable main area. */
export function Layout({ currentPage, children }: LayoutProps) {
  return (
    <div className="layout">
      <a className="layout__skip" href="#main-content">
        Skip to content
      </a>
      <Sidebar currentPage={currentPage} />
      <main id="main-content" className="layout__main" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}
