import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import { getAccessToken } from '../api/client';

// Get base URL for socket connection (same as API but without /api/v1)
const getSocketBaseUrl = () => {
  if (Platform.OS === 'android') {
    const COMPUTER_IP = '192.168.0.145'; // Match the IP in client.ts
    return __DEV__ && Platform.constants?.Serial?.startsWith('emulator')
      ? 'http://10.0.2.2:3000'
      : `http://${COMPUTER_IP}:3000`;
  }
  return 'http://localhost:3000';
};

export interface Message {
  id: string;
  content: string;
  chatId: string;
  senderId: string;
  read: boolean;
  delivered: boolean;
  deliveredAt?: string;
  readAt?: string;
  createdAt: string;
  sender: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
}

export interface TypingEvent {
  chatId: string;
  userId: string;
}

export interface ReadReceiptEvent {
  chatId: string;
  messageIds: string[];
  readBy: string;
  readAt: string;
}

export interface DeliveryReceiptEvent {
  chatId: string;
  messageIds: string[];
  deliveredAt: string;
}

export interface UserOnlineEvent {
  userId: string;
}

export interface ReservationUpdatedEvent {
  id: string;
  status: string;
  chatId: string;
  meetingTime?: string;
  meetingLocation?: string;
  [key: string]: any;
}

type MessageCallback = (message: Message) => void;
type TypingCallback = (event: TypingEvent) => void;
type ReadReceiptCallback = (event: ReadReceiptEvent) => void;
type DeliveryReceiptCallback = (event: DeliveryReceiptEvent) => void;
type UserStatusCallback = (event: UserOnlineEvent) => void;
type ReservationCallback = (event: ReservationUpdatedEvent) => void;
type ReservationCancelledCallback = (event: { chatId: string; reservationId: string }) => void;
type ConnectionCallback = () => void;
type ErrorCallback = (error: { message: string }) => void;

class SocketService {
  private socket: Socket | null = null;
  private messageCallbacks: Set<MessageCallback> = new Set();
  private typingStartCallbacks: Set<TypingCallback> = new Set();
  private typingStopCallbacks: Set<TypingCallback> = new Set();
  private readReceiptCallbacks: Set<ReadReceiptCallback> = new Set();
  private deliveryReceiptCallbacks: Set<DeliveryReceiptCallback> = new Set();
  private userOnlineCallbacks: Set<UserStatusCallback> = new Set();
  private userOfflineCallbacks: Set<UserStatusCallback> = new Set();
  private reservationCallbacks: Set<ReservationCallback> = new Set();
  private reservationCancelledCallbacks: Set<ReservationCancelledCallback> = new Set();
  private connectCallbacks: Set<ConnectionCallback> = new Set();
  private disconnectCallbacks: Set<ConnectionCallback> = new Set();
  private errorCallbacks: Set<ErrorCallback> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  async connect(): Promise<void> {
    if (this.socket?.connected) {
      console.log('Socket already connected');
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      console.log('No token available for socket connection - waiting for login');
      return; // Don't attempt connection without token - it will fail auth
    }

    const baseUrl = getSocketBaseUrl();
    console.log('Connecting socket with token to:', baseUrl);

    this.socket = io(baseUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
      this.connectCallbacks.forEach(cb => cb());
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      this.disconnectCallbacks.forEach(cb => cb());
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
      this.reconnectAttempts++;
      this.errorCallbacks.forEach(cb => cb({ message: error.message }));
    });

    this.socket.on('error', (error: { message: string }) => {
      console.error('Socket error:', error);
      this.errorCallbacks.forEach(cb => cb(error));
    });

    // Message events
    this.socket.on('message:new', (message: Message) => {
      this.messageCallbacks.forEach(cb => cb(message));
    });

    this.socket.on('message:sent', (data: { messageId: string; chatId: string }) => {
      console.log('Message sent confirmation:', data);
    });

    // Typing events
    this.socket.on('typing:start', (event: TypingEvent) => {
      this.typingStartCallbacks.forEach(cb => cb(event));
    });

    this.socket.on('typing:stop', (event: TypingEvent) => {
      this.typingStopCallbacks.forEach(cb => cb(event));
    });

    // Read receipt events
    this.socket.on('message:read', (event: ReadReceiptEvent) => {
      this.readReceiptCallbacks.forEach(cb => cb(event));
    });

    // Delivery receipt events
    this.socket.on('message:delivered', (event: DeliveryReceiptEvent) => {
      this.deliveryReceiptCallbacks.forEach(cb => cb(event));
    });

    // User status events
    this.socket.on('user:online', (event: UserOnlineEvent) => {
      this.userOnlineCallbacks.forEach(cb => cb(event));
    });

    this.socket.on('user:offline', (event: UserOnlineEvent) => {
      this.userOfflineCallbacks.forEach(cb => cb(event));
    });

    // Reservation events
    this.socket.on('reservation:updated', (event: ReservationUpdatedEvent) => {
      this.reservationCallbacks.forEach(cb => cb(event));
    });

    this.socket.on('reservation:cancelled', (event: { chatId: string; reservationId: string }) => {
      this.reservationCancelledCallbacks.forEach(cb => cb(event));
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  async reconnect(): Promise<void> {
    this.disconnect();
    await this.connect();
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  // Chat room methods
  joinChat(chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('chat:join', chatId);
    }
  }

  leaveChat(chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('chat:leave', chatId);
    }
  }

  // Message methods
  sendMessage(chatId: string, content: string): void {
    if (this.socket?.connected) {
      this.socket.emit('message:send', { chatId, content });
    }
  }

  markAsRead(chatId: string, messageIds?: string[]): void {
    if (this.socket?.connected) {
      this.socket.emit('message:read', { chatId, messageIds });
    }
  }

  // Typing methods
  startTyping(chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('typing:start', chatId);
    }
  }

  stopTyping(chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('typing:stop', chatId);
    }
  }

  // Get online users
  getOnlineUsers(): void {
    if (this.socket?.connected) {
      this.socket.emit('users:online');
    }
  }

  // Event subscription methods
  onMessage(callback: MessageCallback): () => void {
    this.messageCallbacks.add(callback);
    return () => this.messageCallbacks.delete(callback);
  }

  onTypingStart(callback: TypingCallback): () => void {
    this.typingStartCallbacks.add(callback);
    return () => this.typingStartCallbacks.delete(callback);
  }

  onTypingStop(callback: TypingCallback): () => void {
    this.typingStopCallbacks.add(callback);
    return () => this.typingStopCallbacks.delete(callback);
  }

  onReadReceipt(callback: ReadReceiptCallback): () => void {
    this.readReceiptCallbacks.add(callback);
    return () => this.readReceiptCallbacks.delete(callback);
  }

  onDeliveryReceipt(callback: DeliveryReceiptCallback): () => void {
    this.deliveryReceiptCallbacks.add(callback);
    return () => this.deliveryReceiptCallbacks.delete(callback);
  }

  onUserOnline(callback: UserStatusCallback): () => void {
    this.userOnlineCallbacks.add(callback);
    return () => this.userOnlineCallbacks.delete(callback);
  }

  onUserOffline(callback: UserStatusCallback): () => void {
    this.userOfflineCallbacks.add(callback);
    return () => this.userOfflineCallbacks.delete(callback);
  }

  onReservationUpdate(callback: ReservationCallback): () => void {
    this.reservationCallbacks.add(callback);
    return () => this.reservationCallbacks.delete(callback);
  }

  onReservationCancelled(callback: ReservationCancelledCallback): () => void {
    this.reservationCancelledCallbacks.add(callback);
    return () => this.reservationCancelledCallbacks.delete(callback);
  }

  onConnect(callback: ConnectionCallback): () => void {
    this.connectCallbacks.add(callback);
    return () => this.connectCallbacks.delete(callback);
  }

  onDisconnect(callback: ConnectionCallback): () => void {
    this.disconnectCallbacks.add(callback);
    return () => this.disconnectCallbacks.delete(callback);
  }

  onError(callback: ErrorCallback): () => void {
    this.errorCallbacks.add(callback);
    return () => this.errorCallbacks.delete(callback);
  }

  // Listen for online users list
  onOnlineUsers(callback: (userIds: string[]) => void): () => void {
    const handler = (data: { userIds: string[] }) => callback(data.userIds);
    this.socket?.on('users:online', handler);
    return () => {
      this.socket?.off('users:online', handler);
    };
  }
}

// Export singleton instance
export const socketService = new SocketService();
export default socketService;
