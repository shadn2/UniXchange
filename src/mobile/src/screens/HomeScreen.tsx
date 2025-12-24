import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions } from 'react-native';
import { Text, Surface, Avatar, IconButton } from 'react-native-paper';
import { useAuthStore } from '../store/authStore';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { getMyProfile, UserStats } from '../api/user';
import { useFocusEffect } from '@react-navigation/native';
import socketService from '../services/socketService';

const { width } = Dimensions.get('window');

type HomeScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Home'>;
};

interface QuickActionProps {
  icon: string;
  label: string;
  description: string;
  color: string;
  onPress: () => void;
}

const QuickActionCard = ({ icon, label, description, color, onPress }: QuickActionProps) => (
  <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
    <Surface style={styles.actionCard} elevation={1}>
      <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
        <IconButton icon={icon} size={28} iconColor={color} />
      </View>
      <View style={styles.actionInfo}>
        <Text style={styles.actionLabel}>{label}</Text>
        <Text style={styles.actionDescription}>{description}</Text>
      </View>
      <IconButton icon="chevron-right" size={24} iconColor="#CCC" />
    </Surface>
  </TouchableOpacity>
);

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { user, logout } = useAuthStore();
  const [stats, setStats] = useState<UserStats | null>(null);

  const loadStats = async () => {
    try {
      const data = await getMyProfile();
      setStats(data.stats);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  // Reload stats when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  // Listen for new messages via socket to update unread count
  useEffect(() => {
    const unsubMessage = socketService.onMessage(() => {
      // Reload stats when a new message arrives
      loadStats();
    });

    return () => {
      unsubMessage();
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.split(' ');
    return parts.length > 1 
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase();
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <Surface style={styles.header} elevation={0}>
        <View style={styles.profileRow}>
          <View style={styles.avatarContainer}>
            {user?.profileImageUrl ? (
              <Image source={{ uri: user.profileImageUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
              </View>
            )}
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.fullName || 'User'}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} activeOpacity={0.7}>
            <View style={styles.profileButton}>
              <IconButton icon="account-cog" size={22} iconColor="#6200ee" />
            </View>
          </TouchableOpacity>
        </View>
      </Surface>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <TouchableOpacity onPress={() => navigation.navigate('Listings')} activeOpacity={0.7}>
          <Surface style={styles.statCard} elevation={1}>
            <Text style={styles.statNumber}>{stats?.listingsCount ?? 0}</Text>
            <Text style={styles.statLabel}>My Listings</Text>
          </Surface>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Conversations')} activeOpacity={0.7}>
          <Surface style={styles.statCard} elevation={1}>
            <Text style={styles.statNumber}>{stats?.unreadMessagesCount ?? 0}</Text>
            <Text style={styles.statLabel}>Messages</Text>
          </Surface>
        </TouchableOpacity>
        <Surface style={styles.statCard} elevation={1}>
          <Text style={styles.statNumber}>{stats?.soldCount ?? 0}</Text>
          <Text style={styles.statLabel}>Sold</Text>
        </Surface>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <QuickActionCard
          icon="shopping-search"
          label="Browse Listings"
          description="Find items from students"
          color="#2196F3"
          onPress={() => navigation.navigate('Listings')}
        />
        
        <QuickActionCard
          icon="plus-circle"
          label="Sell an Item"
          description="List something for sale"
          color="#4CAF50"
          onPress={() => navigation.navigate('CreateListing')}
        />
        
        <QuickActionCard
          icon="message-text"
          label="Messages"
          description="View your conversations"
          color="#9C27B0"
          onPress={() => navigation.navigate('Conversations')}
        />
        
        <QuickActionCard
          icon="account-circle"
          label="My Profile"
          description="View ratings & reviews"
          color="#FF9800"
          onPress={() => navigation.navigate('Profile')}
        />
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
        <IconButton icon="logout" size={20} iconColor="#EF5350" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    marginRight: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  userInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 13,
    color: '#888',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    marginTop: 2,
  },
  userEmail: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  profileButton: {
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
  },
  
  // Stats
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  
  // Section
  section: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 14,
  },
  
  // Action Cards
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  iconContainer: {
    borderRadius: 12,
    marginRight: 12,
  },
  actionInfo: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  actionDescription: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },
  
  // Logout
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFEBEE',
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#EF5350',
    marginLeft: -4,
  },
  bottomPadding: {
    height: 32,
  },
});
