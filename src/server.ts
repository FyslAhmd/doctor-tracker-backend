import type { Server } from 'http';
import app from './app';
import { connectDB, disconnectDB } from './config/db';
import { env } from './config/env';

let server: Server | undefined;

async function startServer(): Promise<void> {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.info(
        `[server] Doctor Tracker API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
      );
    });
  } catch (error) {
    console.error('[server] Failed to start:', error);
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  console.info(`\n[server] ${signal} received. Shutting down gracefully...`);

  if (server) {
    await new Promise<void>((resolve) => {
      server?.close(() => resolve());
    });
  }

  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('[server] Unhandled rejection:', reason);
  void shutdown('unhandledRejection');
});

process.on('uncaughtException', (error: Error) => {
  console.error('[server] Uncaught exception:', error);
  void shutdown('uncaughtException');
});

void startServer();
