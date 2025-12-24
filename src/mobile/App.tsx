import React, { useEffect, useState, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { PaperProvider, ActivityIndicator } from 'react-native-paper';
import * as Notifications from 'expo-notifications';
import RootNavigator from './src/navigation';
import { useAuthStore } from './src/store/authStore';
import pushNotificationService from './src/services/pushNotifications';
import socketService from './src/services/socketService';
import client from './src/api/client';

export default function App() {
  const { checkAuth, user } = useAuthStore();
  const [isReady, setIsReady] = useState(false);
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    initializeApp();

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (user) {
      registerForPushNotifications();
      // Connect socket when user is logged in for real-time updates
      socketService.connect().then(() => {
        console.log('Socket connected for user:', user.id);
      }).catch(err => {
        console.error('Failed to connect socket:', err);
      });
    } else {
      // Disconnect socket when user logs out
      socketService.disconnect();
    }
    
    return () => {
      // Clean up socket on unmount
      if (!user) {
        socketService.disconnect();
      }
    };
  }, [user]);

  const initializeApp = async () => {
    try {
      await checkAuth();
      setupNotificationListeners();
    } catch (error) {
      console.error('Failed to check auth:', error);
    } finally {
      setIsReady(true);
    }
  };

  const registerForPushNotifications = async () => {
    // Skip if platform doesn't support push notifications
    if (!pushNotificationService.isPushNotificationSupported()) {
      console.log('Push notifications not available - app will work without them');
      return;
    }

    try {
      const tokenData = await pushNotificationService.registerForPushNotifications();
      
      if (tokenData) {
        // Save token to backend
        await client.post('/users/me/push-token', {
          pushToken: tokenData.token,
        });
        console.log('✅ Push notifications enabled');
      } else {
        console.log('⚠️ Push notifications unavailable - continuing without them');
      }
    } catch (error) {
      console.log('⚠️ Could not register push notifications:', error);
      // Continue without push notifications - don't block the app
    }
  };

  const setupNotificationListeners = () => {
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received in foreground:', notification);
      }
    );

    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('Notification tapped:', response);
        // Handle navigation based on notification data
        const data = response.notification.request.content.data;
        if (data.type === 'new_message' && data.chatId) {
          // Navigate to chat screen - you can implement this
          console.log('Navigate to chat:', data.chatId);
        }
      }
    );
  };

  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <PaperProvider>
      <StatusBar style="auto" />
      <RootNavigator />
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
