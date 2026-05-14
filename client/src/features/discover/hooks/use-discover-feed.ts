import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchCategories, fetchStories, triggerScrape, type Story } from '../../../shared/api/discover-api'
import { PAGE_SIZE } from '../../../shared/constants/discover'
import { useDebouncedValue } from '../../../shared/hooks/use-debounced-value'
import { formatCategoryLabel } from '../../../shared/utils/format-category-label'

function buildActiveLabel(activeCategory: string, query: string) {
  if (query.trim()) return `Search results for "${query.trim()}"`
  return activeCategory === 'all'
    ? 'All stories'
    : `Category: ${formatCategoryLabel(activeCategory)}`
}

export function useDiscoverFeed() {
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

  const debouncedSearchTerm = useDebouncedValue(searchTerm.trim(), 300)

  useEffect(() => {
    setQuery(debouncedSearchTerm)
  }, [debouncedSearchTerm])

  useEffect(() => {
    const categories = categoriesQuery.data?.categories ?? []
    if (categories.length && !categories.includes(activeCategory)) {
      setActiveCategory('all')
    }
  }, [activeCategory, categoriesQuery.data?.categories])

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

  const categories = categoriesQuery.data?.categories ?? ['all']
  const activeLabel = useMemo(
    () => buildActiveLabel(activeCategory, query),
    [activeCategory, query],
  )
  const loading = categoriesQuery.isLoading || storiesQuery.isLoading
  const loadingMore = storiesQuery.isFetchingNextPage
  const scraping = scrapeMutation.isPending
  const error = categoriesQuery.error ?? storiesQuery.error ?? scrapeMutation.error

  useEffect(() => {
    if (
      !sentinelNode ||
      storiesQuery.isLoading ||
      !storiesQuery.hasNextPage ||
      storiesQuery.isFetchingNextPage
    ) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void storiesQuery.fetchNextPage()
        }
      },
      { rootMargin: '400px 0px' },
    )

    observer.observe(sentinelNode)
    return () => observer.disconnect()
  }, [
    sentinelNode,
    storiesQuery.hasNextPage,
    storiesQuery.isFetchingNextPage,
    storiesQuery.isLoading,
    storiesQuery.fetchNextPage,
    stories.length,
  ])

  return {
    activeCategory,
    activeLabel,
    categories,
    error,
    loading,
    loadingMore,
    scraping,
    searchTerm,
    sentinelNode,
    setActiveCategory,
    setSearchTerm,
    setSentinelNode,
    stories,
    storiesQuery,
    scrape() {
      scrapeMutation.mutate()
    },
    submitSearch(event: FormEvent<HTMLFormElement>) {
      event.preventDefault()
      setQuery(searchTerm.trim())
    },
  }
}

export type DiscoverFeedState = ReturnType<typeof useDiscoverFeed>
export type DiscoverStory = Story
