import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, fetchCategories, fetchStories, triggerScrape, type Story } from './api'
import './App.css'

const PAGE_SIZE = 10

function formatCategoryLabel(value: string) {
  if (value === 'all') return 'All'
  return value
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function StorySkeleton() {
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

export default function App() {
  const queryClient = useQueryClient()
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [query, setQuery] = useState('')
  const [sentinelNode, setSentinelNode] = useState<HTMLDivElement | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 5 * 60 * 1000,
    retry: 2,
  })

  useEffect(() => {
    const categories = categoriesQuery.data?.categories ?? []
    if (categories.length && !categories.includes(activeCategory)) {
      setActiveCategory('all')
    }
  }, [activeCategory, categoriesQuery.data?.categories])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setQuery(searchTerm.trim())
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [searchTerm])

  const storiesQuery = useInfiniteQuery({
    queryKey: ['stories', activeCategory, query],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchStories({
        category: activeCategory,
        search: query,
        offset: pageParam,
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextOffset : undefined),
    staleTime: 30 * 1000,
    retry: 2,
  })

  const scrapeMutation = useMutation({
    mutationFn: triggerScrape,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['categories'] })
      await queryClient.invalidateQueries({ queryKey: ['stories'] })
    },
  })

  const stories = useMemo(
    () => storiesQuery.data?.pages.flatMap((page) => page.stories) ?? [],
    [storiesQuery.data?.pages],
  )

  const activeLabel = useMemo(() => {
    if (query.trim()) return `Search results for "${query.trim()}"`
    return activeCategory === 'all' ? 'All stories' : `Category: ${formatCategoryLabel(activeCategory)}`
  }, [activeCategory, query])

  const loading = categoriesQuery.isLoading || storiesQuery.isLoading
  const loadingMore = storiesQuery.isFetchingNextPage
  const scraping = scrapeMutation.isPending
  const error = categoriesQuery.error ?? storiesQuery.error ?? scrapeMutation.error

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setQuery(searchTerm.trim())
  }

  useEffect(() => {
    if (!sentinelNode || storiesQuery.isLoading || !storiesQuery.hasNextPage || storiesQuery.isFetchingNextPage) return

    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        void storiesQuery.fetchNextPage()
      }
    }, { rootMargin: '400px 0px' })

    observer.observe(sentinelNode)
    return () => observer.disconnect()
  }, [sentinelNode, storiesQuery.hasNextPage, storiesQuery.isFetchingNextPage, storiesQuery.isLoading, storiesQuery.fetchNextPage, stories.length])

  return (
    <div className="app-shell">
      <header className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Discover</p>
          <h1>Fresh stories, cleaner browsing</h1>
          <p className="subtitle">
            Search across scraped headlines, narrow by category, and keep scrolling as more stories arrive.
          </p>
        </div>

        <div className="hero-controls">
          <form className="search-bar" onSubmit={handleSubmit}>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search titles, descriptions, or sources"
              aria-label="Search stories"
            />
            <button type="submit">Search</button>
          </form>

          <button
            type="button"
            className="scrape-button"
            onClick={() => scrapeMutation.mutate()}
            disabled={scraping}
          >
            {scraping ? 'Scraping...' : 'Scrape new news'}
          </button>
        </div>
      </header>

      <section className="toolbar-panel">
        <div className="tabs-panel">
          {(categoriesQuery.data?.categories ?? ['all']).map((category) => (
            <button
              key={category}
              type="button"
              className={category === activeCategory ? 'tab active' : 'tab'}
              onClick={() => setActiveCategory(category)}
            >
              {formatCategoryLabel(category)}
            </button>
          ))}
        </div>
        <div className="content-header">
          <div>
            <h2>{activeLabel}</h2>
            <p className="status">{stories.length} stories loaded</p>
          </div>
        </div>
      </section>

      <section className="content-panel">
        {error ? (
          <div className="message error">
            {error instanceof ApiError ? error.message : 'Something went wrong'}
          </div>
        ) : loading || scrapeMutation.isPending ? (
          <div className="story-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <StorySkeleton key={index} />
            ))}
          </div>
        ) : stories.length === 0 ? (
          <div className="message">No stories available for this view.</div>
        ) : (
          <>
            <div className="story-grid">
              {stories.map((story: Story) => (
                <article key={story.id} className="story-card">
                  <a href={story.itemUrl} target="_blank" rel="noreferrer" className="story-link">
                    <div className="story-image">
                      {story.thumbnail ? <img src={story.thumbnail} alt={story.title} /> : <div className="fallback-image">No image</div>}
                    </div>
                    <div className="story-body">
                      <p className="story-source">{story.source}</p>
                      <h3>{story.title}</h3>
                      <p className="story-description">{story.description || 'No description available.'}</p>
                    </div>
                  </a>
                  <div className="story-meta">
                    <span>{story.publishedAt ? new Date(story.publishedAt).toLocaleString() : 'No publish date'}</span>
                    <span>{story.category.map(formatCategoryLabel).join(', ')}</span>
                  </div>
                </article>
              ))}
            </div>
            <div className="scroll-sentinel" ref={setSentinelNode} aria-hidden="true" />
            <div className="loading-more">{loadingMore ? 'Loading more stories...' : storiesQuery.hasNextPage ? 'Scroll for more' : "You're all caught up"}</div>
          </>
        )}
      </section>
    </div>
  )
}
