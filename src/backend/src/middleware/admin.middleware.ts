import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to check if the user has admin role
 */
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required',
      });
    }

    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authorization check failed',
    });
  }
};

/**
 * Middleware to check if the user has admin or moderator role
 */
export const requireModerator = (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!['ADMIN', 'MODERATOR'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Moderator or admin access required',
      });
    }

    next();
  } catch (error) {
    console.error('Moderator middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authorization check failed',
    });
  }
};

/**
 * Middleware to check if the user is a student (not admin/moderator)
 */
export const requireStudent = (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (req.user.role !== 'STUDENT') {
      return res.status(403).json({
        success: false,
        message: 'This endpoint is for students only',
      });
    }

    next();
  } catch (error) {
    console.error('Student middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authorization check failed',
    });
  }
};
