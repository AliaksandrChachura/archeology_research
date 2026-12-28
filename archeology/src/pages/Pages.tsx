import { PageWrapper } from '../components/PageWrapper/PageWrapper'

// Placeholder pages: each one will get its real content in later steps.
// The finds catalog lives in FindsPage.tsx.

export function SitesPage() {
  return (
    <PageWrapper
      title="Excavation sites"
      subtitle="All sites on a map, with contexts, sherds and vessels per site"
      actions={<button type="button" className="btn btn--primary">+ New site</button>}
    >
      <section className="card">Map and site table go here.</section>
    </PageWrapper>
  )
}

export function ContextsPage() {
  return (
    <PageWrapper
      title="Layers & contexts"
      breadcrumb="SITE-01 Riverside settlement / Trench B"
      actions={<button type="button" className="btn btn--primary">+ New context</button>}
    >
      <section className="card">Section drawing and context record go here.</section>
    </PageWrapper>
  )
}

export function PeriodsPage() {
  return (
    <PageWrapper title="Periods timeline" subtitle="Period boundaries are editable and differ by region">
      <section className="card">Timeline goes here.</section>
    </PageWrapper>
  )
}

export function VesselsPage() {
  return (
    <PageWrapper
      title="Jar reconstruction"
      breadcrumb="SITE-01 · Context [103]"
      actions={
        <>
          <button type="button" className="btn btn--secondary">Export profile</button>
          <button type="button" className="btn btn--primary">Download Blender script</button>
        </>
      }
    >
      <section className="card">Profile editor and 3D preview go here.</section>
    </PageWrapper>
  )
}
