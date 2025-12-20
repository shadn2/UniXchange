import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Protected routes (authentication required)
router.get('/me', authenticate, userController.getMyProfile);
router.put('/me', authenticate, userController.updateMyProfile);
router.post('/me/push-token', authenticate, userController.savePushToken);

// Public routes
router.get('/:id', userController.getUserProfile);

router.get('/:id/ratings', (req, res) => {
  res.status(501).json({ message: 'Not implemented yet' });
});

export default router;
