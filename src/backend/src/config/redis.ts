import Redis from 'ioredis';

// Don't connect to Redis during tests
const isTestMode = process.env.NODE_ENV === 'test';

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryStrategy: (times) => {
    // Don't retry in test mode
    if (isTestMode) {
      return null;
    }
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: isTestMode ? 0 : 3,
  lazyConnect: isTestMode, // Don't auto-connect in tests
});

// Only log connection events if not in test mode
if (!isTestMode) {
  redis.on('connect', () => {
    console.log('✅ Redis connected');
  });

  redis.on('error', (err) => {
    console.error('❌ Redis error:', err);
  });
}

export default redis;
