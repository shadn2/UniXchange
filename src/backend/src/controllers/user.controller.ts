import { Request, Response } from 'express';
import * as userService from '../services/user.service';
import { updateProfileSchema } from '../validators/user.validator';

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /users/:id
 * Get public user profile
 */
export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Validate UUID format
    if (!UUID_REGEX.test(id)) {
      res.status(400).json({ message: 'Invalid user ID format' });
      return;
    }
    
    const user = await userService.getUserById(id);
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    // Get user stats
    const stats = await userService.getUserStats(id);
    
    res.json({ user, stats });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Failed to fetch user profile' });
  }
};

/**
 * GET /users/me
 * Get current user's profile
 */
export const getMyProfile = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - user is added by auth middleware
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }
    
    const user = await userService.getCurrentUserProfile(userId);
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    // Get user stats
    const stats = await userService.getUserStats(userId);
    
    res.json({ user, stats });
  } catch (error) {
    console.error('Get my profile error:', error);
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
};

/**
 * PUT /users/me
 * Update current user's profile
 */
export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - user is added by auth middleware
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }
    
    // Validate input
    const validatedData = updateProfileSchema.parse(req.body);
    
    // Update profile
    const updatedUser = await userService.updateUserProfile(userId, validatedData);
    
    res.json({
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      res.status(400).json({
        message: 'Validation error',
        errors: error,
      });
      return;
    }
    
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

/**
 * POST /users/me/push-token
 * Save user's push notification token
 */
export const savePushToken = async (req: Request, res: Response) => {
  try {
    // @ts-ignore - user is added by auth middleware
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ message: 'Authentication required' });
      return;
    }

    const { pushToken } = req.body;

    if (!pushToken) {
      res.status(400).json({ message: 'Push token is required' });
      return;
    }

    await userService.updatePushToken(userId, pushToken);

    res.json({ message: 'Push token saved successfully' });
  } catch (error) {
    console.error('Save push token error:', error);
    res.status(500).json({ message: 'Failed to save push token' });
  }
};
