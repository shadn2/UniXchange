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
  ScrollView,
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
  Menu,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import { useMessageStore, useAuthStore } from '../store';
import { Message } from '../api/message';
import socketService, {
  Message as SocketMessage,
  TypingEvent,
  ReadReceiptEvent,
  DeliveryReceiptEvent,
  ReservationUpdatedEvent,
} from '../services/socketService';
import {
  Reservation,
  getReservationByChatId,
  createReservation,
  acceptReservation,
  declineReservation,
  markComplete,
  cancelReservation,
  updateMeetingDetails,
} from '../api/reservation';
import { reportUser } from '../api/report';
import { getMeetingLocations, MeetingLocation } from '../api/meetingLocation';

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
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Real-time state
  const [messages, setMessages] = useState<Message[]>([]);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const [messageStatuses, setMessageStatuses] = useState<Map<string, { delivered: boolean; read: boolean }>>(new Map());

  // Reservation state
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Confirmation modal state (for accept/decline/cancel)
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'accept' | 'decline' | 'cancel' | 'complete' | null>(null);

  // Meeting spot state
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetingLocation, setMeetingLocation] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingLocations, setMeetingLocations] = useState<MeetingLocation[]>([]);
  const [isCustomLocation, setIsCustomLocation] = useState(false);

  // Report user state
  const [showReportMenu, setShowReportMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');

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

  const loadMeetingLocations = useCallback(async () => {
    try {
      const locations = await getMeetingLocations();
      console.log('Loaded meeting locations:', locations);
      setMeetingLocations(locations);
    } catch (err) {
      console.error('Failed to load meeting locations:', err);
    }
  }, []);

  // Sync messages from currentChat to local state
  useEffect(() => {
    if (currentChat?.messages) {
      setMessages(prev => {
        // Merge messages from server with local messages
        const messageMap = new Map<string, Message>();
        
        // Add existing local messages first
        prev.forEach(msg => {
          messageMap.set(msg.id, msg);
        });
        
        // Add or update with server messages
        currentChat.messages.forEach(msg => {
          messageMap.set(msg.id, msg);
        });
        
        // Convert back to array and sort by createdAt
        const merged = Array.from(messageMap.values()).sort((a, b) => 
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        
        return merged;
      });
    }
  }, [currentChat?.messages]);

  // Socket.IO integration
  useEffect(() => {
    let mounted = true;
    
    const initSocket = async () => {
      // Connect to socket if not already connected
      await socketService.connect();
      
      if (!mounted) return;
      
      // Join the chat room once connected
      if (socketService.isConnected()) {
        socketService.joinChat(chatId);
        console.log('Joined chat room:', chatId);
      } else {
        console.log('Socket not connected, will use polling');
      }
    };
    
    initSocket();

    // Listen for new messages
    const unsubMessage = socketService.onMessage((message: SocketMessage) => {
      if (message.chatId === chatId) {
        console.log('Received message via socket:', message.id);
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => m.id === message.id)) {
            return prev;
          }
          return [...prev, message as unknown as Message];
        });
        
        // Mark as read if the message is from the other user
        if (message.senderId !== user?.id) {
          socketService.markAsRead(chatId, [message.id]);
        }
      }
    });

    // Listen for socket connection to join chat room
    const unsubConnect = socketService.onConnect(() => {
      console.log('Socket connected, joining chat room');
      socketService.joinChat(chatId);
    });

    // Listen for typing start
    const unsubTypingStart = socketService.onTypingStart((event: TypingEvent) => {
      if (event.chatId === chatId && event.userId !== user?.id) {
        setIsOtherUserTyping(true);
      }
    });

    // Listen for typing stop
    const unsubTypingStop = socketService.onTypingStop((event: TypingEvent) => {
      if (event.chatId === chatId && event.userId !== user?.id) {
        setIsOtherUserTyping(false);
      }
    });

    // Listen for read receipts
    const unsubReadReceipt = socketService.onReadReceipt((event: ReadReceiptEvent) => {
      if (event.chatId === chatId) {
        setMessageStatuses(prev => {
          const newMap = new Map(prev);
          event.messageIds.forEach(id => {
            const existing = newMap.get(id) || { delivered: true, read: false };
            newMap.set(id, { ...existing, read: true });
          });
          return newMap;
        });
      }
    });

    // Listen for delivery receipts
    const unsubDeliveryReceipt = socketService.onDeliveryReceipt((event: DeliveryReceiptEvent) => {
      if (event.chatId === chatId) {
        setMessageStatuses(prev => {
          const newMap = new Map(prev);
          event.messageIds.forEach(id => {
            const existing = newMap.get(id) || { delivered: false, read: false };
            newMap.set(id, { ...existing, delivered: true });
          });
          return newMap;
        });
      }
    });

    // Listen for reservation updates (status changes, meeting details)
    const unsubReservation = socketService.onReservationUpdate((event: ReservationUpdatedEvent) => {
      if (event.chatId === chatId) {
        console.log('Reservation updated via socket:', event.status);
        setReservation(event as unknown as Reservation);
      }
    });

    // Listen for reservation cancellations
    const unsubReservationCancelled = socketService.onReservationCancelled((event: { chatId: string; reservationId: string }) => {
      if (event.chatId === chatId) {
        console.log('Reservation cancelled via socket');
        setReservation(null);
      }
    });

    // Mark existing unread messages as read when entering the chat
    setTimeout(() => {
      socketService.markAsRead(chatId);
    }, 500);

    return () => {
      // Leave chat room and clean up
      mounted = false;
      socketService.leaveChat(chatId);
      unsubMessage();
      unsubConnect();
      unsubTypingStart();
      unsubTypingStop();
      unsubReadReceipt();
      unsubDeliveryReceipt();
      unsubReservation();
      unsubReservationCancelled();
    };
  }, [chatId, user?.id]);

  useEffect(() => {
    loadChat();
    loadReservation();
    loadMeetingLocations();

    // Reduced polling interval since we have real-time updates now
    pollingIntervalRef.current = setInterval(() => {
      loadChat(true);
      loadReservation();
    }, 30000); // Poll every 30 seconds as backup

    return () => {
      clearCurrentChat();
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [chatId, loadChat, loadReservation, loadMeetingLocations, clearCurrentChat]);

  useEffect(() => {
    if (messages && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages?.length]);

  const handleSend = async () => {
    if (!messageText.trim() || sending) return;

    const textToSend = messageText.trim();
    setMessageText('');
    setSending(true);

    // Stop typing indicator
    socketService.stopTyping(chatId);

    try {
      // Always use REST API to send - this ensures the message is saved in the database
      // Socket.IO is used for real-time updates (receiving), not sending
      await sendMessage(chatId, textToSend);
      setSending(false);
      
      // The message will appear via:
      // 1. Immediate update from sendMessage in the store (adds to currentChat.messages)
      // 2. Socket.IO message:new event for real-time sync
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessageText(textToSend);
      setSending(false);
    }
  };

  // Handle typing indicator
  const handleTextChange = (text: string) => {
    setMessageText(text);
    
    if (text.length > 0) {
      socketService.startTyping(chatId);
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Stop typing after 2 seconds of no input
      typingTimeoutRef.current = setTimeout(() => {
        socketService.stopTyping(chatId);
      }, 2000);
    } else {
      socketService.stopTyping(chatId);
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
    } catch (err: any) {
      console.error('Make offer error:', err);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to send offer';
      Alert.alert('Error', errorMessage);
    } finally {
      setActionLoading(false);
    }
  };

  // Show confirmation modal instead of Alert.alert (better web compatibility)
  const handleAcceptReservation = () => {
    console.log('handleAcceptReservation called');
    if (!reservation) return;
    setConfirmAction('accept');
    setShowConfirmModal(true);
  };

  const handleDeclineReservation = () => {
    console.log('handleDeclineReservation called');
    if (!reservation) return;
    setConfirmAction('decline');
    setShowConfirmModal(true);
  };

  const handleCancelReservation = () => {
    console.log('handleCancelReservation called');
    if (!reservation) return;
    setConfirmAction('cancel');
    setShowConfirmModal(true);
  };

  const handleMarkCompleteAction = () => {
    console.log('handleMarkCompleteAction called');
    if (!reservation) return;
    setConfirmAction('complete');
    setShowConfirmModal(true);
  };

  // Execute the confirmed action
  const executeConfirmedAction = async () => {
    if (!reservation || !confirmAction) return;
    
    setShowConfirmModal(false);
    setActionLoading(true);
    
    try {
      switch (confirmAction) {
        case 'accept':
          console.log('Executing accept for reservation:', reservation.id);
          const acceptedRes = await acceptReservation(reservation.id);
          setReservation(acceptedRes);
          Alert.alert('Offer Accepted! 🤝', 'You can now arrange a meeting with the buyer.');
          break;
          
        case 'decline':
          console.log('Executing decline for reservation:', reservation.id);
          await declineReservation(reservation.id);
          setReservation(null);
          Alert.alert('Offer Declined', 'The buyer has been notified.');
          break;
          
        case 'cancel':
          console.log('Executing cancel for reservation:', reservation.id);
          await cancelReservation(reservation.id);
          setReservation(null);
          Alert.alert('Offer Cancelled', 'The other party has been notified.');
          break;
          
        case 'complete':
          console.log('Executing complete for reservation:', reservation.id);
          const completedRes = await markComplete(reservation.id);
          setReservation(completedRes);
          Alert.alert('Transaction Complete! ⭐', 'You can now leave a review for the other party.');
          break;
      }
    } catch (err: any) {
      console.error(`${confirmAction} reservation error:`, err);
      const errorMessage = err?.response?.data?.message || err?.message || `Failed to ${confirmAction} offer`;
      Alert.alert('Error', errorMessage);
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  // Get confirmation modal content based on action
  const getConfirmModalContent = () => {
    if (!reservation) return { title: '', message: '', confirmText: '', isDestructive: false };
    
    switch (confirmAction) {
      case 'accept':
        return {
          title: 'Accept Offer',
          message: `Accept €${parseFloat(reservation.offeredPrice).toFixed(2)} for ${currentChat?.listing.title}?`,
          confirmText: 'Accept',
          isDestructive: false,
        };
      case 'decline':
        return {
          title: 'Decline Offer',
          message: 'Are you sure you want to decline this offer?',
          confirmText: 'Decline',
          isDestructive: true,
        };
      case 'cancel':
        return {
          title: 'Cancel Offer',
          message: 'Are you sure you want to cancel this offer?',
          confirmText: 'Yes, Cancel',
          isDestructive: true,
        };
      case 'complete':
        return {
          title: 'Mark as Complete',
          message: 'Confirm that the transaction has been completed?',
          confirmText: 'Complete',
          isDestructive: false,
        };
      default:
        return { title: '', message: '', confirmText: '', isDestructive: false };
    }
  };

  const handleRateUser = () => {
    if (!reservation || !currentChat) return;
    const otherUserId = user?.id === reservation.buyerId ? reservation.sellerId : reservation.buyerId;
    navigation.navigate('CreateRating', {
      reservationId: reservation.id,
      targetUserId: otherUserId,
      chatId,
    });
  };

  // Handle updating meeting details
  const handleUpdateMeetingDetails = async () => {
    if (!reservation) return;
    
    if (!meetingLocation.trim() && !meetingTime.trim()) {
      Alert.alert('Missing Info', 'Please enter a location or time');
      return;
    }

    try {
      setActionLoading(true);
      const updatedReservation = await updateMeetingDetails(reservation.id, {
        meetingLocation: meetingLocation.trim() || undefined,
        meetingTime: meetingTime.trim() || undefined,
      });
      setReservation(updatedReservation);
      setShowMeetingModal(false);
      setMeetingLocation('');
      setMeetingTime('');
      setIsCustomLocation(false);
      Alert.alert('Meeting Details Updated! 📍', 'The other party has been notified.');
    } catch (err: any) {
      console.error('Update meeting details error:', err);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to update meeting details';
      Alert.alert('Error', errorMessage);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle reporting a user
  const handleReportUser = async () => {
    if (!currentChat) return;
    
    if (!reportReason.trim()) {
      Alert.alert('Missing Info', 'Please select a reason for reporting');
      return;
    }

    try {
      setActionLoading(true);
      const otherUser = user?.id === currentChat.buyer.id ? currentChat.seller : currentChat.buyer;
      await reportUser(otherUser.id, reportReason, reportDescription.trim() || undefined);
      setShowReportModal(false);
      setReportReason('');
      setReportDescription('');
      Alert.alert('Report Submitted', 'Thank you for helping keep our community safe. We will review your report.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setActionLoading(false);
    }
  };

  const isBuyer = user?.id === currentChat?.buyer.id;
  const hasRated = reservation?.ratings?.some((r) => r.raterId === user?.id);

  const renderMessage = ({ item }: { item: Message }) => {
    const isMyMessage = item.senderId === user?.id;
    const status = messageStatuses.get(item.id);
    const isRead = status?.read || item.read;
    const isDelivered = status?.delivered || (item as any).delivered;

    return (
      <View
        style={[
          styles.messageContainer,
          isMyMessage ? styles.myMessageContainer : styles.theirMessageContainer,
        ]}
      >
        {!isMyMessage && (
          item.sender?.profileImageUrl ? (
            <Avatar.Image
              size={28}
              source={{ uri: item.sender.profileImageUrl }}
              style={styles.avatar}
            />
          ) : (
            <Avatar.Icon
              size={28}
              icon="account"
              style={styles.avatar}
            />
          )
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
          <View style={styles.messageFooter}>
            <Text style={[styles.messageTime, isMyMessage && styles.myMessageTime]}>
              {new Date(item.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            {isMyMessage && (
              <Text style={[styles.messageStatus, isRead ? styles.readStatus : styles.deliveredStatus]}>
                {isRead ? ' ✓✓' : isDelivered ? ' ✓' : ''}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderReservationCard = () => {
    if (!reservation) return null;

    const statusStyle = STATUS_COLORS[reservation.status];
    // Use "Offer" for PENDING status, "Reservation" for accepted/completed
    const cardTitle = reservation.status === 'PENDING' ? 'Offer' : 'Reservation';

    return (
      <Surface style={styles.reservationCard} elevation={2}>
        <View style={styles.reservationHeader}>
          <Text style={styles.reservationTitle}>{cardTitle}</Text>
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

        {/* Meeting Details for Accepted reservations */}
        {reservation.status === 'ACCEPTED' && (
          <>
            <Divider style={styles.divider} />
            <View style={styles.meetingDetails}>
              <View style={styles.meetingHeader}>
                <Text style={styles.meetingTitle}>📍 Meeting Details</Text>
                <IconButton
                  icon="pencil"
                  size={18}
                  iconColor="#6200ee"
                  onPress={() => {
                    setMeetingLocation(reservation.meetingLocation || '');
                    setMeetingTime(reservation.meetingTime ? new Date(reservation.meetingTime).toLocaleString() : '');
                    setShowMeetingModal(true);
                  }}
                />
              </View>
              {reservation.meetingLocation ? (
                <View style={styles.meetingRow}>
                  <IconButton icon="map-marker" size={16} iconColor="#666" />
                  <Text style={styles.meetingText}>{reservation.meetingLocation}</Text>
                </View>
              ) : (
                <Text style={styles.meetingPlaceholder}>No location set yet</Text>
              )}
              {reservation.meetingTime ? (
                <View style={styles.meetingRow}>
                  <IconButton icon="clock" size={16} iconColor="#666" />
                  <Text style={styles.meetingText}>{new Date(reservation.meetingTime).toLocaleString()}</Text>
                </View>
              ) : (
                <Text style={styles.meetingPlaceholder}>No time set yet</Text>
              )}
              {!reservation.meetingLocation && !reservation.meetingTime && (
                <Button
                  mode="outlined"
                  onPress={() => setShowMeetingModal(true)}
                  style={styles.setMeetingBtn}
                  icon="map-marker-plus"
                  compact
                >
                  Set Meeting Details
                </Button>
              )}
            </View>
          </>
        )}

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
                onPress={handleMarkCompleteAction}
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
          {currentChat.listing.images[0] ? (
            <Image
              source={{ uri: currentChat.listing.images[0] }}
              style={styles.listingImage}
            />
          ) : (
            <View style={[styles.listingImage, styles.listingImagePlaceholder]}>
              <Avatar.Icon size={40} icon="image" style={styles.listingPlaceholderIcon} />
            </View>
          )}
          <View style={styles.listingInfo}>
            <Text style={styles.listingTitle} numberOfLines={1}>
              {currentChat.listing.title}
            </Text>
            <Text style={styles.listingPrice}>€{Number(currentChat.listing.price).toFixed(2)}</Text>
            <Text style={styles.sellerLabel}>
              {isBuyer ? `Seller: ${otherUser.fullName}` : `Buyer: ${otherUser.fullName}`}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Menu
              visible={showReportMenu}
              onDismiss={() => setShowReportMenu(false)}
              anchor={
                <IconButton
                  icon="dots-vertical"
                  size={24}
                  iconColor="#666"
                  onPress={() => setShowReportMenu(true)}
                />
              }
            >
              <Menu.Item
                onPress={() => {
                  setShowReportMenu(false);
                  setShowReportModal(true);
                }}
                title="Report User"
                leadingIcon="flag"
              />
              <Menu.Item
                onPress={() => {
                  setShowReportMenu(false);
                  navigation.navigate('UserProfile', { userId: otherUser.id });
                }}
                title="View Profile"
                leadingIcon="account"
              />
            </Menu>
            <IconButton icon="chevron-right" size={24} iconColor="#999" />
          </View>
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

      {/* Typing Indicator */}
      {isOtherUserTyping && (
        <View style={styles.typingIndicator}>
          <Text style={styles.typingText}>{otherUser.fullName} is typing...</Text>
        </View>
      )}

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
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
          onChangeText={handleTextChange}
          style={styles.input}
          textColor="#000"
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

      {/* Confirmation Modal (for accept/decline/cancel/complete) */}
      <Modal
        visible={showConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Surface style={styles.modalContent} elevation={5}>
            <Text style={styles.modalTitle}>{getConfirmModalContent().title}</Text>
            <Text style={styles.modalSubtitle}>{getConfirmModalContent().message}</Text>

            <View style={styles.modalActions}>
              <Button
                mode="outlined"
                onPress={() => {
                  setShowConfirmModal(false);
                  setConfirmAction(null);
                }}
                style={styles.modalBtn}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={executeConfirmedAction}
                loading={actionLoading}
                disabled={actionLoading}
                style={[
                  styles.modalBtn,
                  getConfirmModalContent().isDestructive && styles.destructiveBtn
                ]}
                buttonColor={getConfirmModalContent().isDestructive ? '#C62828' : '#6200ee'}
              >
                {getConfirmModalContent().confirmText}
              </Button>
            </View>
          </Surface>
        </View>
      </Modal>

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
              textColor="#000"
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

      {/* Meeting Details Modal */}
      <Modal
        visible={showMeetingModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMeetingModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Surface style={styles.modalContent} elevation={5}>
            <Text style={styles.modalTitle}>Set Meeting Details</Text>
            <Text style={styles.modalSubtitle}>
              Arrange where and when to meet for the exchange
            </Text>

            {/* Location Selection */}
            <Text style={styles.locationSectionTitle}>Select Meeting Spot</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.locationChipsContainer}
              contentContainerStyle={styles.locationChipsContent}
            >
              {meetingLocations.map((loc) => (
                <Chip
                  key={loc.id}
                  selected={meetingLocation === loc.name && !isCustomLocation}
                  onPress={() => {
                    setMeetingLocation(loc.name);
                    setIsCustomLocation(false);
                  }}
                  style={[
                    styles.locationChip,
                    meetingLocation === loc.name && !isCustomLocation && styles.locationChipSelected
                  ]}
                  textStyle={meetingLocation === loc.name && !isCustomLocation ? styles.locationChipTextSelected : undefined}
                  icon="map-marker"
                >
                  {loc.name}
                </Chip>
              ))}
              <Chip
                selected={isCustomLocation}
                onPress={() => {
                  setIsCustomLocation(true);
                  setMeetingLocation('');
                }}
                style={[styles.locationChip, isCustomLocation && styles.locationChipSelected]}
                textStyle={isCustomLocation ? styles.locationChipTextSelected : undefined}
                icon="pencil"
              >
                Other
              </Chip>
            </ScrollView>

            {/* Custom location input (shown when "Other" is selected) */}
            {isCustomLocation && (
              <TextInput
                mode="outlined"
                label="Custom Location"
                placeholder="Enter your custom location..."
                placeholderTextColor="#999"
                value={meetingLocation}
                onChangeText={setMeetingLocation}
                style={styles.meetingInput}
                textColor="#000"
                left={<TextInput.Icon icon="map-marker" />}
              />
            )}

            <TextInput
              mode="outlined"
              label="Meeting Time"
              placeholder="e.g., Tomorrow 2pm, Monday 10am..."
              placeholderTextColor="#999"
              value={meetingTime}
              onChangeText={setMeetingTime}
              style={styles.meetingInput}
              textColor="#000"
              left={<TextInput.Icon icon="clock" />}
            />

            <View style={styles.modalActions}>
              <Button
                mode="outlined"
                onPress={() => {
                  setShowMeetingModal(false);
                  setMeetingLocation('');
                  setMeetingTime('');
                  setIsCustomLocation(false);
                }}
                style={styles.modalBtn}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleUpdateMeetingDetails}
                loading={actionLoading}
                disabled={actionLoading || (!meetingLocation.trim() && !meetingTime.trim())}
                style={styles.modalBtn}
              >
                Save
              </Button>
            </View>
          </Surface>
        </View>
      </Modal>

      {/* Report User Modal */}
      <Modal
        visible={showReportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Surface style={styles.modalContent} elevation={5}>
            <Text style={styles.modalTitle}>Report User</Text>
            <Text style={styles.modalSubtitle}>
              Help us keep UniXchange safe. Why are you reporting {otherUser.fullName}?
            </Text>

            <ScrollView style={styles.reportReasonsList}>
              {['Spam', 'Harassment', 'Inappropriate Content', 'Scam or Fraud', 'Other'].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={[
                    styles.reportReasonItem,
                    reportReason === reason && styles.reportReasonSelected,
                  ]}
                  onPress={() => setReportReason(reason)}
                >
                  <Text
                    style={[
                      styles.reportReasonText,
                      reportReason === reason && styles.reportReasonTextSelected,
                    ]}
                  >
                    {reason}
                  </Text>
                  {reportReason === reason && (
                    <IconButton icon="check" size={18} iconColor="#6200ee" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              mode="outlined"
              label="Additional details (optional)"
              placeholder="Tell us more about the issue..."
              placeholderTextColor="#999"
              value={reportDescription}
              onChangeText={setReportDescription}
              style={styles.reportDescInput}
              textColor="#000"
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <Button
                mode="outlined"
                onPress={() => {
                  setShowReportModal(false);
                  setReportReason('');
                  setReportDescription('');
                }}
                style={styles.modalBtn}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleReportUser}
                loading={actionLoading}
                disabled={actionLoading || !reportReason}
                style={[styles.modalBtn, styles.reportBtn]}
                buttonColor="#C62828"
              >
                Submit Report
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
  listingImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  listingPlaceholderIcon: {
    backgroundColor: '#e0e0e0',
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
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    color: '#888',
  },
  myMessageTime: {
    color: 'rgba(255,255,255,0.75)',
  },
  messageStatus: {
    fontSize: 11,
    marginLeft: 2,
  },
  readStatus: {
    color: '#4FC3F7',
  },
  deliveredStatus: {
    color: 'rgba(255,255,255,0.6)',
  },

  // Typing indicator
  typingIndicator: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F5F5F5',
  },
  typingText: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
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
    color: '#000',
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
  destructiveBtn: {
    // Destructive button styles
  },

  // Header Actions
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  // Meeting Details
  meetingDetails: {
    marginBottom: 8,
  },
  meetingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meetingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  meetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  meetingText: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  meetingPlaceholder: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
  },
  setMeetingBtn: {
    marginTop: 12,
    borderRadius: 8,
  },
  meetingInput: {
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  locationSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  locationChipsContainer: {
    marginBottom: 16,
    maxHeight: 50,
  },
  locationChipsContent: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  locationChip: {
    backgroundColor: '#f0f0f0',
    marginRight: 4,
  },
  locationChipSelected: {
    backgroundColor: '#6200ee',
  },
  locationChipTextSelected: {
    color: '#fff',
  },

  // Report Modal
  reportReasonsList: {
    maxHeight: 200,
    marginBottom: 12,
  },
  reportReasonItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    marginBottom: 8,
  },
  reportReasonSelected: {
    borderColor: '#6200ee',
    backgroundColor: '#F3E5F5',
  },
  reportReasonText: {
    fontSize: 15,
    color: '#333',
  },
  reportReasonTextSelected: {
    color: '#6200ee',
    fontWeight: '600',
  },
  reportDescInput: {
    marginBottom: 16,
    backgroundColor: '#fff',
    maxHeight: 100,
  },
  reportBtn: {
    backgroundColor: '#C62828',
  },
});
