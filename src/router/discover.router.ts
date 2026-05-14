import { Router } from 'express';
import {
  categoriesHandler,
  healthHandler,
  scrapeHandler,
  storyHandler,
  storiesHandler,
} from '../controller/discover.controller.js';

export function createDiscoverRouter() {
  const router = Router();

  router.get('/health', healthHandler);
  router.get('/categories', categoriesHandler);
  router.get('/stories', storiesHandler);
  router.get('/search', storiesHandler);
  router.get('/story', storyHandler);
  router.post('/scrape', scrapeHandler);

  return router;
}
