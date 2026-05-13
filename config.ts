export type SiteConfig = {
  name: string;
  url: string;
  categories: string[];
  rss?: string;
};

export const sites: SiteConfig[] = [
  {
    name: 'BBC News',
    url: 'https://www.bbc.com/news',
    rss: 'https://feeds.bbci.co.uk/news/rss.xml',
    categories: ['news'],
  },
  {
    name: 'TechCrunch',
    url: 'https://techcrunch.com',
    rss: 'https://techcrunch.com/feed/',
    categories: ['technology'],
  },
  {
    name: 'The Guardian - World',
    url: 'https://www.theguardian.com/world',
    rss: 'https://www.theguardian.com/world/rss',
    categories: ['world'],
  },
  {
    name: 'CNN Top Stories',
    url: 'https://www.cnn.com',
    rss: 'https://rss.cnn.com/rss/cnn_topstories.rss',
    categories: ['news'],
  },
  {
    name: 'Hacker News',
    url: 'https://news.ycombinator.com',
    rss: 'https://news.ycombinator.com/rss',
    categories: ['technology', 'startup'],
  },
  {
    name: 'Ars Technica',
    url: 'http://feeds.arstechnica.com/arstechnica/index/',
    rss: 'http://feeds.arstechnica.com/arstechnica/index/',
    categories: ['technology', 'startup'],
  },
  {
    name: 'LWN',
    url: 'https://lwn.net/',
    rss: 'https://lwn.net/headlines/newrss',
    categories: ['technology', 'startup'],
  },
  // {
  //   name: 'Reuters',
  //   url: 'http://feeds.reuters.com/Reuters/worldNews',
  //   url: 'http://feeds.reuters.com/Reuters/worldNews',
  //   categories: ['technology', 'startup', 'world'],
  // },
];
