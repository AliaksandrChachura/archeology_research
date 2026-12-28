import { useEffect, useState } from 'react'
import { NAV_ITEMS, hrefFor, type PageId } from '../../navigation'
import { CloseIcon, LogoIcon, MenuIcon, PageIcon } from './icons'
import './Sidebar.css'

type SidebarProps = {
  currentPage: PageId
}

export function Sidebar({ currentPage }: SidebarProps) {
  // On small screens the menu is collapsed behind a button
  const [isOpen, setIsOpen] = useState(false)

  // Close the mobile menu after navigating
  useEffect(() => {
    setIsOpen(false)
  }, [currentPage])

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
      <div className="sidebar__top">
        <a className="sidebar__brand" href={hrefFor('sites')}>
          <span className="sidebar__logo">
            <LogoIcon />
          </span>
          <span className="sidebar__name">Stratum</span>
        </a>

        <button
          type="button"
          className="sidebar__toggle"
          aria-expanded={isOpen}
          aria-controls="main-menu"
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      <nav id="main-menu" className="sidebar__nav" aria-label="Main">
        <ul className="sidebar__list">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === currentPage
            return (
              <li key={item.id}>
                <a
                  href={hrefFor(item.id)}
                  className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  title={item.description}
                >
                  <PageIcon id={item.id} />
                  <span>{item.label}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      <p className="sidebar__footer">Excavation research · v0.1</p>
    </aside>
  )
}
