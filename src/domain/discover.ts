export type DiscoverItem = {
  source: string;
  sourceUrl: string;
  itemUrl: string;
  title: string;
  description: string;
  thumbnail: string | null;
  publishedAt: string | null;
  category: string[];
  scrapedAt: string;
};

export type StoredDiscoverItem = DiscoverItem & {
  id: number;
};

export type StoryQueryOptions = {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export type StoryPage = {
  stories: StoredDiscoverItem[];
  hasMore: boolean;
  nextOffset: number;
};
