import { Request, Response } from 'express';
import reportService from '../services/report.service';
import { z } from 'zod';

// Validation schemas
const createReportSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
  description: z.string().optional(),
  evidenceUrl: z.string().url().optional(),
  reportedUserId: z.string().optional(),
  listingId: z.string().optional(),
  messageId: z.string().optional(),
}).refine(
  (data) => data.reportedUserId || data.listingId || data.messageId,
  { message: 'At least one target (user, listing, or message) must be specified' }
);

const updateReportSchema = z.object({
  status: z.enum(['PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED']).optional(),
  adminNotes: z.string().optional(),
  riskScore: z.number().min(0).max(100).optional(),
});

class ReportController {
  /**
   * Create a new report
   * POST /api/reports
   */
  async createReport(req: Request, res: Response) {
    try {
      const validatedData = createReportSchema.parse(req.body);
      const userId = req.user!.id;

      const report = await reportService.createReport({
        reporterId: userId,
        ...validatedData,
      });

      res.status(201).json({
        success: true,
        message: 'Report submitted successfully',
        data: report,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Create report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create report',
        error: error.message,
      });
    }
  }

  /**
   * Get all reports (admin/moderator only)
   * GET /api/reports
   */
  async getReports(req: Request, res: Response) {
    try {
      const { status, minRiskScore, reporterId, reportedUserId } = req.query;

      const filters = {
        status: status as string | undefined,
        minRiskScore: minRiskScore ? parseInt(minRiskScore as string) : undefined,
        reporterId: reporterId as string | undefined,
        reportedUserId: reportedUserId as string | undefined,
      };

      const reports = await reportService.getReports(filters);

      res.json({
        success: true,
        data: reports,
        count: reports.length,
      });
    } catch (error: any) {
      console.error('Get reports error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch reports',
        error: error.message,
      });
    }
  }

  /**
   * Get a single report by ID
   * GET /api/reports/:id
   */
  async getReportById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const report = await reportService.getReportById(id);

      res.json({
        success: true,
        data: report,
      });
    } catch (error: any) {
      if (error.message === 'Report not found') {
        return res.status(404).json({
          success: false,
          message: 'Report not found',
        });
      }

      console.error('Get report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch report',
        error: error.message,
      });
    }
  }

  /**
   * Update a report (admin/moderator only)
   * PATCH /api/reports/:id
   */
  async updateReport(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = updateReportSchema.parse(req.body);

      const report = await reportService.updateReport(id, validatedData);

      res.json({
        success: true,
        message: 'Report updated successfully',
        data: report,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Update report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update report',
        error: error.message,
      });
    }
  }

  /**
   * Get my reports (reports I created)
   * GET /api/reports/my-reports
   */
  async getMyReports(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const reports = await reportService.getReports({ reporterId: userId });

      res.json({
        success: true,
        data: reports,
        count: reports.length,
      });
    } catch (error: any) {
      console.error('Get my reports error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch your reports',
        error: error.message,
      });
    }
  }

  /**
   * Get report statistics
   * GET /api/reports/stats
   */
  async getStats(req: Request, res: Response) {
    try {
      const stats = await reportService.getReportStats();

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      console.error('Get report stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch report statistics',
        error: error.message,
      });
    }
  }
}

export default new ReportController();
