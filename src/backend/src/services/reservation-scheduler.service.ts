import cron from 'node-cron';
import prisma from '../config/database';
import notificationService from './notification.service';

/**
 * Reservation Scheduler Service
 * Handles automated reminders and reservation lifecycle management
 */
class ReservationSchedulerService {
  private isRunning = false;

  /**
   * Start the scheduler
   */
  start() {
    if (this.isRunning) {
      console.log('Reservation scheduler already running');
      return;
    }

    this.isRunning = true;
    console.log('🕐 Reservation scheduler started');

    // Run every 5 minutes to check for upcoming meetings
    cron.schedule('*/5 * * * *', async () => {
      await this.processReminders();
    });

    // Run every hour to check for expired reservations
    cron.schedule('0 * * * *', async () => {
      await this.processExpiredReservations();
    });

    // Run initial check on startup
    this.processReminders().catch(console.error);
  }

  /**
   * Process reservation reminders
   * Sends notifications 24h and 1h before meeting time
   */
  async processReminders() {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
    const in25Hours = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    try {
      // Find reservations needing 24h reminder (meeting time between 24-25 hours from now)
      const reservations24h = await prisma.reservation.findMany({
        where: {
          status: 'ACCEPTED',
          meetingTime: {
            gte: in24Hours,
            lte: in25Hours,
          },
          reminder24hSent: false,
        },
        include: {
          buyer: { select: { id: true, fullName: true, pushToken: true } },
          seller: { select: { id: true, fullName: true, pushToken: true } },
          listing: { select: { title: true } },
        },
      });

      for (const reservation of reservations24h) {
        await this.send24HourReminder(reservation);
      }

      // Find reservations needing 1h reminder (meeting time between 1-2 hours from now)
      const reservations1h = await prisma.reservation.findMany({
        where: {
          status: 'ACCEPTED',
          meetingTime: {
            gte: in1Hour,
            lte: in2Hours,
          },
          reminder1hSent: false,
        },
        include: {
          buyer: { select: { id: true, fullName: true, pushToken: true } },
          seller: { select: { id: true, fullName: true, pushToken: true } },
          listing: { select: { title: true } },
        },
      });

      for (const reservation of reservations1h) {
        await this.send1HourReminder(reservation);
      }

      if (reservations24h.length > 0 || reservations1h.length > 0) {
        console.log(`📬 Sent ${reservations24h.length} 24h reminders and ${reservations1h.length} 1h reminders`);
      }
    } catch (error) {
      console.error('Error processing reminders:', error);
    }
  }

  /**
   * Send 24-hour reminder to both parties
   */
  private async send24HourReminder(reservation: any) {
    const { buyer, seller, listing, meetingTime, meetingLocation, id } = reservation;
    const meetingDate = new Date(meetingTime);
    const timeString = meetingDate.toLocaleString('en-IE', {
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Notify buyer
    await notificationService.sendToUser(buyer.id, {
      title: '📅 Meeting Tomorrow!',
      body: `Your meet-up for "${listing.title}" is ${timeString}${meetingLocation ? ` at ${meetingLocation}` : ''}`,
      data: {
        type: 'reservation_reminder_24h',
        reservationId: id,
      },
    });

    // Notify seller
    await notificationService.sendToUser(seller.id, {
      title: '📅 Meeting Tomorrow!',
      body: `Your meet-up with ${buyer.fullName} for "${listing.title}" is ${timeString}${meetingLocation ? ` at ${meetingLocation}` : ''}`,
      data: {
        type: 'reservation_reminder_24h',
        reservationId: id,
      },
    });

    // Mark as sent
    await prisma.reservation.update({
      where: { id },
      data: { reminder24hSent: true },
    });
  }

  /**
   * Send 1-hour reminder to both parties
   */
  private async send1HourReminder(reservation: any) {
    const { buyer, seller, listing, meetingTime, meetingLocation, id } = reservation;
    const meetingDate = new Date(meetingTime);
    const timeString = meetingDate.toLocaleTimeString('en-IE', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Notify buyer
    await notificationService.sendToUser(buyer.id, {
      title: '⏰ Meeting in 1 hour!',
      body: `Get ready! Your meet-up for "${listing.title}" is at ${timeString}${meetingLocation ? ` at ${meetingLocation}` : ''}`,
      data: {
        type: 'reservation_reminder_1h',
        reservationId: id,
      },
    });

    // Notify seller
    await notificationService.sendToUser(seller.id, {
      title: '⏰ Meeting in 1 hour!',
      body: `Get ready! Your meet-up with ${buyer.fullName} for "${listing.title}" is at ${timeString}${meetingLocation ? ` at ${meetingLocation}` : ''}`,
      data: {
        type: 'reservation_reminder_1h',
        reservationId: id,
      },
    });

    // Mark as sent
    await prisma.reservation.update({
      where: { id },
      data: { reminder1hSent: true },
    });
  }

  /**
   * Process expired reservations
   * Auto-cancel reservations 24 hours after meeting time if not completed
   */
  async processExpiredReservations() {
    const now = new Date();
    const past24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    try {
      // Find accepted reservations where meeting time was > 24 hours ago
      const expiredReservations = await prisma.reservation.findMany({
        where: {
          status: 'ACCEPTED',
          meetingTime: {
            lt: past24Hours,
          },
        },
        include: {
          buyer: { select: { id: true, fullName: true } },
          seller: { select: { id: true, fullName: true } },
          listing: { select: { id: true, title: true } },
        },
      });

      for (const reservation of expiredReservations) {
        await this.expireReservation(reservation);
      }

      if (expiredReservations.length > 0) {
        console.log(`🚫 Expired ${expiredReservations.length} reservations`);
      }
    } catch (error) {
      console.error('Error processing expired reservations:', error);
    }
  }

  /**
   * Expire a single reservation
   */
  private async expireReservation(reservation: any) {
    const { buyer, seller, listing, id } = reservation;

    // Update reservation status to CANCELLED
    await prisma.reservation.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    // Reactivate the listing if it was reserved
    await prisma.listing.update({
      where: { id: listing.id },
      data: { status: 'ACTIVE' },
    });

    // Notify both parties
    await notificationService.sendToUser(buyer.id, {
      title: '⚠️ Reservation Expired',
      body: `Your reservation for "${listing.title}" has expired. The listing is now available again.`,
      data: {
        type: 'reservation_expired',
        reservationId: id,
        listingId: listing.id,
      },
    });

    await notificationService.sendToUser(seller.id, {
      title: '⚠️ Reservation Expired',
      body: `The reservation from ${buyer.fullName} for "${listing.title}" has expired. Your listing is now active again.`,
      data: {
        type: 'reservation_expired',
        reservationId: id,
        listingId: listing.id,
      },
    });
  }

  /**
   * Get upcoming reservations with countdown
   */
  async getUpcomingReservations(userId: string) {
    const now = new Date();
    
    const reservations = await prisma.reservation.findMany({
      where: {
        OR: [{ buyerId: userId }, { sellerId: userId }],
        status: 'ACCEPTED',
        meetingTime: { gte: now },
      },
      include: {
        buyer: { select: { id: true, fullName: true, profileImageUrl: true } },
        seller: { select: { id: true, fullName: true, profileImageUrl: true } },
        listing: { select: { id: true, title: true, images: true } },
      },
      orderBy: { meetingTime: 'asc' },
    });

    return reservations.map(reservation => ({
      ...reservation,
      countdown: this.calculateCountdown(reservation.meetingTime!),
    }));
  }

  /**
   * Calculate countdown to meeting time
   */
  private calculateCountdown(meetingTime: Date): {
    days: number;
    hours: number;
    minutes: number;
    isUrgent: boolean;
  } {
    const now = new Date();
    const diff = meetingTime.getTime() - now.getTime();
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return {
      days,
      hours,
      minutes,
      isUrgent: diff < 2 * 60 * 60 * 1000, // Less than 2 hours
    };
  }

  /**
   * Manually trigger reminder check (for testing)
   */
  async triggerReminderCheck() {
    console.log('Manually triggering reminder check...');
    await this.processReminders();
    await this.processExpiredReservations();
  }
}

// Export singleton
export const reservationScheduler = new ReservationSchedulerService();
export default reservationScheduler;
