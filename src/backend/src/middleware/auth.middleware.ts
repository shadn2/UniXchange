import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { getUserByIdForAuth } from '../services/auth.service';

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        fullName: string;
        verified: boolean;
        role: 'STUDENT' | 'ADMIN' | 'MODERATOR';
      };
    }
  }
}

/**
 * Authentication middleware
 * Verifies JWT access token and attaches user to request
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        message: 'Authentication required',
        code: 'NO_TOKEN',
      });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const payload = verifyAccessToken(token);
    
    if (!payload) {
      res.status(401).json({
        message: 'Invalid or expired token',
        code: 'INVALID_TOKEN',
      });
      return;
    }

    // Get user from database
    const user = await getUserByIdForAuth(payload.userId);
    
    if (!user) {
      res.status(401).json({
        message: 'User not found',
        code: 'USER_NOT_FOUND',
      });
      return;
    }

    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      verified: user.verified,
      role: user.role || 'STUDENT', // Default to STUDENT if role not set
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      message: 'Authentication failed',
      code: 'AUTH_ERROR',
    });
  }
};

/**
 * Optional authentication middleware
 * Same as authenticate but doesn't fail if no token provided
 * Useful for routes that work differently for authenticated users
 */
export const optionalAuthenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without user
      next();
      return;
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);
    
    if (payload) {
      const user = await getUserByIdForAuth(payload.userId);
      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          verified: user.verified,
          role: user.role || 'STUDENT',
        };
      }
    }

    next();
  } catch (error) {
    // Don't fail on errors, just continue without user
    next();
  }
};

/**
 * Require verified email middleware
 * Must be used after authenticate middleware
 */
export const requireVerified = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      message: 'Authentication required',
      code: 'NO_USER',
    });
    return;
  }

  if (!req.user.verified) {
    res.status(403).json({
      message: 'Email verification required',
      code: 'EMAIL_NOT_VERIFIED',
    });
    return;
  }

  next();
};
