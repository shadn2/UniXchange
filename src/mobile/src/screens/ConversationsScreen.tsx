import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Image } from 'react-native';
import { Text, Badge, ActivityIndicator, Surface, IconButton, Avatar } from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { useMessageStore } from '../store';
import { Conversation } from '../api/message';

type ConversationsScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Conversations'>;
};

export default function ConversationsScreen({ navigation }: ConversationsScreenProps) {
  const { conversations, isLoading, fetchConversations } = useMessageStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      await fetchConversations();
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderConversationItem = ({ item }: { item: Conversation }) => {
    const otherUser = item.buyer.id === item.seller.id ? item.seller : item.buyer;
    const hasUnread = item.unreadCount > 0;

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => navigation.navigate('Chat', { chatId: item.id })}
      >
        <Surface style={[styles.conversationCard, hasUnread && styles.unreadCard]} elevation={1}>
          {otherUser.profileImageUrl ? (
            <Image
              source={{ uri: otherUser.profileImageUrl }}
              style={styles.avatar}
            />
          ) : (
            <Avatar.Icon
              size={50}
              icon="account"
              style={styles.avatarIcon}
            />
          )}
          
          <View style={styles.conversationInfo}>
            <View style={styles.topRow}>
              <Text style={[styles.userName, hasUnread && styles.unreadText]} numberOfLines={1}>
                {otherUser.fullName}
              </Text>
              {item.lastMessage && (
                <Text style={styles.timestamp}>
                  {formatTime(item.lastMessage.createdAt)}
                </Text>
              )}
            </View>
            
            <Text style={styles.listingTitle} numberOfLines={1}>
              {item.listing.title}
            </Text>
            
            {item.lastMessage && (
              <View style={styles.lastMessageRow}>
                <Text
                  numberOfLines={1}
                  style={[styles.lastMessage, hasUnread && styles.unreadText]}
                >
                  {item.lastMessage.content}
                </Text>
                {hasUnread && (
                  <Badge style={styles.badge} size={20}>{item.unreadCount}</Badge>
                )}
              </View>
            )}
          </View>
        </Surface>
      </TouchableOpacity>
    );
  };

  if (isLoading && conversations.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  if (!isLoading && conversations.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <IconButton icon="message-text-outline" size={64} iconColor="#DDD" />
        <Text style={styles.emptyText}>No messages yet</Text>
        <Text style={styles.emptySubtext}>
          Start a conversation by contacting a seller
        </Text>
        <TouchableOpacity
          style={styles.browseButton}
          onPress={() => navigation.navigate('Listings')}
          activeOpacity={0.8}
        >
          <Text style={styles.browseButtonText}>Browse Listings</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={conversations}
        renderItem={renderConversationItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={['#6200ee']}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#888',
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  browseButton: {
    backgroundColor: '#6200ee',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  browseButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  unreadCard: {
    backgroundColor: '#F3E5F5',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#f0f0f0',
  },
  avatarIcon: {
    backgroundColor: '#6200ee',
  },
  conversationInfo: {
    flex: 1,
    marginLeft: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1A1A1A',
    flex: 1,
    marginRight: 8,
  },
  unreadText: {
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 12,
    color: '#888',
  },
  listingTitle: {
    fontSize: 13,
    color: '#6200ee',
    marginBottom: 4,
  },
  lastMessageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  badge: {
    backgroundColor: '#6200ee',
  },
});
