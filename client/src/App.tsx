import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import './App.css'

type Story = {
  id: number
  source: string
  sourceUrl: string
  itemUrl: string
  title: string
  description: string
  thumbnail: string | null
  publishedAt: string | null
  category: string[]
  scrapedAt: string
}

type CategoriesResponse = {
  categories: string[]
}

type StoriesResponse = {
  stories: Story[]
  hasMore: boolean
  nextOffset: number
}

const PAGE_SIZE = 10

function App() {
  const [categories, setCategories] = useState<string[]>(['all'])
  const [activeCategory, setActiveCategory] = useState('all')
  const [stories, setStories] = useState<Story[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const activeRequestId = useRef(0)

  const fetchCategories = async () => {
    setError(null)
    try {
      const response = await fetch('/categories')
      if (!response.ok) throw new Error('Failed to load categories')
      const data = (await response.json()) as CategoriesResponse
      setCategories(data.categories)
      if (!data.categories.includes(activeCategory)) {
        setActiveCategory('all')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch categories')
    }
  }

  const fetchStories = async (params: { category: string; search: string; offset: number; append: boolean }) => {
    const requestId = ++activeRequestId.current
    const { category, search, offset, append } = params
    if (append) {
      setLoadingMore(true)
    } else {
      setLoading(true)
      setStories([])
      setOffset(0)
    }
    setError(null)
    try {
      const endpoint = search.trim()
        ? `/search?category=${encodeURIComponent(category)}&q=${encodeURIComponent(search)}&limit=${PAGE_SIZE}&offset=${offset}`
        : `/stories?category=${encodeURIComponent(category)}&limit=${PAGE_SIZE}&offset=${offset}`
      const response = await fetch(endpoint)
      if (!response.ok) throw new Error('Failed to load stories')
      const data = (await response.json()) as StoriesResponse
      if (requestId !== activeRequestId.current) return
      setStories((current) => (append ? [...current, ...data.stories] : data.stories))
      setHasMore(data.hasMore)
      setOffset(data.nextOffset)
    } catch (err) {
      if (requestId === activeRequestId.current) {
        setError(err instanceof Error ? err.message : 'Unable to fetch stories')
      }
    } finally {
      if (requestId === activeRequestId.current) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setQuery(searchTerm.trim())
    }, 300)

    return () => clearTimeout(timeout)
  }, [searchTerm])

  useEffect(() => {
    fetchStories({ category: activeCategory, search: query, offset: 0, append: false })
  }, [activeCategory, query])

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || loading || loadingMore || !hasMore) return

    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !loadingMore && hasMore) {
        fetchStories({ category: activeCategory, search: query, offset, append: true })
      }
    }, { rootMargin: '400px 0px' })

    observer.observe(node)
    return () => observer.disconnect()
  }, [activeCategory, query, offset, hasMore, loading, loadingMore])

  const activeLabel = useMemo(() => {
    if (query.trim()) return `Search results for "${query.trim()}"`
    return activeCategory === 'all' ? 'All stories' : `Category: ${activeCategory}`
  }, [activeCategory, query])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setQuery(searchTerm.trim())
  }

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
      </header>

      <section className="toolbar-panel">
        <div className="tabs-panel">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={category === activeCategory ? 'tab active' : 'tab'}
              onClick={() => setActiveCategory(category)}
            >
              {category}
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
          <div className="message error">{error}</div>
        ) : loading ? (
          <div className="message">Fetching content...</div>
        ) : stories.length === 0 ? (
          <div className="message">No stories available for this view.</div>
        ) : (
          <>
            <div className="story-grid">
              {stories.map((story) => (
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
                    <span>{story.category.join(', ')}</span>
                  </div>
                </article>
              ))}
            </div>
            <div ref={sentinelRef} className="scroll-sentinel" aria-hidden="true" />
            <div className="loading-more">{loadingMore ? 'Loading more stories...' : hasMore ? 'Scroll for more' : 'You’re all caught up'}</div>
          </>
        )}
      </section>
    </div>
  )
}

export default App
