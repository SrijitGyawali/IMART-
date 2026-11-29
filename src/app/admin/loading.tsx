export default function AdminLoading() {
  return <main className="ops-page" role="status" aria-label="Loading">
    <div className="ops-skeleton ops-skeleton-title" />
    <div className="ops-skeleton ops-skeleton-subtitle" />
    <div className="ops-skeleton-table">
      {Array.from({ length: 7 }, (_, i) => <div key={i} className="ops-skeleton ops-skeleton-row" style={{ animationDelay: `${i * 50}ms` }} />)}
    </div>
  </main>;
}
