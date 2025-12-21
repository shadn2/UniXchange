import prisma from '../config/database';
import notificationService from './notification.service';

export interface CreateReportInput {
  reporterId: string;
  reason: string;
  description?: string;
  evidenceUrl?: string;
  reportedUserId?: string;
  listingId?: string;
  messageId?: string;
}

export interface UpdateReportInput {
  status?: 'PENDING' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';
  adminNotes?: string;
  riskScore?: number;
}

class ReportService {
  /**
   * Calculate risk score based on report content and history
   */
  private async calculateRiskScore(input: CreateReportInput): Promise<number> {
    let score = 0;

    // Base score by reason type
    const highRiskReasons = ['scam', 'fraud', 'harassment', 'prohibited', 'violence'];
    const mediumRiskReasons = ['spam', 'inappropriate', 'misleading'];
    
    const lowerReason = input.reason.toLowerCase();
    if (highRiskReasons.some(r => lowerReason.includes(r))) {
      score += 70;
    } else if (mediumRiskReasons.some(r => lowerReason.includes(r))) {
      score += 40;
    } else {
      score += 20;
    }

    // Check reporter's history (repeated reporter = lower weight)
    if (input.reporterId) {
      const reporterCount = await prisma.report.count({
        where: {
          reporterId: input.reporterId,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
          },
        },
      });

      if (reporterCount > 5) {
        score = Math.max(10, score - 20); // Reduce score for frequent reporters
      }
    }

    // Check reported user's history
    if (input.reportedUserId) {
      const userReportCount = await prisma.report.count({
        where: {
          reportedUserId: input.reportedUserId,
          status: { in: ['PENDING', 'REVIEWING'] },
        },
      });

      score += userReportCount * 15; // Increase score for users with multiple reports
    }

    return Math.min(100, Math.max(0, score)); // Clamp between 0-100
  }

  /**
   * Create a new report
   */
  async createReport(input: CreateReportInput) {
    const riskScore = await this.calculateRiskScore(input);

    const report = await prisma.report.create({
      data: {
        reporterId: input.reporterId,
        reason: input.reason,
        description: input.description,
        evidenceUrl: input.evidenceUrl,
        reportedUserId: input.reportedUserId,
        listingId: input.listingId,
        messageId: input.messageId,
        riskScore,
        status: riskScore >= 70 ? 'REVIEWING' : 'PENDING', // Auto-escalate high-risk
      },
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true },
        },
        reportedUser: {
          select: { id: true, fullName: true, email: true },
        },
        listing: {
          select: { id: true, title: true, images: true },
        },
      },
    });

    // Auto-hide high-risk content
    if (riskScore >= 70 && input.listingId) {
      await prisma.listing.update({
        where: { id: input.listingId },
        data: { status: 'CLOSED' },
      });
    }

    // Notify admins of high-risk reports
    if (riskScore >= 70) {
      // TODO: Send notification to admin team
      console.log(`🚨 High-risk report created: ${report.id} (score: ${riskScore})`);
    }

    return report;
  }

  /**
   * Get all reports with filtering
   */
  async getReports(filters?: {
    status?: string;
    minRiskScore?: number;
    reporterId?: string;
    reportedUserId?: string;
  }) {
    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.minRiskScore) {
      where.riskScore = { gte: filters.minRiskScore };
    }

    if (filters?.reporterId) {
      where.reporterId = filters.reporterId;
    }

    if (filters?.reportedUserId) {
      where.reportedUserId = filters.reportedUserId;
    }

    const reports = await prisma.report.findMany({
      where,
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true, profileImageUrl: true },
        },
        reportedUser: {
          select: { id: true, fullName: true, email: true, profileImageUrl: true },
        },
        listing: {
          select: { id: true, title: true, images: true, status: true },
        },
        moderationActions: {
          include: {
            moderator: {
              select: { id: true, fullName: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: [
        { riskScore: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    return reports;
  }

  /**
   * Get a single report by ID
   */
  async getReportById(reportId: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true, profileImageUrl: true },
        },
        reportedUser: {
          select: { 
            id: true, 
            fullName: true, 
            email: true, 
            profileImageUrl: true,
            reputationScore: true,
            createdAt: true,
          },
        },
        listing: {
          select: { 
            id: true, 
            title: true, 
            images: true, 
            status: true,
            description: true,
            price: true,
          },
        },
        moderationActions: {
          include: {
            moderator: {
              select: { id: true, fullName: true, email: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!report) {
      throw new Error('Report not found');
    }

    // Get additional context: reported user's other reports
    if (report.reportedUserId) {
      const userReports = await prisma.report.findMany({
        where: {
          reportedUserId: report.reportedUserId,
          id: { not: reportId },
        },
        select: {
          id: true,
          reason: true,
          status: true,
          riskScore: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      });

      (report as any).relatedReports = userReports;
    }

    return report;
  }

  /**
   * Update a report (admin only)
   */
  async updateReport(reportId: string, input: UpdateReportInput) {
    return prisma.report.update({
      where: { id: reportId },
      data: {
        status: input.status,
        adminNotes: input.adminNotes,
        riskScore: input.riskScore,
        updatedAt: new Date(),
      },
      include: {
        reporter: {
          select: { id: true, fullName: true },
        },
        reportedUser: {
          select: { id: true, fullName: true },
        },
      },
    });
  }

  /**
   * Get report statistics
   */
  async getReportStats() {
    const [total, pending, reviewing, resolved, dismissed, highRisk] = await Promise.all([
      prisma.report.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
      prisma.report.count({ where: { status: 'REVIEWING' } }),
      prisma.report.count({ where: { status: 'RESOLVED' } }),
      prisma.report.count({ where: { status: 'DISMISSED' } }),
      prisma.report.count({ where: { riskScore: { gte: 70 } } }),
    ]);

    return {
      total,
      pending,
      reviewing,
      resolved,
      dismissed,
      highRisk,
    };
  }
}

export default new ReportService();
