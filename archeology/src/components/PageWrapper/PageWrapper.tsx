import type { ReactNode } from 'react'
import './PageWrapper.css'

type PageWrapperProps = {
  title: string
  /** Small line above the title, e.g. "SITE-01 / Trench B" */
  breadcrumb?: ReactNode
  /** Grey line under the title */
  subtitle?: ReactNode
  /** Buttons shown on the right of the header */
  actions?: ReactNode
  children: ReactNode
}

/** Wrapper for the content of every page: header + body. */
export function PageWrapper({ title, breadcrumb, subtitle, actions, children }: PageWrapperProps) {
  return (
    <div className="page">
      <header className="page__header">
        <div className="page__titles">
          {breadcrumb && <p className="page__breadcrumb">{breadcrumb}</p>}
          <h1 className="page__title">{title}</h1>
          {subtitle && <p className="page__subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="page__actions">{actions}</div>}
      </header>
      <div className="page__body">{children}</div>
    </div>
  )
}
