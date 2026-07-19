import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import categoriesRouter from './routes/categories';
import healthRouter from './routes/health';
import runsRouter from './routes/runs';
import ticketsRouter from './routes/tickets';

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(requestLogger);
  app.use('/api', healthRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/tickets', ticketsRouter);
  app.use('/api/runs', runsRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
