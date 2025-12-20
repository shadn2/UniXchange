import { Expo, ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { PrismaClient } from '../generated/prisma';

const prisma = new PrismaClient();
const expo = new Expo();

interface NotificationPayload {
  title: string;
  body: string;
  data?: any;
}

class NotificationService {
  /**
   * Send push notification to a specific user
   */
  async sendToUser(userId: string, notification: NotificationPayload): Promise<void> {
    try {
      // Get user's push token from database
      // You'll need to add pushToken field to User model first
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, pushToken: true } as any,
      });

      if (!user || !(user as any).pushToken) {
        console.log(`No push token found for user ${userId}`);
        return;
      }

      const pushToken = (user as any).pushToken;

      if (!Expo.isExpoPushToken(pushToken)) {
        console.error(`Invalid Expo push token: ${pushToken}`);
        return;
      }

      const message: ExpoPushMessage = {
        to: pushToken,
        sound: 'default',
        title: notification.title,
        body: notification.body,
        data: notification.data || {},
      };

      const tickets = await expo.sendPushNotificationsAsync([message]);
      console.log('Push notification sent:', tickets);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }

  /**
   * Send push notification to multiple users
   */
  async sendToMultipleUsers(
    userIds: string[],
    notification: NotificationPayload
  ): Promise<void> {
    try {
      const users = await prisma.user.findMany({
        where: {
          id: { in: userIds },
        },
        select: { id: true, pushToken: true } as any,
      });

      const messages: ExpoPushMessage[] = users
        .filter((user: any) => user.pushToken && Expo.isExpoPushToken(user.pushToken))
        .map((user: any) => ({
          to: user.pushToken,
          sound: 'default',
          title: notification.title,
          body: notification.body,
          data: notification.data || {},
        }));

      if (messages.length === 0) {
        console.log('No valid push tokens found for users');
        return;
      }

      const chunks = expo.chunkPushNotifications(messages);
      const tickets: ExpoPushTicket[] = [];

      for (const chunk of chunks) {
        try {
          const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
          tickets.push(...ticketChunk);
        } catch (error) {
          console.error('Error sending push notification chunk:', error);
        }
      }

      console.log(`Sent ${tickets.length} push notifications`);
    } catch (error) {
      console.error('Error sending push notifications to multiple users:', error);
    }
  }

  /**
   * Notify user about a new message
   */
  async notifyNewMessage(
    receiverId: string,
    senderName: string,
    messagePreview: string,
    chatId: string
  ): Promise<void> {
    await this.sendToUser(receiverId, {
      title: `New message from ${senderName}`,
      body: messagePreview,
      data: {
        type: 'new_message',
        chatId,
      },
    });
  }

  /**
   * Notify seller about interest in their listing
   */
  async notifyListingInterest(
    sellerId: string,
    buyerName: string,
    listingTitle: string,
    chatId: string
  ): Promise<void> {
    await this.sendToUser(sellerId, {
      title: 'Someone is interested in your listing!',
      body: `${buyerName} sent you a message about "${listingTitle}"`,
      data: {
        type: 'listing_interest',
        chatId,
      },
    });
  }

  /**
   * Notify user about a new rating
   */
  async notifyNewRating(
    userId: string,
    raterName: string,
    rating: number
  ): Promise<void> {
    await this.sendToUser(userId, {
      title: 'You received a new rating!',
      body: `${raterName} rated you ${rating}/5 stars`,
      data: {
        type: 'new_rating',
      },
    });
  }

  /**
   * Notify buyer that seller accepted their reservation
   */
  async notifyReservationAccepted(
    buyerId: string,
    listingTitle: string,
    reservationId: string
  ): Promise<void> {
    await this.sendToUser(buyerId, {
      title: 'Reservation Accepted!',
      body: `Your reservation for "${listingTitle}" has been accepted`,
      data: {
        type: 'reservation_accepted',
        reservationId,
      },
    });
  }

  /**
   * Notify seller about a new reservation request
   */
  async notifyNewReservation(
    sellerId: string,
    buyerName: string,
    listingTitle: string,
    reservationId: string
  ): Promise<void> {
    await this.sendToUser(sellerId, {
      title: 'New Reservation Request',
      body: `${buyerName} wants to reserve "${listingTitle}"`,
      data: {
        type: 'new_reservation',
        reservationId,
      },
    });
  }
}

export default new NotificationService();
