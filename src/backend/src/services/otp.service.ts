import redis from '../config/redis';

interface OTPData {
  code: string;
  email: string;
  createdAt: number;
}

const OTP_EXPIRY_SECONDS = 10 * 60; // 10 minutes
const OTP_PREFIX = 'otp:';

/**
 * Store OTP in Redis with automatic expiry
 */
export const storeOTP = async (email: string, code: string): Promise<void> => {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  const data: OTPData = {
    code,
    email,
    createdAt: Date.now(),
  };

  await redis.setex(key, OTP_EXPIRY_SECONDS, JSON.stringify(data));
};

/**
 * Verify and consume OTP (one-time use)
 */
export const verifyOTP = async (email: string, code: string): Promise<boolean> => {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  const dataStr = await redis.get(key);

  if (!dataStr) {
    return false; // OTP expired or doesn't exist
  }

  const data: OTPData = JSON.parse(dataStr);

  if (data.code !== code) {
    return false; // Wrong code
  }

  // OTP is valid - delete it (one-time use)
  await redis.del(key);
  return true;
};

/**
 * Get remaining TTL for an OTP
 */
export const getOTPTimeRemaining = async (email: string): Promise<number> => {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  const ttl = await redis.ttl(key);
  return ttl > 0 ? ttl : 0;
};

/**
 * Delete OTP manually (e.g., for cleanup)
 */
export const deleteOTP = async (email: string): Promise<void> => {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  await redis.del(key);
};
