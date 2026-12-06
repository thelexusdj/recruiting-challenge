import express from 'express';
import { authMiddleware } from './auth.js';
import { ordersRouter } from './routes/orders.js';
import { revenueRouter } from './routes/revenue.js';
import { metricsRouter } from './routes/metrics.js';

/**
 * Builds the Express app without listening.
 *
 * Separating construction from `listen` is what makes route-level tests possible: a test
 * binds an ephemeral port and exercises the real middleware chain, including the 401 and
 * 404 translations that unit tests cannot see (ADR-0012).
 */
export function createApp(): express.Express {
  const app = express();

  app.use(express.json());
  app.use(express.static('public'));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/orders', authMiddleware, ordersRouter);
  app.use('/api/revenue', authMiddleware, revenueRouter);
  app.use('/api/metrics', authMiddleware, metricsRouter);

  // Four arguments are what marks this as the error handler. Keep it last.
  app.use(
    (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error(err);
      res.status(500).json({ error: 'internal_error' });
    },
  );

  return app;
}
