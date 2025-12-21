import prisma from '../config/database';
import notificationService from './notification.service';

export interface ModerationActionInput {
  reportId: string;
  moderatorId: string;
  action: 'HIDE_LISTING' | 'RESTORE_LISTING' | 'WARN_USER' | 'SUSPEND_USER' | 
          'UNSUSPEND_USER' | 'DELETE_MESSAGE' | 'DISMISS_REPORT' | 'ESCALATE';
  reason: string;
  notes?: string;
  duration?: number; // For suspensions (in days)
}

class ModerationService {
  /**
   * Execute a moderation action
   */
  async executeModerationAction(input: ModerationActionInput) {
    // Get the report with full context
    const report = await prisma.report.findUnique({
      where: { id: input.reportId },
      include: {
        reportedUser: true,
        listing: true,
      },
    });

    if (!report) {
      throw new Error('Report not found');
    }

    // Create moderation action record for audit trail
    const moderationAction = await prisma.moderationAction.create({
      data: {
        reportId: input.reportId,
        moderatorId: input.moderatorId,
        action: input.action,
        reason: input.reason,
        notes: input.notes,
        targetUserId: report.reportedUserId,
        listingId: report.listingId,
      },
      include: {
        moderator: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    // Execute the specific action
    switch (input.action) {
      case 'HIDE_LISTING':
        await this.hideListing(report.listingId!, input.moderatorId, input.reason);
        break;

      case 'RESTORE_LISTING':
        await this.restoreListing(report.listingId!, input.moderatorId);
        break;

      case 'WARN_USER':
        await this.warnUser(report.reportedUserId!, input.reason, input.notes);
        break;

      case 'SUSPEND_USER':
        await this.suspendUser(
          report.reportedUserId!, 
          input.duration || 7, 
          input.reason, 
          input.moderatorId
        );
        break;

      case 'UNSUSPEND_USER':
        await this.unsuspendUser(report.reportedUserId!, input.moderatorId);
        break;

      case 'DELETE_MESSAGE':
        // TODO: Implement when message deletion is needed
        console.log(`Message deletion requested: ${report.messageId}`);
        break;

      case 'DISMISS_REPORT':
        await this.dismissReport(input.reportId);
        break;

      case 'ESCALATE':
        await this.escalateReport(input.reportId, input.notes);
        break;
    }

    // Update report status based on action
    const newStatus = this.getReportStatusAfterAction(input.action);
    if (newStatus) {
      await prisma.report.update({
        where: { id: input.reportId },
        data: { 
          status: newStatus,
          updatedAt: new Date(),
        },
      });
    }

    return moderationAction;
  }

  /**
   * Hide a listing
   */
  private async hideListing(listingId: string, moderatorId: string, reason: string) {
    const listing = await prisma.listing.update({
      where: { id: listingId },
      data: { status: 'CLOSED' },
      include: {
        seller: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    // Notify the listing owner
    await notificationService.sendToUser(listing.sellerId, {
      title: 'Listing Hidden by Moderator',
      body: `Your listing "${listing.title}" has been hidden. Reason: ${reason}`,
      data: { listingId, reason, type: 'LISTING_UPDATE' },
    });

    return listing;
  }

  /**
   * Restore a hidden listing
   */
  private async restoreListing(listingId: string, moderatorId: string) {
    const listing = await prisma.listing.update({
      where: { id: listingId },
      data: { status: 'ACTIVE' },
      include: {
        seller: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });

    // Notify the listing owner
    await notificationService.sendToUser(listing.sellerId, {
      title: 'Listing Restored',
      body: `Your listing "${listing.title}" has been restored and is now visible.`,
      data: { listingId, type: 'LISTING_UPDATE' },
    });

    return listing;
  }

  /**
   * Send a warning to a user
   */
  private async warnUser(userId: string, reason: string, notes?: string) {
    // Send warning notification
    await notificationService.sendToUser(userId, {
      title: '⚠️ Community Guidelines Warning',
      body: `You have received a warning for: ${reason}. ${notes || 'Please review our community guidelines.'}`,
      data: { type: 'warning', reason, notes: notes || '' },
    });

    console.log(`⚠️ Warning sent to user ${userId}: ${reason}`);
  }

  /**
   * Suspend a user account
   */
  private async suspendUser(
    userId: string, 
    durationDays: number, 
    reason: string,
    moderatorId: string
  ) {
    const suspendUntil = new Date();
    suspendUntil.setDate(suspendUntil.getDate() + durationDays);

    // TODO: Add suspension fields to User model
    // For now, we'll just send a notification
    // In production, you'd update user.suspendedUntil field

    await notificationService.sendToUser(userId, {
      title: '🚫 Account Suspended',
      body: `Your account has been suspended for ${durationDays} days. Reason: ${reason}`,
      data: { 
        type: 'suspension', 
        reason, 
        durationDays: durationDays.toString(), 
        suspendUntil: suspendUntil.toISOString() 
      },
    });

    console.log(`🚫 User ${userId} suspended for ${durationDays} days: ${reason}`);
  }

  /**
   * Unsuspend a user account
   */
  private async unsuspendUser(userId: string, moderatorId: string) {
    // TODO: Clear suspension fields from User model

    await notificationService.sendToUser(userId, {
      title: '✅ Account Reinstated',
      body: 'Your account suspension has been lifted. Welcome back!',
      data: { type: 'unsuspension' },
    });

    console.log(`✅ User ${userId} unsuspended`);
  }

  /**
   * Dismiss a report
   */
  private async dismissReport(reportId: string) {
    await prisma.report.update({
      where: { id: reportId },
      data: { 
        status: 'DISMISSED',
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Escalate a report to senior moderators
   */
  private async escalateReport(reportId: string, notes?: string) {
    await prisma.report.update({
      where: { id: reportId },
      data: { 
        riskScore: 95, // Mark as critical
        adminNotes: notes,
        updatedAt: new Date(),
      },
    });

    // TODO: Notify senior moderators
    console.log(`🚨 Report ${reportId} escalated: ${notes}`);
  }

  /**
   * Determine new report status after moderation action
   */
  private getReportStatusAfterAction(
    action: ModerationActionInput['action']
  ): 'RESOLVED' | 'DISMISSED' | null {
    switch (action) {
      case 'HIDE_LISTING':
      case 'WARN_USER':
      case 'SUSPEND_USER':
        return 'RESOLVED';
      
      case 'DISMISS_REPORT':
        return 'DISMISSED';
      
      default:
        return null; // No status change
    }
  }

  /**
   * Get moderation action history for a user
   */
  async getUserModerationHistory(userId: string) {
    return prisma.moderationAction.findMany({
      where: { targetUserId: userId },
      include: {
        moderator: {
          select: { id: true, fullName: true },
        },
        report: {
          select: { id: true, reason: true, riskScore: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get moderation statistics
   */
  async getModerationStats(moderatorId?: string) {
    const where = moderatorId ? { moderatorId } : {};

    const [
      totalActions,
      hiddenListings,
      warnings,
      suspensions,
      dismissedReports,
    ] = await Promise.all([
      prisma.moderationAction.count({ where }),
      prisma.moderationAction.count({ where: { ...where, action: 'HIDE_LISTING' } }),
      prisma.moderationAction.count({ where: { ...where, action: 'WARN_USER' } }),
      prisma.moderationAction.count({ where: { ...where, action: 'SUSPEND_USER' } }),
      prisma.moderationAction.count({ where: { ...where, action: 'DISMISS_REPORT' } }),
    ]);

    return {
      totalActions,
      hiddenListings,
      warnings,
      suspensions,
      dismissedReports,
    };
  }
}

export default new ModerationService();
