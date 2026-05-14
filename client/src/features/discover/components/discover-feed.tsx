import { ApiError, type Story } from '../../../shared/api/discover-api'
import { StoryCard } from './story-card'
import { StorySkeleton } from './story-skeleton'

type DiscoverFeedProps = {
  error: unknown
  loading: boolean
  loadingMore: boolean
  hasMore: boolean | undefined
  stories: Story[]
  sentinelRef: (node: HTMLDivElement | null) => void
  onReadMore: (story: Story) => void
}

export function DiscoverFeed({
  error,
  loading,
  loadingMore,
  hasMore,
  stories,
  sentinelRef,
  onReadMore,
}: DiscoverFeedProps) {
  if (error) {
    return (
      <div className="message error">
        {error instanceof ApiError ? error.message : 'Something went wrong'}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="story-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <StorySkeleton key={index} />
        ))}
      </div>
    )
  }

  if (stories.length === 0) {
    return <div className="message">No stories available for this view.</div>
  }

  return (
    <>
      <div className="story-grid">
        {stories.map((story) => (
          <StoryCard key={story.id} story={story} onReadMore={onReadMore} />
        ))}
      </div>
      <div className="scroll-sentinel" ref={sentinelRef} aria-hidden="true" />
      <div className="loading-more">
        {loadingMore ? 'Loading more stories...' : hasMore ? 'Scroll for more' : "You're all caught up"}
      </div>
    </>
  )
}
