import type { FormEvent } from 'react'

type DiscoverHeroProps = {
  searchTerm: string
  onSearchTermChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onScrape: () => void
  scraping: boolean
}

export function DiscoverHero({
  searchTerm,
  onSearchTermChange,
  onSubmit,
  onScrape,
  scraping,
}: DiscoverHeroProps) {
  return (
    <header className="hero-panel">
      <div className="hero-copy">
        <p className="eyebrow">Discover</p>
        <h1>Fresh stories, cleaner browsing</h1>
        <p className="subtitle">
          Search across scraped headlines, narrow by category, and keep scrolling as more stories arrive.
        </p>
      </div>

      <div className="hero-controls">
        <form className="search-bar" onSubmit={onSubmit}>
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => onSearchTermChange(event.target.value)}
            placeholder="Search titles, descriptions, or sources"
            aria-label="Search stories"
          />
          <button type="submit">Search</button>
        </form>

        <button
          type="button"
          className="scrape-button"
          onClick={onScrape}
          disabled={scraping}
        >
          {scraping ? 'Scraping...' : 'Scrape new news'}
        </button>
      </div>
    </header>
  )
}
