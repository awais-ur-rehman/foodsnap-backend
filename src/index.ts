import cors from 'cors';
import express from 'express';
import pinoHttp from 'pino-http';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { errorMiddleware } from './middlewares/error.middleware';
import { rateLimitMiddleware } from './middlewares/rateLimit.middleware';
import routes from './routes';
import { logger } from './utils/logger';

const app = express();

app.use(cors({
  origin: env.corsOrigins,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(pinoHttp({ logger }));

app.use(rateLimitMiddleware);

app.use('/api/v1', routes);

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use(errorMiddleware);

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    
    app.listen(env.port, () => {
      logger.info(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
    });
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }
};

startServer();

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

