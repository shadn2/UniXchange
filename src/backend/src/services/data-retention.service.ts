import cron from 'node-cron';
import prisma from '../config/database';

/**
 * Data Retention Service
 * Handles automated cleanup of old data according to retention policies
 */
class DataRetentionService {
  private isRunning = false;

  // Retention policies (in days)
  private readonly retentionPolicies = {
    otpCodes: 1,              // OTP codes: 1 day (they already expire after 10 min)
    expiredSessions: 30,      // Expired sessions: 30 days
    deletedMessages: 90,      // Soft-deleted messages: 90 days
    oldReports: 365,          // Resolved reports: 1 year
    auditLogs: 365,           // Moderation audit logs: 1 year
    inactiveUsers: 730,       // Inactive unverified users: 2 years
  };

  /**
   * Start the data retention scheduler
   */
  start() {
    if (this.isRunning) {
      console.log('Data retention scheduler already running');
      return;
    }

    this.isRunning = true;
    console.log('🗑️ Data retention scheduler started');

    // Run daily at 3 AM
    cron.schedule('0 3 * * *', async () => {
      await this.runRetentionPolicies();
    });

    // Run initial check on startup (in production)
    if (process.env.NODE_ENV === 'production') {
      this.runRetentionPolicies().catch(console.error);
    }
  }

  /**
   * Run all retention policies
   */
  async runRetentionPolicies() {
    console.log('Running data retention policies...');

    try {
      const results = {
        expiredSessions: await this.cleanupExpiredSessions(),
        oldReports: await this.cleanupOldReports(),
        oldAuditLogs: await this.cleanupOldAuditLogs(),
        inactiveUsers: await this.cleanupInactiveUsers(),
      };

      console.log('Data retention cleanup complete:', results);
      return results;
    } catch (error) {
      console.error('Error running retention policies:', error);
      throw error;
    }
  }

  /**
   * Cleanup expired refresh tokens/sessions
   */
  private async cleanupExpiredSessions(): Promise<number> {
    const cutoffDate = this.getCutoffDate(this.retentionPolicies.expiredSessions);

    // Delete old refresh tokens (if stored in DB)
    // Note: If using Redis for tokens, this would be handled by Redis TTL
    
    // For now, we'll clean up any expired data in the session-related tables
    // This is a placeholder - implement based on actual session storage
    
    return 0;
  }

  /**
   * Cleanup old resolved reports
   */
  private async cleanupOldReports(): Promise<number> {
    const cutoffDate = this.getCutoffDate(this.retentionPolicies.oldReports);

    // Archive and delete old resolved reports
    const oldReports = await prisma.report.deleteMany({
      where: {
        status: { in: ['RESOLVED', 'DISMISSED'] },
        updatedAt: { lt: cutoffDate },
      },
    });

    return oldReports.count;
  }

  /**
   * Cleanup old moderation audit logs
   */
  private async cleanupOldAuditLogs(): Promise<number> {
    const cutoffDate = this.getCutoffDate(this.retentionPolicies.auditLogs);

    // Delete old moderation actions (audit trail)
    // Note: You might want to archive these instead of deleting
    const oldActions = await prisma.moderationAction.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
      },
    });

    return oldActions.count;
  }

  /**
   * Cleanup inactive unverified users
   */
  private async cleanupInactiveUsers(): Promise<number> {
    const cutoffDate = this.getCutoffDate(this.retentionPolicies.inactiveUsers);

    // Find users who:
    // 1. Are not verified (never completed verification)
    // 2. Haven't logged in for 2 years
    // 3. Have no listings, chats, or transactions
    
    const inactiveUsers = await prisma.user.findMany({
      where: {
        verified: false,
        createdAt: { lt: cutoffDate },
        listings: { none: {} },
        buyerChats: { none: {} },
        sellerChats: { none: {} },
        givenRatings: { none: {} },
        receivedRatings: { none: {} },
      },
      select: { id: true },
    });

    if (inactiveUsers.length === 0) {
      return 0;
    }

    // Delete these users
    const deleted = await prisma.user.deleteMany({
      where: {
        id: { in: inactiveUsers.map(u => u.id) },
      },
    });

    return deleted.count;
  }

  /**
   * Manually trigger cleanup (for admin use)
   */
  async manualCleanup(): Promise<any> {
    return this.runRetentionPolicies();
  }

  /**
   * Get data retention summary
   */
  async getRetentionSummary() {
    const now = new Date();

    // Count data that would be affected by retention policies
    const [
      oldReports,
      oldAuditLogs,
      inactiveUsers,
    ] = await Promise.all([
      prisma.report.count({
        where: {
          status: { in: ['RESOLVED', 'DISMISSED'] },
          updatedAt: { lt: this.getCutoffDate(this.retentionPolicies.oldReports) },
        },
      }),
      prisma.moderationAction.count({
        where: {
          createdAt: { lt: this.getCutoffDate(this.retentionPolicies.auditLogs) },
        },
      }),
      prisma.user.count({
        where: {
          verified: false,
          createdAt: { lt: this.getCutoffDate(this.retentionPolicies.inactiveUsers) },
          listings: { none: {} },
          buyerChats: { none: {} },
          sellerChats: { none: {} },
        },
      }),
    ]);

    return {
      policies: this.retentionPolicies,
      pendingCleanup: {
        oldReports,
        oldAuditLogs,
        inactiveUsers,
      },
      lastRun: null, // Would track this in a metadata table
      nextRun: 'Daily at 3:00 AM',
    };
  }

  /**
   * Helper: Get cutoff date based on retention days
   */
  private getCutoffDate(retentionDays: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - retentionDays);
    return date;
  }
}

// Export singleton
export const dataRetentionService = new DataRetentionService();
export default dataRetentionService;
