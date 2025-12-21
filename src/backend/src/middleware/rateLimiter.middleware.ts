import { Request, Response, NextFunction } from 'express';
import redis from '../config/redis';

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
  message?: string;
  keyGenerator?: (req: Request) => string;
}

/**
 * Create a rate limiter middleware using Redis
 */
export const createRateLimiter = (config: RateLimitConfig) => {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests, please try again later.',
    keyGenerator = (req) => req.ip || 'unknown',
  } = config;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Skip rate limiting if Redis is not connected (e.g., in tests)
      if (redis.status !== 'ready') {
        next();
        return;
      }

      const key = `ratelimit:${keyGenerator(req)}`;
      const current = await redis.incr(key);

      if (current === 1) {
        // First request in window - set expiry
        await redis.pexpire(key, windowMs);
      }

      if (current > maxRequests) {
        res.status(429).json({
          success: false,
          message,
          retryAfter: Math.ceil(windowMs / 1000),
        });
        return;
      }

      // Add rate limit headers
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - current).toString());

      next();
    } catch (error) {
      console.error('Rate limiter error:', error);
      // On Redis failure, allow request through (fail open)
      next();
    }
  };
};

/**
 * Rate limiter for authentication endpoints (login, register)
 * 20 requests per 15 minutes per IP
 */
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 20,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

/**
 * Rate limiter for OTP requests
 * 3 requests per 10 minutes per email
 */
export const otpRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  maxRequests: 3,
  message: 'Too many OTP requests. Please try again in 10 minutes.',
  keyGenerator: (req) => `otp:${req.body.email || req.ip}`,
});

/**
 * Rate limiter for messaging
 * 100 messages per minute per user
 */
export const messageRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100,
  message: 'Slow down! Too many messages sent.',
  keyGenerator: (req) => `msg:${(req as any).user?.id || req.ip}`,
});

/**
 * Rate limiter for reports
 * 10 reports per hour per user
 */
export const reportRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 10,
  message: 'Too many reports submitted. Please try again later.',
  keyGenerator: (req) => `report:${(req as any).user?.id || req.ip}`,
});

/**
 * General API rate limiter
 * 1000 requests per 15 minutes per IP
 */
export const generalRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 1000,
  message: 'Rate limit exceeded. Please slow down.',
});
