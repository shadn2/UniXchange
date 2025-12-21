import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface PushNotificationToken {
  token: string;
  type: 'expo' | 'fcm' | 'apns';
}

class PushNotificationService {
  private notificationListener: any;
  private responseListener: any;

  /**
   * Check if push notifications are supported on current platform
   */
  isPushNotificationSupported(): boolean {
    // Push notifications don't work in Expo Go (SDK 53+) or web browser
    if (Platform.OS === 'web') {
      console.log('Push notifications are not fully supported on web');
      return false;
    }

    if (!Device.isDevice) {
      console.log('Push notifications require a physical device');
      return false;
    }

    // Check if running in Expo Go (development)
    if (Constants.appOwnership === 'expo') {
      console.log('Push notifications are not supported in Expo Go. Use a development build.');
      return false;
    }

    return true;
  }

  async registerForPushNotifications(): Promise<PushNotificationToken | null> {
    // Check platform support first
    if (!this.isPushNotificationSupported()) {
      console.log('Skipping push notification registration - not supported on this platform');
      return null;
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Failed to get push token - permission not granted');
        return null;
      }

      // Android specific channel setup - do this BEFORE getting token
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      // Get the device push token (FCM token for Android, APNs for iOS)
      // This works directly with Firebase without needing Expo's push service
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      console.log('📱 Got device push token:', deviceToken.data);

      return {
        token: deviceToken.data,
        type: Platform.OS === 'android' ? 'fcm' : 'apns',
      };
    } catch (error: any) {
      // Check if it's Firebase configuration error
      if (error.message?.includes('FirebaseApp')) {
        console.log('ℹ️ Firebase not configured. To enable push notifications:');
        console.log('1. Create Firebase project: https://console.firebase.google.com');
        console.log('2. Add Android app and download google-services.json');
        console.log('3. Place google-services.json in android/app/ folder');
        console.log('4. Rebuild: npx expo run:android');
        console.log('\nApp will continue to work without push notifications.');
      } else {
        console.error('Error registering for push notifications:', error);
      }
      return null;
    }
  }

  setupNotificationListeners(
    onNotificationReceived?: (notification: Notifications.Notification) => void,
    onNotificationResponse?: (response: Notifications.NotificationResponse) => void
  ) {
    // Listener for notifications received while app is foregrounded
    this.notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received:', notification);
        if (onNotificationReceived) {
          onNotificationReceived(notification);
        }
      }
    );

    // Listener for user interaction with notifications
    this.responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('Notification response:', response);
        if (onNotificationResponse) {
          onNotificationResponse(response);
        }
      }
    );
  }

  removeNotificationListeners() {
    if (this.notificationListener) {
      this.notificationListener.remove();
    }
    if (this.responseListener) {
      this.responseListener.remove();
    }
  }

  async schedulePushNotification(title: string, body: string, data?: any) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
      },
      trigger: null, // Show immediately
    });
  }

  async cancelAllNotifications() {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  async setBadgeCount(count: number) {
    await Notifications.setBadgeCountAsync(count);
  }

  async getBadgeCount(): Promise<number> {
    return await Notifications.getBadgeCountAsync();
  }
}

export default new PushNotificationService();
