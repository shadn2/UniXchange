import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
  Modal,
  Dimensions,
  Image,
} from 'react-native';
import {
  Text,
  TextInput,
  IconButton,
  ActivityIndicator,
  Avatar,
  Button,
  Surface,
  Chip,
  Divider,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import { useMessageStore, useAuthStore } from '../store';
import { Message } from '../api/message';
import {
  Reservation,
  getReservationByChatId,
  createReservation,
  acceptReservation,
  declineReservation,
  markComplete,
  cancelReservation,
} from '../api/reservation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type ChatScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Chat'>;
  route: RouteProp<MainStackParamList, 'Chat'>;
};

const STATUS_COLORS = {
  PENDING: { bg: '#FFF3E0', text: '#E65100', label: 'Pending' },
  ACCEPTED: { bg: '#E8F5E9', text: '#2E7D32', label: 'Accepted' },
  COMPLETED: { bg: '#E3F2FD', text: '#1565C0', label: 'Completed' },
  CANCELLED: { bg: '#FFEBEE', text: '#C62828', label: 'Cancelled' },
};

export default function ChatScreen({ navigation, route }: ChatScreenProps) {
  const { chatId } = route.params;
  const { currentChat, isLoading, fetchChatById, sendMessage, clearCurrentChat } = useMessageStore();
  const { user } = useAuthStore();
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Reservation state
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadChat = useCallback(async (silent = false) => {
    try {
      await fetchChatById(chatId, silent);
    } catch (err) {
      console.error('Failed to load chat:', err);
    }
  }, [chatId, fetchChatById]);

  const loadReservation = useCallback(async () => {
    try {
      setReservationLoading(true);
      const res = await getReservationByChatId(chatId);
      setReservation(res);
    } catch (err) {
      console.error('Failed to load reservation:', err);
    } finally {
      setReservationLoading(false);
    }
  }, [chatId]);

  useEffect(() => {
    loadChat();
    loadReservation();

    pollingIntervalRef.current = setInterval(() => {
      loadChat(true);
      loadReservation();
    }, 5000);

    return () => {
      clearCurrentChat();
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [chatId, loadChat, loadReservation, clearCurrentChat]);

  useEffect(() => {
    if (currentChat && currentChat.messages && currentChat.messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [currentChat?.messages?.length]);

  const handleSend = async () => {
    if (!messageText.trim() || sending) return;

    const textToSend = messageText.trim();
    setMessageText('');
    setSending(true);

    try {
      await sendMessage(chatId, textToSend);
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessageText(textToSend);
    } finally {
      setSending(false);
    }
  };

  const handleMakeOffer = async () => {
    const price = parseFloat(offerPrice);
    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid offer price');
      return;
    }

    try {
      setActionLoading(true);
      const res = await createReservation({ chatId, offeredPrice: price });
      setReservation(res);
      setShowOfferModal(false);
      setOfferPrice('');
      Alert.alert('Offer Sent! 🎉', 'The seller will be notified of your offer.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to send offer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAcceptReservation = () => {
    if (!reservation) return;
    Alert.alert(
      'Accept Offer',
      `Accept €${parseFloat(reservation.offeredPrice).toFixed(2)} for ${currentChat?.listing.title}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            try {
              setActionLoading(true);
              const res = await acceptReservation(reservation.id);
              setReservation(res);
              Alert.alert('Offer Accepted! 🤝', 'You can now arrange a meeting with the buyer.');
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to accept');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDeclineReservation = () => {
    if (!reservation) return;
    Alert.alert(
      'Decline Offer',
      'Are you sure you want to decline this offer?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(true);
              await declineReservation(reservation.id);
              setReservation(null);
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to decline');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleMarkComplete = () => {
    if (!reservation) return;
    Alert.alert(
      'Mark as Complete',
      'Confirm that the transaction has been completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              setActionLoading(true);
              const res = await markComplete(reservation.id);
              setReservation(res);
              Alert.alert('Transaction Complete! ⭐', 'You can now leave a review for the other party.');
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to complete');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCancelReservation = () => {
    if (!reservation) return;
    Alert.alert(
      'Cancel Reservation',
      'Are you sure you want to cancel this reservation?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(true);
              await cancelReservation(reservation.id);
              setReservation(null);
            } catch (err) {
              Alert.alert('Error', err instanceof Error ? err.message : 'Failed to cancel');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleRateUser = () => {
    if (!reservation || !currentChat) return;
    const otherUserId = user?.id === reservation.buyerId ? reservation.sellerId : reservation.buyerId;
    navigation.navigate('CreateRating', {
      reservationId: reservation.id,
      targetUserId: otherUserId,
    });
  };

  const isBuyer = user?.id === currentChat?.buyer.id;
  const hasRated = reservation?.ratings?.some((r) => r.raterId === user?.id);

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
            size={28}
            source={{ uri: item.sender.profileImageUrl || 'https://via.placeholder.com/28' }}
            style={styles.avatar}
          />
        )}

        <View
          style={[
            styles.messageBubble,
            isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble,
          ]}
        >
          <Text
            style={[styles.messageText, isMyMessage && styles.myMessageText]}
          >
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isMyMessage && styles.myMessageTime]}>
            {new Date(item.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  const renderReservationCard = () => {
    if (!reservation) return null;

    const statusStyle = STATUS_COLORS[reservation.status];

    return (
      <Surface style={styles.reservationCard} elevation={2}>
        <View style={styles.reservationHeader}>
          <Text style={styles.reservationTitle}>Reservation</Text>
          <Chip
            style={[styles.statusChip, { backgroundColor: statusStyle.bg }]}
            textStyle={[styles.statusText, { color: statusStyle.text }]}
          >
            {statusStyle.label}
          </Chip>
        </View>

        <View style={styles.reservationDetails}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Offered Price:</Text>
            <Text style={styles.priceValue}>€{parseFloat(reservation.offeredPrice).toFixed(2)}</Text>
          </View>
          {currentChat && (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Original Price:</Text>
              <Text style={styles.originalPrice}>€{Number(currentChat.listing.price).toFixed(2)}</Text>
            </View>
          )}
        </View>

        <Divider style={styles.divider} />

        {/* Action Buttons based on status and role */}
        <View style={styles.reservationActions}>
          {reservation.status === 'PENDING' && !isBuyer && (
            <>
              <Button
                mode="contained"
                onPress={handleAcceptReservation}
                loading={actionLoading}
                disabled={actionLoading}
                style={[styles.actionBtn, styles.acceptBtn]}
                labelStyle={styles.actionBtnLabel}
                icon="check"
              >
                Accept
              </Button>
              <Button
                mode="outlined"
                onPress={handleDeclineReservation}
                disabled={actionLoading}
                style={[styles.actionBtn, styles.declineBtn]}
                textColor="#C62828"
                icon="close"
              >
                Decline
              </Button>
            </>
          )}

          {reservation.status === 'PENDING' && isBuyer && (
            <Button
              mode="outlined"
              onPress={handleCancelReservation}
              disabled={actionLoading}
              style={styles.actionBtn}
              textColor="#666"
              icon="close"
            >
              Cancel Offer
            </Button>
          )}

          {reservation.status === 'ACCEPTED' && (
            <>
              <Button
                mode="contained"
                onPress={handleMarkComplete}
                loading={actionLoading}
                disabled={actionLoading}
                style={[styles.actionBtn, styles.completeBtn]}
                labelStyle={styles.actionBtnLabel}
                icon="check-circle"
              >
                Mark Complete
              </Button>
              <Button
                mode="outlined"
                onPress={handleCancelReservation}
                disabled={actionLoading}
                style={styles.actionBtn}
                textColor="#666"
                icon="close"
              >
                Cancel
              </Button>
            </>
          )}

          {reservation.status === 'COMPLETED' && !hasRated && (
            <Button
              mode="contained"
              onPress={handleRateUser}
              style={[styles.actionBtn, styles.rateBtn]}
              labelStyle={styles.actionBtnLabel}
              icon="star"
            >
              Leave Review
            </Button>
          )}

          {reservation.status === 'COMPLETED' && hasRated && (
            <View style={styles.ratedContainer}>
              <Text style={styles.ratedText}>✓ You have left a review</Text>
            </View>
          )}
        </View>
      </Surface>
    );
  };

  if (isLoading || !currentChat) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading conversation...</Text>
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
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => navigation.navigate('ListingDetails', { listingId: currentChat.listing.id })}
      >
        <Surface style={styles.listingHeader} elevation={2}>
          <Image
            source={{ uri: currentChat.listing.images[0] || 'https://via.placeholder.com/60' }}
            style={styles.listingImage}
          />
          <View style={styles.listingInfo}>
            <Text style={styles.listingTitle} numberOfLines={1}>
              {currentChat.listing.title}
            </Text>
            <Text style={styles.listingPrice}>€{Number(currentChat.listing.price).toFixed(2)}</Text>
            <Text style={styles.sellerLabel}>
              {isBuyer ? `Seller: ${otherUser.fullName}` : `Buyer: ${otherUser.fullName}`}
            </Text>
          </View>
          <IconButton icon="chevron-right" size={24} iconColor="#999" />
        </Surface>
      </TouchableOpacity>

      {/* Reservation Card */}
      {reservation && renderReservationCard()}

      {/* Make Offer Button (for buyer when no reservation exists) */}
      {isBuyer && !reservation && currentChat.listing.status === 'ACTIVE' && (
        <TouchableOpacity
          style={styles.makeOfferBar}
          onPress={() => setShowOfferModal(true)}
          activeOpacity={0.8}
        >
          <IconButton icon="hand-coin" size={22} iconColor="#fff" style={styles.offerIcon} />
          <Text style={styles.makeOfferText}>Make an Offer</Text>
          <IconButton icon="chevron-right" size={22} iconColor="#fff" />
        </TouchableOpacity>
      )}

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={currentChat.messages || []}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        showsVerticalScrollIndicator={false}
      />

      {/* Input */}
      <Surface style={styles.inputContainer} elevation={4}>
        <TextInput
          mode="flat"
          placeholder="Type a message..."
          value={messageText}
          onChangeText={setMessageText}
          style={styles.input}
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          multiline
          maxLength={2000}
          disabled={sending}
        />
        <IconButton
          icon="send"
          size={24}
          iconColor={messageText.trim() && !sending ? '#6200ee' : '#ccc'}
          onPress={handleSend}
          disabled={!messageText.trim() || sending}
          style={styles.sendButton}
        />
      </Surface>

      {/* Offer Modal */}
      <Modal
        visible={showOfferModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOfferModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Surface style={styles.modalContent} elevation={5}>
            <Text style={styles.modalTitle}>Make an Offer</Text>
            <Text style={styles.modalSubtitle}>
              Current price: €{Number(currentChat.listing.price).toFixed(2)}
            </Text>

            <TextInput
              mode="outlined"
              label="Your Offer (€)"
              value={offerPrice}
              onChangeText={setOfferPrice}
              keyboardType="decimal-pad"
              style={styles.offerInput}
              left={<TextInput.Affix text="€" />}
            />

            <View style={styles.modalActions}>
              <Button
                mode="outlined"
                onPress={() => {
                  setShowOfferModal(false);
                  setOfferPrice('');
                }}
                style={styles.modalBtn}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleMakeOffer}
                loading={actionLoading}
                disabled={actionLoading || !offerPrice}
                style={styles.modalBtn}
              >
                Send Offer
              </Button>
            </View>
          </Surface>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#666',
  },

  // Listing Header
  listingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginTop: 100,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  listingImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
  },
  listingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  listingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  listingPrice: {
    fontSize: 17,
    fontWeight: '700',
    color: '#6200ee',
  },
  sellerLabel: {
    fontSize: 13,
    color: '#888',
    marginTop: 2,
  },

  // Make Offer Bar
  makeOfferBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6200ee',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  offerIcon: {
    margin: 0,
  },
  makeOfferText: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  // Reservation Card
  reservationCard: {
    margin: 12,
    marginBottom: 8,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#fff',
  },
  reservationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  reservationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  statusChip: {
    height: 28,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  reservationDetails: {
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2E7D32',
  },
  originalPrice: {
    fontSize: 14,
    color: '#888',
    textDecorationLine: 'line-through',
  },
  divider: {
    marginVertical: 12,
  },
  reservationActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    minWidth: 120,
    borderRadius: 10,
  },
  actionBtnLabel: {
    fontWeight: '600',
  },
  acceptBtn: {
    backgroundColor: '#2E7D32',
  },
  declineBtn: {
    borderColor: '#C62828',
  },
  completeBtn: {
    backgroundColor: '#1565C0',
  },
  rateBtn: {
    backgroundColor: '#FF9800',
    flex: 1,
  },
  ratedContainer: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  ratedText: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },

  // Messages
  messagesList: {
    padding: 12,
    paddingBottom: 8,
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 4,
    maxWidth: '82%',
  },
  myMessageContainer: {
    alignSelf: 'flex-end',
  },
  theirMessageContainer: {
    alignSelf: 'flex-start',
  },
  avatar: {
    marginRight: 8,
    marginTop: 4,
  },
  messageBubble: {
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 14,
    maxWidth: '100%',
  },
  myMessageBubble: {
    backgroundColor: '#6200ee',
    borderBottomRightRadius: 6,
  },
  theirMessageBubble: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  messageText: {
    color: '#1A1A1A',
    fontSize: 15,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#fff',
  },
  messageTime: {
    marginTop: 4,
    fontSize: 11,
    color: '#888',
  },
  myMessageTime: {
    color: 'rgba(255,255,255,0.75)',
  },

  // Input
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  input: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: '#F5F5F5',
    borderRadius: 24,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  sendButton: {
    marginLeft: 4,
    marginBottom: 4,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    padding: 24,
    borderRadius: 20,
    backgroundColor: '#fff',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  offerInput: {
    marginBottom: 20,
    backgroundColor: '#fff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtn: {
    flex: 1,
    borderRadius: 10,
  },
});
