import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/cors';
import { connectDB } from './config/db';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { apiRateLimiter } from './middleware/rateLimiter';
import v1Routes from './routes';
import { asyncHandler } from './utils/asyncHandler';

const app = express();

// Trust first proxy (Render / Vercel rewrite proxy) for accurate client IPs & secure cookies
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors(corsOptions));
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(mongoSanitize());

if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.use('/api', apiRateLimiter);
app.use(
  '/api/v1',
  asyncHandler(async (_req, _res, next) => {
    await connectDB();
    next();
  })
);
app.use('/api/v1', v1Routes);

app.use(notFound);
app.use(errorHandler);

export default app;
