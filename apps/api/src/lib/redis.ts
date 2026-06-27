import IORedis from 'ioredis';

export const redis = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  lazyConnect: true,
  enableOfflineQueue: false,
});

let lastRedisErrorLogAt = 0;
redis.on('error', (error) => {
  const now = Date.now();
  if (now - lastRedisErrorLogAt < 30_000) return;
  lastRedisErrorLogAt = now;
  console.error(`[redis] ${error.message}`);
});
