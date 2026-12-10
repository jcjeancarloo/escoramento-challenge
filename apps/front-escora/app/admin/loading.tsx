export default function Loading() {
  return <main className="route-loading" aria-label="Carregando página" aria-busy="true">
    <span className="loading-spinner loading-spinner-large" aria-hidden="true" />
    <div className="skeleton-block skeleton-label" />
    <div className="skeleton-block skeleton-title" />
    <div className="skeleton-block skeleton-copy" />
    <div className="skeleton-block skeleton-card" />
  </main>
}
