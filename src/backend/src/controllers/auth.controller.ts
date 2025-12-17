import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import * as authService from '../services/auth.service';
import {
  registerSchema,
  loginSchema,
  verifyOTPSchema,
  resendOTPSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators';

/**
 * Helper to handle async errors
 */
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * POST /auth/register
 * Register a new user
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);
  const result = await authService.register(input);
  res.status(201).json(result);
});

/**
 * POST /auth/verify-email
 * Verify email with OTP
 */
export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const input = verifyOTPSchema.parse(req.body);
  const result = await authService.verifyEmail(input);
  res.json(result);
});

/**
 * POST /auth/resend-otp
 * Resend OTP for email verification
 */
export const resendOTP = asyncHandler(async (req: Request, res: Response) => {
  const { email } = resendOTPSchema.parse(req.body);
  const result = await authService.resendOTP(email);
  res.json(result);
});

/**
 * POST /auth/login
 * Login with email and password
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const result = await authService.login(input);
  res.json(result);
});

/**
 * POST /auth/refresh
 * Refresh access token
 */
export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const input = refreshTokenSchema.parse(req.body);
  const result = await authService.refreshAccessToken(input);
  res.json(result);
});

/**
 * POST /auth/logout
 * Logout (revoke refresh token)
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  
  if (refreshToken) {
    await authService.logout(refreshToken);
  }
  
  res.json({ message: 'Logged out successfully' });
});

/**
 * POST /auth/logout-all
 * Logout from all devices (requires authentication)
 */
export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  // @ts-ignore - user is added by auth middleware
  const userId = req.user?.id;
  
  if (!userId) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  
  const result = await authService.logoutAll(userId);
  res.json(result);
});

/**
 * POST /auth/forgot-password
 * Request password reset
 */
export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = forgotPasswordSchema.parse(req.body);
  const result = await authService.forgotPassword(email);
  res.json(result);
});

/**
 * POST /auth/reset-password
 * Reset password with OTP
 */
export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const input = resetPasswordSchema.parse(req.body);
  const result = await authService.resetPassword(input);
  res.json(result);
});

/**
 * GET /auth/allowed-domains
 * Get list of allowed email domains
 */
export const getAllowedDomains = asyncHandler(async (_req: Request, res: Response) => {
  const domains = await authService.getAllowedDomains();
  res.json({ domains });
});

/**
 * GET /auth/me
 * Get current user (requires authentication)
 */
export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  // @ts-ignore - user is added by auth middleware
  const userId = req.user?.id;
  
  if (!userId) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  
  const user = await authService.getUserByIdForAuth(userId);
  
  if (!user) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  
  res.json({ user });
});

/**
 * Error handling middleware for auth routes
 */
export const authErrorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const issues = err.issues || [];
    res.status(400).json({
      message: 'Validation error',
      errors: issues.map((e) => ({
        field: String(e.path.join('.')),
        message: e.message,
      })),
    });
    return;
  }

  // Handle custom auth errors
  if (err instanceof authService.AuthError) {
    res.status(err.statusCode).json({
      message: err.message,
      code: err.code,
    });
    return;
  }

  // Pass to global error handler
  next(err);
};
