import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authRateLimiter, otpRateLimiter, generalRateLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

// Public routes (no authentication required)
router.post('/register', authRateLimiter, authController.register);
router.post('/login', authRateLimiter, authController.login);
router.post('/verify-email', otpRateLimiter, authController.verifyEmail);
router.post('/resend-otp', otpRateLimiter, authController.resendOTP);
router.post('/refresh', generalRateLimiter, authController.refreshToken);
router.post('/logout', generalRateLimiter, authController.logout);
router.post('/forgot-password', authRateLimiter, authController.forgotPassword);
router.post('/reset-password', authRateLimiter, authController.resetPassword);
router.get('/allowed-domains', generalRateLimiter, authController.getAllowedDomains);

// Protected routes (authentication required)
router.get('/me', authenticate, authController.getCurrentUser);
router.post('/logout-all', authenticate, authController.logoutAll);

// Error handler for auth routes
router.use(authController.authErrorHandler);

export default router;
