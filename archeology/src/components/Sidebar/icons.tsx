import type { PageId } from '../../navigation'
import type { ReactNode } from 'react'

type IconProps = { size?: number }

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
})

export function LogoIcon({ size = 28 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M8 3h8M9 3c0 2.5-3.5 4.5-3.5 9.5S8 20.5 12 20.5s6.5-3 6.5-8S15 5.5 15 3" />
      <path d="M6 12h12" />
    </svg>
  )
}

export function MenuIcon({ size = 22 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function CloseIcon({ size = 22 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

const pageIcons: Record<PageId, ReactNode> = {
  // map pin
  sites: (
    <>
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  // stacked layers
  contexts: (
    <>
      <path d="M3 7l9-4 9 4-9 4-9-4z" />
      <path d="M3 12l9 4 9-4" />
      <path d="M3 17l9 4 9-4" />
    </>
  ),
  // sherd / fragment
  finds: <path d="M5 8l6-4 8 3-2 9-7 4-6-5z" />,
  // timeline
  periods: (
    <>
      <path d="M3 12h18" />
      <path d="M6 8v8M12 6v12M18 9v6" />
    </>
  ),
  // jar
  vessels: (
    <>
      <path d="M9 3h6M10 3c0 2-3.5 3.5-3.5 8.5S8.5 21 12 21s5.5-4.5 5.5-9.5S14 5 14 3" />
    </>
  ),
}

export function PageIcon({ id, size = 20 }: IconProps & { id: PageId }) {
  return <svg {...base(size)}>{pageIcons[id]}</svg>
}
