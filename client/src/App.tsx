import { useEffect, useMemo, useState } from 'react'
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
}

const API_BASE = ''

function App() {
  const [categories, setCategories] = useState<string[]>(['all'])
  const [activeCategory, setActiveCategory] = useState('all')
  const [stories, setStories] = useState<Story[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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

  const fetchStories = async (category: string) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/stories?category=${encodeURIComponent(category)}`)
      if (!response.ok) throw new Error('Failed to load stories')
      const data = (await response.json()) as StoriesResponse
      setStories(data.stories)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch stories')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchStories(activeCategory)
  }, [activeCategory])

  const activeLabel = useMemo(
    () => (activeCategory === 'all' ? 'All stories' : `Category: ${activeCategory}`),
    [activeCategory],
  )

  return (
    <div className="app-shell">
      <header className="hero-panel">
        <div>
          <p className="eyebrow">Discover</p>
          <h1>Latest stories from your scraper</h1>
          <p className="subtitle">
            Browse scraped headlines by topic. Select a category tab to load only related stories.
          </p>
        </div>
      </header>

      <section className="tabs-panel">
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
      </section>

      <section className="content-panel">
        <div className="content-header">
          <h2>{activeLabel}</h2>
          {loading && <span className="status">Loading...</span>}
          {!loading && !error && <span className="status">{stories.length} stories</span>}
        </div>

        {error ? (
          <div className="message error">{error}</div>
        ) : loading ? (
          <div className="message">Fetching content...</div>
        ) : stories.length === 0 ? (
          <div className="message">No stories available for this category.</div>
        ) : (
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
        )}
      </section>
    </div>
  )
}

export default App
