import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Text, Card, Avatar, Badge, ActivityIndicator, FAB } from 'react-native-paper';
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

  const renderConversationItem = ({ item }: { item: Conversation }) => {
    const otherUser = item.buyer.id === item.seller.id ? item.seller : item.buyer;
    const lastMessageTime = item.lastMessage
      ? new Date(item.lastMessage.createdAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    return (
      <Card
        style={styles.conversationCard}
        onPress={() => navigation.navigate('Chat', { chatId: item.id })}
      >
        <Card.Content style={styles.conversationContent}>
          <Avatar.Image
            size={50}
            source={{ uri: otherUser.profileImageUrl || 'https://via.placeholder.com/50' }}
          />
          
          <View style={styles.conversationInfo}>
            <View style={styles.conversationHeader}>
              <Text variant="titleMedium" style={styles.conversationTitle}>
                {otherUser.fullName}
              </Text>
              {item.unreadCount > 0 && (
                <Badge style={styles.badge}>{item.unreadCount}</Badge>
              )}
            </View>
            
            <Text variant="bodySmall" style={styles.listingTitle} numberOfLines={1}>
              Re: {item.listing.title}
            </Text>
            
            {item.lastMessage && (
              <View style={styles.lastMessageRow}>
                <Text
                  variant="bodyMedium"
                  numberOfLines={1}
                  style={[
                    styles.lastMessage,
                    item.unreadCount > 0 && styles.unreadMessage,
                  ]}
                >
                  {item.lastMessage.content}
                </Text>
                <Text variant="bodySmall" style={styles.timestamp}>
                  {lastMessageTime}
                </Text>
              </View>
            )}
          </View>
        </Card.Content>
      </Card>
    );
  };

  if (isLoading && conversations.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading conversations...</Text>
      </View>
    );
  }

  if (!isLoading && conversations.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text variant="titleMedium" style={styles.emptyText}>
          No conversations yet
        </Text>
        <Text variant="bodyMedium" style={styles.emptySubtext}>
          Start a conversation by contacting a seller on a listing
        </Text>
        <FAB
          icon="shopping"
          label="Browse Listings"
          onPress={() => navigation.navigate('Listings')}
          style={styles.fab}
        />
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  emptyText: {
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 18,
  },
  emptySubtext: {
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: 24,
    fontSize: 15,
  },
  listContent: {
    padding: 8,
  },
  conversationCard: {
    marginVertical: 6,
    marginHorizontal: 8,
    elevation: 3,
    borderRadius: 12,
  },
  conversationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  conversationInfo: {
    flex: 1,
    marginLeft: 12,
  },
  conversationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  conversationTitle: {
    fontWeight: '600',
    fontSize: 16,
  },
  badge: {
    backgroundColor: '#6200ee',
    fontSize: 12,
  },
  listingTitle: {
    opacity: 0.7,
    marginBottom: 4,
    fontStyle: 'italic',
    fontSize: 13,
  },
  lastMessageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    flex: 1,
    opacity: 0.6,
    fontSize: 14,
  },
  unreadMessage: {
    fontWeight: '600',
    opacity: 1,
    color: '#000',
  },
  timestamp: {
    opacity: 0.5,
    marginLeft: 8,
    fontSize: 12,
  },
  fab: {
    marginTop: 16,
  },
});
