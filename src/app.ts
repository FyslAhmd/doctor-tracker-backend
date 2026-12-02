import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/cors';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { apiRateLimiter } from './middleware/rateLimiter';
import v1Routes from './routes';

const app = express();

// Trust first proxy (Render / Vercel rewrite proxy) for accurate client IPs & secure cookies
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// Strict CORS with credentials
app.use(cors(corsOptions));

// Gzip/Brotli response compression
app.use(compression());

// Body & cookie parsers with strict size limit
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Prevent NoSQL operator injection ($gt, $ne, etc.)
app.use(mongoSanitize());

// Request logging
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Global rate limit for API routes
app.use('/api', apiRateLimiter);

// Versioned REST API routes
app.use('/api/v1', v1Routes);

// 404 & central error handling
app.use(notFound);
app.use(errorHandler);

export default app;
