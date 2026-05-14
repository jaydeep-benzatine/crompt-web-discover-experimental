import type { Story } from '../../../shared/api/discover-api'
import { formatCategoryLabel } from '../../../shared/utils/format-category-label'

type StoryCardProps = {
  story: Story
  onReadMore: (story: Story) => void
}

export function StoryCard({ story, onReadMore }: StoryCardProps) {
  const handleReadMore = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onReadMore(story)
  }

  return (
    <article className="story-card">
      <a href={story.itemUrl} target="_blank" rel="noreferrer" className="story-link">
        <div className="story-image">
          {story.thumbnail ? (
            <img src={story.thumbnail} alt={story.title} />
          ) : (
            <div className="fallback-image">No image</div>
          )}
        </div>
        <div className="story-body">
          <p className="story-source">{story.source}</p>
          <h3>{story.title}</h3>
          <p className="story-description">
            {story.description || 'No description available.'}
          </p>
        </div>
      </a>
      <div className="story-meta">
        <span>{story.publishedAt ? new Date(story.publishedAt).toLocaleString() : 'No publish date'}</span>
        <span>{story.category.map(formatCategoryLabel).join(', ')}</span>
      </div>
      <div className="story-actions">
        <button className="read-more-button" onClick={handleReadMore}>
          Read Full Article
        </button>
      </div>
    </article>
  )
}
