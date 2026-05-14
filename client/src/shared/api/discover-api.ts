export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3000'

export type Story = {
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
  full_content?: string | null
}

export type CategoriesResponse = {
  categories: string[]
}

export type StoriesResponse = {
  stories: Story[]
  hasMore: boolean
  nextOffset: number
}

export type StoryQueryParams = {
  category: string
  search: string
  offset: number
  limit: number
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 15000)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    })

    if (!response.ok) {
      let message = `Request failed with status ${response.status}`
      try {
        const payload = (await response.json()) as { error?: string }
        if (payload?.error) message = payload.error
      } catch {
        // ignore non-json error payloads
      }
      throw new ApiError(message, response.status)
    }

    return (await response.json()) as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Request timed out', 408)
    }
    throw new ApiError(error instanceof Error ? error.message : 'Network request failed', 0)
  } finally {
    window.clearTimeout(timeout)
  }
}

export function fetchCategories() {
  return requestJson<CategoriesResponse>('/categories')
}

export function fetchStories(params: StoryQueryParams) {
  const { category, search, offset, limit } = params
  const query = new URLSearchParams({
    category,
    limit: String(limit),
    offset: String(offset),
  })

  if (search.trim()) {
    query.set('q', search.trim())
    return requestJson<StoriesResponse>(`/search?${query.toString()}`)
  }

  return requestJson<StoriesResponse>(`/stories?${query.toString()}`)
}

export function fetchStoryDetail(itemUrl: string) {
  const query = new URLSearchParams({ url: itemUrl })
  return requestJson<Story>(`/story?${query.toString()}`)
}

export function triggerScrape() {
  return requestJson<{ saved: number }>('/scrape', { method: 'POST' })
}
