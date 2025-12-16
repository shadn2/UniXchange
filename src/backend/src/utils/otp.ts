import crypto from 'crypto';

/**
 * Generate a 6-digit OTP code
 */
export const generateOTP = (): string => {
  // Generate random bytes and convert to a 6-digit number
  const randomBytes = crypto.randomBytes(3);
  const num = parseInt(randomBytes.toString('hex'), 16);
  
  // Ensure it's always 6 digits (100000 - 999999)
  const otp = (num % 900000) + 100000;
  
  return otp.toString();
};

/**
 * OTP expiry time in minutes
 */
export const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);

/**
 * Calculate OTP expiry date (current time + expiry minutes)
 */
export const getOTPExpiryDate = (): Date => {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + OTP_EXPIRY_MINUTES);
  return expiry;
};

/**
 * Check if OTP is expired
 */
export const isOTPExpired = (expiryDate: Date): boolean => {
  return new Date() > new Date(expiryDate);
};

/**
 * Hash OTP for storage (we don't store plain OTPs)
 * Using SHA256 since OTPs are short-lived and brute-force resistant due to rate limiting
 */
export const hashOTP = (otp: string): string => {
  return crypto.createHash('sha256').update(otp).digest('hex');
};

/**
 * Verify OTP by comparing hashes
 */
export const verifyOTP = (inputOTP: string, storedHash: string): boolean => {
  const inputHash = hashOTP(inputOTP);
  return inputHash === storedHash;
};
