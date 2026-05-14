export function StorySkeleton() {
  return (
    <article className="story-card story-skeleton">
      <div className="story-image skeleton-block" />
      <div className="story-body">
        <div className="skeleton-line skeleton-line--short" />
        <div className="skeleton-line" />
        <div className="skeleton-line skeleton-line--wide" />
      </div>
      <div className="story-meta">
        <span className="skeleton-line skeleton-line--tiny" />
        <span className="skeleton-line skeleton-line--tiny" />
      </div>
    </article>
  )
}
