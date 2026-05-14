import { Router } from 'express';
import {
  categoriesHandler,
  healthHandler,
  scrapeHandler,
  storiesHandler,
} from '../controllers/discover.controller.js';

export function createDiscoverRouter() {
  const router = Router();

  router.get('/health', healthHandler);
  router.get('/categories', categoriesHandler);
  router.get('/stories', storiesHandler);
  router.get('/search', storiesHandler);
  router.post('/scrape', scrapeHandler);

  return router;
}
