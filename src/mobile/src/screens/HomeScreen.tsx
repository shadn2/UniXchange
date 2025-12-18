import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Button, Avatar } from 'react-native-paper';
import { useAuthStore } from '../store/authStore';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Home'>;
};

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Avatar.Text
          size={60}
          label={user?.fullName?.charAt(0).toUpperCase() || 'U'}
          style={styles.avatar}
        />
        <Text variant="headlineSmall" style={styles.greeting}>
          Welcome, {user?.fullName || 'User'}!
        </Text>
        <Text variant="bodyMedium" style={styles.email}>
          {user?.email}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Title title="🎉 You're logged in!" />
        <Card.Content>
          <Text variant="bodyMedium">
            Your account has been verified and you're now logged in to UniXchange.
          </Text>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Quick Actions" />
        <Card.Content>
          <Button
            mode="contained"
            icon="shopping"
            onPress={() => navigation.navigate('Listings')}
            style={styles.actionButton}
          >
            Browse Listings
          </Button>

          <Button
            mode="contained"
            icon="plus"
            onPress={() => navigation.navigate('CreateListing')}
            style={styles.actionButton}
          >
            Create Listing
          </Button>

          <Button
            mode="contained"
            icon="message"
            onPress={() => navigation.navigate('Conversations')}
            style={styles.actionButton}
          >
            Messages
          </Button>
          
          <Button
            mode="contained"
            icon="account"
            onPress={() => navigation.navigate('Profile')}
            style={styles.actionButton}
          >
            View Profile
          </Button>
          
          <Button
            mode="outlined"
            icon="logout"
            onPress={handleLogout}
            style={styles.actionButton}
            textColor="#d32f2f"
          >
            Logout
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Coming Soon" />
        <Card.Content>
          <Text variant="bodyMedium" style={styles.comingSoonText}>
            • User ratings & reviews
          </Text>
          <Text variant="bodyMedium" style={styles.comingSoonText}>
            • Push notifications
          </Text>
          <Text variant="bodyMedium" style={styles.comingSoonText}>
            • Rate and review
          </Text>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  avatar: {
    marginBottom: 12,
    backgroundColor: '#6200ee',
  },
  greeting: {
    marginBottom: 4,
  },
  email: {
    opacity: 0.6,
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  actionButton: {
    marginVertical: 8,
  },
  comingSoonText: {
    marginVertical: 4,
    opacity: 0.7,
  },
});
