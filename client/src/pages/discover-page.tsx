import { useDiscoverFeed } from '../features/discover/hooks/use-discover-feed'
import { CategoryTabs } from '../features/discover/components/category-tabs'
import { DiscoverFeed } from '../features/discover/components/discover-feed'
import { DiscoverHero } from '../features/discover/components/discover-hero'

export function DiscoverPage() {
  const feed = useDiscoverFeed()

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
        />
      </section>
    </div>
  )
}
