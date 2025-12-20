import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import {
  Text,
  TextInput,
  IconButton,
  ActivityIndicator,
  Card,
  Avatar,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import { useMessageStore, useAuthStore } from '../store';
import { Message } from '../api/message';

type ChatScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Chat'>;
  route: RouteProp<MainStackParamList, 'Chat'>;
};

export default function ChatScreen({ navigation, route }: ChatScreenProps) {
  const { chatId } = route.params;
  const { currentChat, isLoading, fetchChatById, sendMessage, clearCurrentChat } = useMessageStore();
  const { user } = useAuthStore();
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    loadChat();
    
    // Set up polling to check for new messages every 3 seconds
    pollingIntervalRef.current = setInterval(() => {
      loadChat(true); // Silent mode for polling
    }, 3000);
    
    return () => {
      clearCurrentChat();
      // Clean up polling interval when leaving the screen
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [chatId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (currentChat && currentChat.messages && currentChat.messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [currentChat?.messages?.length]);

  const loadChat = async (silent = false) => {
    try {
      await fetchChatById(chatId, silent);
    } catch (err) {
      console.error('Failed to load chat:', err);
    }
  };

  const handleSend = async () => {
    if (!messageText.trim() || sending) return;

    const textToSend = messageText.trim();
    setMessageText('');
    setSending(true);

    try {
      await sendMessage(chatId, textToSend);
    } catch (err) {
      console.error('Failed to send message:', err);
      // Restore message text on error
      setMessageText(textToSend);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMyMessage = item.senderId === user?.id;

    return (
      <View
        style={[
          styles.messageContainer,
          isMyMessage ? styles.myMessageContainer : styles.theirMessageContainer,
        ]}
      >
        {!isMyMessage && (
          <Avatar.Image
            size={32}
            source={{ uri: item.sender.profileImageUrl || 'https://via.placeholder.com/32' }}
            style={styles.avatar}
          />
        )}
        
        <View
          style={[
            styles.messageBubble,
            isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble,
          ]}
        >
          {!isMyMessage && (
            <Text variant="bodySmall" style={styles.senderName}>
              {item.sender.fullName}
            </Text>
          )}
          <Text 
            variant="bodyMedium" 
            style={[styles.messageText, isMyMessage && styles.myMessageText]}
          >
            {item.content}
          </Text>
          <Text 
            variant="bodySmall" 
            style={[styles.messageTime, isMyMessage && styles.myMessageTime]}
          >
            {new Date(item.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading || !currentChat) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading chat...</Text>
      </View>
    );
  }

  const otherUser = currentChat.buyer.id === user?.id ? currentChat.seller : currentChat.buyer;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Listing Header */}
      <Card
        style={styles.listingCard}
        onPress={() => navigation.navigate('ListingDetails', { listingId: currentChat.listing.id })}
      >
        <Card.Content style={styles.listingContent}>
          <Avatar.Image
            size={40}
            source={{ uri: currentChat.listing.images[0] || 'https://via.placeholder.com/40' }}
          />
          <View style={styles.listingInfo}>
            <Text variant="bodySmall" style={styles.listingLabel}>
              Listing
            </Text>
            <Text variant="titleSmall" numberOfLines={1}>
              {currentChat.listing.title}
            </Text>
            <Text variant="bodySmall" style={styles.listingPrice}>
              €{Number(currentChat.listing.price).toFixed(2)}
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={currentChat.messages || []}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          mode="outlined"
          placeholder="Type a message..."
          value={messageText}
          onChangeText={setMessageText}
          style={styles.input}
          multiline
          maxLength={2000}
          onSubmitEditing={handleSend}
          disabled={sending}
        />
        <IconButton
          icon="send"
          size={24}
          onPress={handleSend}
          disabled={!messageText.trim() || sending}
          loading={sending}
          style={styles.sendButton}
        />
      </View>
    </KeyboardAvoidingView>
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
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  listingCard: {
    margin: 8,
    elevation: 3,
    borderRadius: 12,
  },
  listingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  listingLabel: {
    opacity: 0.6,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  listingPrice: {
    fontWeight: '600',
    color: '#6200ee',
    marginTop: 2,
    fontSize: 16,
  },
  messagesList: {
    padding: 12,
    backgroundColor: '#f5f5f5',
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 6,
    maxWidth: '80%',
  },
  myMessageContainer: {
    alignSelf: 'flex-end',
  },
  theirMessageContainer: {
    alignSelf: 'flex-start',
  },
  avatar: {
    marginRight: 8,
  },
  messageBubble: {
    borderRadius: 18,
    padding: 12,
    maxWidth: '100%',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  myMessageBubble: {
    backgroundColor: '#6200ee',
  },
  theirMessageBubble: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  senderName: {
    fontWeight: '600',
    marginBottom: 4,
    opacity: 0.7,
    fontSize: 13,
  },
  messageText: {
    color: '#000',
    fontSize: 15,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#fff',
  },
  messageTime: {
    marginTop: 4,
    opacity: 0.6,
    fontSize: 11,
  },
  myMessageTime: {
    color: '#fff',
    opacity: 0.8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    elevation: 8,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: '#fff',
  },
  sendButton: {
    marginLeft: 4,
    elevation: 0,
  },
});
