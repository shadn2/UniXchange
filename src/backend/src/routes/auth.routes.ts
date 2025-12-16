import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Public routes (no authentication required)
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/verify-email', authController.verifyEmail);
router.post('/resend-otp', authController.resendOTP);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.get('/allowed-domains', authController.getAllowedDomains);

// Protected routes (authentication required)
router.get('/me', authenticate, authController.getCurrentUser);
router.post('/logout-all', authenticate, authController.logoutAll);

// Error handler for auth routes
router.use(authController.authErrorHandler);

export default router;
