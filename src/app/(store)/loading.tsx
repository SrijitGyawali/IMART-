import { ScrollToTop } from "@/components/storefront/scroll-to-top";

export default function StoreLoading() {
  return <div className="store-container page-skeleton" role="status" aria-label="Loading">
    <ScrollToTop />
    <div className="skeleton-line skeleton-title" />
    <div className="skeleton-line skeleton-subtitle" />
    <div className="skeleton-grid">
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton-card" style={{ animationDelay: `${i * 60}ms` }} />)}
    </div>
  </div>;
}
