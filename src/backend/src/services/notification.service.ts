import * as admin from 'firebase-admin';
import prisma from '../config/database';
import * as path from 'path';
import * as fs from 'fs';

// Check if Firebase is disabled (for CI/testing)
const isFirebaseDisabled = process.env.FIREBASE_DISABLED === 'true';

// Initialize Firebase Admin SDK
const serviceAccountPath = path.join(__dirname, '../../firebase-service-account.json');

if (!admin.apps.length && !isFirebaseDisabled) {
  // Check if service account file exists
  if (fs.existsSync(serviceAccountPath)) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccountPath),
      });
      console.log('✅ Firebase Admin SDK initialized');
    } catch (error) {
      console.error('Failed to initialize Firebase Admin:', error);
    }
  } else {
    console.log('ℹ️ Firebase service account not found - push notifications disabled');
    console.log('   To enable: add firebase-service-account.json to src/backend/');
  }
}

interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

class NotificationService {
  /**
   * Check if Firebase is available
   */
  private isFirebaseAvailable(): boolean {
    return admin.apps.length > 0;
  }

  /**
   * Send push notification to a specific user using FCM directly
   */
  async sendToUser(userId: string, notification: NotificationPayload): Promise<void> {
    // Skip if Firebase is not initialized
    if (!this.isFirebaseAvailable()) {
      return;
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, pushToken: true } as any,
      });

      if (!user || !(user as any).pushToken) {
        console.log(`No push token found for user ${userId}`);
        return;
      }

      const pushToken = (user as any).pushToken;

      const message: admin.messaging.Message = {
        token: pushToken,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data || {},
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'default',
          },
        },
      };

      const response = await admin.messaging().send(message);
      console.log('✅ FCM notification sent successfully:', response);
    } catch (error: any) {
      if (error.code === 'messaging/invalid-registration-token' || 
          error.code === 'messaging/registration-token-not-registered') {
        console.log(`Invalid/expired FCM token for user ${userId}, clearing token`);
        await prisma.user.update({
          where: { id: userId },
          data: { pushToken: null } as any,
        });
      } else {
        console.error('Error sending FCM notification:', error.message || error);
      }
    }
  }

  /**
   * Send push notification to multiple users
   */
  async sendToMultipleUsers(
    userIds: string[],
    notification: NotificationPayload
  ): Promise<void> {
    // Skip if Firebase is not initialized
    if (!this.isFirebaseAvailable()) {
      return;
    }

    try {
      const users = await prisma.user.findMany({
        where: {
          id: { in: userIds },
        },
        select: { id: true, pushToken: true } as any,
      });

      const tokens = users
        .filter((user: any) => user.pushToken)
        .map((user: any) => user.pushToken);

      if (tokens.length === 0) {
        console.log('No valid push tokens found for users');
        return;
      }

      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification: {
          title: notification.title,
          body: notification.body,
        },
        data: notification.data || {},
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'default',
          },
        },
      };

      const response = await admin.messaging().sendEachForMulticast(message);
      console.log(`✅ Sent ${response.successCount}/${tokens.length} FCM notifications`);
      
      if (response.failureCount > 0) {
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            console.error(`Failed to send to token ${idx}:`, resp.error?.message);
          }
        });
      }
    } catch (error) {
      console.error('Error sending FCM notifications to multiple users:', error);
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
