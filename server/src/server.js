import 'dotenv/config';
import { httpServer } from './app.js';
import { prisma } from './services/prisma.js';
import { redis } from './services/redis.js';

const PORT = parseInt(process.env.PORT) || 5000;

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected');

    await redis.ping();
    console.log('✅ Redis connected');

    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV}]`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await prisma.$disconnect();
  redis.disconnect();
  process.exit(0);
});

bootstrap();
