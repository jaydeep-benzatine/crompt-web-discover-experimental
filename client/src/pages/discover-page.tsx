import { useState } from 'react'
import { useDiscoverFeed } from '../features/discover/hooks/use-discover-feed'
import { CategoryTabs } from '../features/discover/components/category-tabs'
import { DiscoverFeed } from '../features/discover/components/discover-feed'
import { DiscoverHero } from '../features/discover/components/discover-hero'
import { StoryDetailModal } from '../features/discover/components/story-detail-modal'
import type { Story } from '../shared/api/discover-api'

export function DiscoverPage() {
  const feed = useDiscoverFeed()
  const [selectedStory, setSelectedStory] = useState<Story | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleReadMore = (story: Story) => {
    setSelectedStory(story)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedStory(null)
  }

  return (
    <div className="app-shell">
      <DiscoverHero
        searchTerm={feed.searchTerm}
        onSearchTermChange={feed.setSearchTerm}
        onSubmit={feed.submitSearch}
        onScrape={feed.scrape}
        scraping={feed.scraping}
      />

      <section className="toolbar-panel">
        <CategoryTabs
          categories={feed.categories}
          activeCategory={feed.activeCategory}
          onSelectCategory={feed.setActiveCategory}
        />
        <div className="content-header">
          <div>
            <h2>{feed.activeLabel}</h2>
            <p className="status">{feed.stories.length} stories loaded</p>
          </div>
        </div>
      </section>

      <section className="content-panel">
        <DiscoverFeed
          error={feed.error}
          loading={feed.loading || feed.scraping}
          loadingMore={feed.loadingMore}
          hasMore={feed.storiesQuery.hasNextPage}
          stories={feed.stories}
          sentinelRef={feed.setSentinelNode}
          onReadMore={handleReadMore}
        />
      </section>

      <StoryDetailModal
        isOpen={isModalOpen}
        story={selectedStory}
        onClose={handleCloseModal}
      />
    </div>
  )
}
