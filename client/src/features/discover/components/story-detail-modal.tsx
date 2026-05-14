import { useEffect, useState } from 'react'
import type { Story } from '../../../shared/api/discover-api'
import { fetchStoryDetail } from '../../../shared/api/discover-api'
import { formatCategoryLabel } from '../../../shared/utils/format-category-label'
import '../styles/story-detail-modal.css'

type StoryDetailModalProps = {
  isOpen: boolean
  story: Story | null
  onClose: () => void
}

export function StoryDetailModal({ isOpen, story, onClose }: StoryDetailModalProps) {
  const [fullContent, setFullContent] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || !story) {
      setFullContent(null)
      setError(null)
      return
    }

    // If story already has full_content, use it
    if (story.full_content) {
      setFullContent(story.full_content)
      setError(null)
      return
    }

    // Otherwise, fetch it
    const loadContent = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const detail = await fetchStoryDetail(story.itemUrl)
        setFullContent(detail.full_content || null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load story content')
      } finally {
        setIsLoading(false)
      }
    }

    void loadContent()
  }, [isOpen, story])

  if (!isOpen || !story) return null

  return (
    <div className="story-detail-overlay" onClick={onClose}>
      <div className="story-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="story-detail-header">
          <div>
            <h2>{story.title}</h2>
            <p className="story-detail-meta">
              <span className="source">{story.source}</span>
              {story.publishedAt && (
                <span className="date">
                  {new Date(story.publishedAt).toLocaleString()}
                </span>
              )}
            </p>
            <div className="story-detail-categories">
              {story.category.map((cat) => (
                <span key={cat} className="category-badge">
                  {formatCategoryLabel(cat)}
                </span>
              ))}
            </div>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        <div className="story-detail-body">
          {isLoading && <div className="loading">Loading article content...</div>}
          {error && <div className="error">Error: {error}</div>}
          {!isLoading && !error && fullContent && (
            <div className="story-content">{fullContent}</div>
          )}
          {!isLoading && !error && !fullContent && (
            <div className="no-content">No article content available</div>
          )}
        </div>

        <div className="story-detail-footer">
          <a href={story.itemUrl} target="_blank" rel="noreferrer" className="view-original">
            View Original →
          </a>
        </div>
      </div>
    </div>
  )
}
