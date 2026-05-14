import cors from 'cors';
import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createDiscoverRouter } from './routes/discover.routes.js';
import { errorHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';

type CreateAppOptions = {
  clientDistDir?: string;
};

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const clientDistDir = options.clientDistDir ?? path.resolve(process.cwd(), 'client/dist');

  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json());
  app.use(requestLogger);
  app.use(createDiscoverRouter());

  if (existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get(/.*/, (_request, response) => {
      response.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
