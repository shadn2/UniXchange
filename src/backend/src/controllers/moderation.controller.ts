import { Request, Response } from 'express';
import moderationService from '../services/moderation.service';
import { z } from 'zod';

// Validation schema
const moderationActionSchema = z.object({
  reportId: z.string().min(1, 'Report ID is required'),
  action: z.enum([
    'HIDE_LISTING',
    'RESTORE_LISTING',
    'WARN_USER',
    'SUSPEND_USER',
    'UNSUSPEND_USER',
    'DELETE_MESSAGE',
    'DISMISS_REPORT',
    'ESCALATE',
  ]),
  reason: z.string().min(1, 'Reason is required'),
  notes: z.string().optional(),
  duration: z.number().positive().optional(), // For suspensions (in days)
});

class ModerationController {
  /**
   * Execute a moderation action
   * POST /api/moderation/action
   */
  async executeAction(req: Request, res: Response) {
    try {
      const validatedData = moderationActionSchema.parse(req.body);
      const moderatorId = req.user!.id;

      const action = await moderationService.executeModerationAction({
        ...validatedData,
        moderatorId,
      });

      res.status(201).json({
        success: true,
        message: 'Moderation action executed successfully',
        data: action,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      if (error.message === 'Report not found') {
        return res.status(404).json({
          success: false,
          message: 'Report not found',
        });
      }

      console.error('Execute moderation action error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to execute moderation action',
        error: error.message,
      });
    }
  }

  /**
   * Get moderation history for a user
   * GET /api/moderation/users/:userId/history
   */
  async getUserModerationHistory(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const history = await moderationService.getUserModerationHistory(userId);

      res.json({
        success: true,
        data: history,
        count: history.length,
      });
    } catch (error: any) {
      console.error('Get moderation history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch moderation history',
        error: error.message,
      });
    }
  }

  /**
   * Get moderation statistics
   * GET /api/moderation/stats
   */
  async getStats(req: Request, res: Response) {
    try {
      const { moderatorId } = req.query;
      const stats = await moderationService.getModerationStats(moderatorId as string | undefined);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      console.error('Get moderation stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch moderation statistics',
        error: error.message,
      });
    }
  }

  /**
   * Get my moderation actions (for current moderator)
   * GET /api/moderation/my-actions
   */
  async getMyActions(req: Request, res: Response) {
    try {
      const moderatorId = req.user!.id;
      const stats = await moderationService.getModerationStats(moderatorId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      console.error('Get my actions error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch your moderation actions',
        error: error.message,
      });
    }
  }
}

export default new ModerationController();
