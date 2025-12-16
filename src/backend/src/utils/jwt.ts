import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';

// Token payload types
interface AccessTokenPayload {
  userId: string;
  email: string;
  type: 'access';
}

interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
  type: 'refresh';
}

// Get secrets from env (with fallbacks for dev - NEVER use these in production!)
const getAccessSecret = (): Secret => process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me';
const getRefreshSecret = (): Secret => process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me';

// Token expiry times (in seconds)
const ACCESS_TOKEN_EXPIRY = 15 * 60; // 15 minutes
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60; // 7 days

/**
 * Generate an access token (short-lived, used for API requests)
 */
export const generateAccessToken = (userId: string, email: string): string => {
  const payload: AccessTokenPayload = {
    userId,
    email,
    type: 'access',
  };

  const options: SignOptions = {
    expiresIn: ACCESS_TOKEN_EXPIRY,
  };

  return jwt.sign(payload, getAccessSecret(), options);
};

/**
 * Generate a refresh token (long-lived, used to get new access tokens)
 * Returns the token and a unique tokenId (stored in DB to allow revocation)
 */
export const generateRefreshToken = (userId: string): { token: string; tokenId: string } => {
  const tokenId = crypto.randomUUID();
  
  const payload: RefreshTokenPayload = {
    userId,
    tokenId,
    type: 'refresh',
  };

  const options: SignOptions = {
    expiresIn: REFRESH_TOKEN_EXPIRY,
  };

  const token = jwt.sign(payload, getRefreshSecret(), options);

  return { token, tokenId };
};

/**
 * Verify an access token and return the payload
 */
export const verifyAccessToken = (token: string): AccessTokenPayload | null => {
  try {
    const decoded = jwt.verify(token, getAccessSecret()) as AccessTokenPayload;
    
    if (decoded.type !== 'access') {
      return null;
    }
    
    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Verify a refresh token and return the payload
 */
export const verifyRefreshToken = (token: string): RefreshTokenPayload | null => {
  try {
    const decoded = jwt.verify(token, getRefreshSecret()) as RefreshTokenPayload;
    
    if (decoded.type !== 'refresh') {
      return null;
    }
    
    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Generate both tokens at once (used during login)
 */
export const generateTokenPair = (userId: string, email: string) => {
  const accessToken = generateAccessToken(userId, email);
  const { token: refreshToken, tokenId } = generateRefreshToken(userId);

  return {
    accessToken,
    refreshToken,
    refreshTokenId: tokenId,
  };
};
