import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import prisma from '../config/database';
import notificationService from '../services/notification.service';
import { verifyAccessToken } from '../utils/jwt';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userEmail?: string;
}

// Track online users and their socket IDs
const onlineUsers = new Map<string, Set<string>>(); // userId -> Set of socketIds
const typingUsers = new Map<string, Map<string, NodeJS.Timeout>>(); // chatId -> Map<userId, timeout>

// Store the io instance for access in other services
let ioInstance: Server | null = null;

export function initializeSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      // Use the same verifyAccessToken function as REST API
      const decoded = verifyAccessToken(token);
      
      if (!decoded) {
        return next(new Error('Invalid or expired token'));
      }

      // Verify user exists
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true },
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.userEmail = user.email;
      next();
    } catch (error) {
      console.error('Socket auth error:', error);
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    console.log(`User connected: ${userId} (socket: ${socket.id})`);

    // Track online status
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId)!.add(socket.id);

    // Join user to their personal room for direct messages
    socket.join(`user:${userId}`);

    // Emit online status to all connections
    io.emit('user:online', { userId });

    // Handle joining a chat room
    socket.on('chat:join', async (chatId: string) => {
      try {
        // Check if this is a virtual chat ID
        if (chatId.startsWith('virtual_')) {
          // For virtual chats, just join the room - no database check needed yet
          socket.join(`chat:${chatId}`);
          console.log(`User ${userId} joined virtual chat:${chatId}`);
          return;
        }
        
        // Verify user is part of this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [{ buyerId: userId }, { sellerId: userId }],
          },
        });

        if (!chat) {
          socket.emit('error', { message: 'Chat not found or access denied' });
          return;
        }

        socket.join(`chat:${chatId}`);
        console.log(`User ${userId} joined chat:${chatId}`);

        // Mark unread messages as delivered
        await markMessagesAsDelivered(chatId, userId, io);
      } catch (error) {
        console.error('Error joining chat:', error);
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    // Handle leaving a chat room
    socket.on('chat:leave', (chatId: string) => {
      socket.leave(`chat:${chatId}`);
      
      // Clear typing status when leaving
      clearTypingStatus(chatId, userId, io);
      
      console.log(`User ${userId} left chat:${chatId}`);
    });

    // Handle new message
    socket.on('message:send', async (data: { chatId: string; content: string }) => {
      try {
        const { chatId, content } = data;

        // Verify user is part of this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [{ buyerId: userId }, { sellerId: userId }],
          },
          include: {
            buyer: { select: { id: true, fullName: true, pushToken: true } },
            seller: { select: { id: true, fullName: true, pushToken: true } },
            listing: { select: { title: true } },
          },
        });

        if (!chat) {
          socket.emit('error', { message: 'Chat not found or access denied' });
          return;
        }

        // Create message
        const message = await prisma.message.create({
          data: {
            chatId,
            senderId: userId,
            content,
            delivered: false,
            read: false,
          },
          include: {
            sender: {
              select: {
                id: true,
                fullName: true,
                profileImageUrl: true,
              },
            },
          },
        });

        // Clear typing status when message is sent
        clearTypingStatus(chatId, userId, io);

        // Emit to all users in the chat room
        io.to(`chat:${chatId}`).emit('message:new', message);

        // Also emit to user rooms for those not in the chat room
        const recipientId = chat.buyerId === userId ? chat.sellerId : chat.buyerId;
        io.to(`user:${recipientId}`).emit('message:new', message);

        // Check if recipient is online and in the chat room
        const recipientSockets = onlineUsers.get(recipientId);
        if (recipientSockets && recipientSockets.size > 0) {
          // Check if recipient is in the chat room
          const socketsInChat = await io.in(`chat:${chatId}`).fetchSockets();
          const recipientInChat = socketsInChat.some(s => 
            (s as unknown as AuthenticatedSocket).userId === recipientId
          );

          if (recipientInChat) {
            // Mark as delivered immediately
            await prisma.message.update({
              where: { id: message.id },
              data: { delivered: true, deliveredAt: new Date() },
            });
            io.to(`chat:${chatId}`).emit('message:delivered', {
              messageId: message.id,
              chatId,
              deliveredAt: new Date(),
            });
          }
        }

        // Send push notification to offline recipient
        const recipient = chat.buyerId === userId ? chat.seller : chat.buyer;
        const sender = chat.buyerId === userId ? chat.buyer : chat.seller;
        
        if (!onlineUsers.has(recipientId)) {
          await notificationService.sendToUser(recipientId, {
            title: `New message from ${sender.fullName}`,
            body: content.substring(0, 100),
            data: { chatId, type: 'new_message' },
          });
        }

        socket.emit('message:sent', { messageId: message.id, chatId });
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle message read receipt
    socket.on('message:read', async (data: { chatId: string; messageIds?: string[] }) => {
      try {
        const { chatId, messageIds } = data;

        // Verify user is part of this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [{ buyerId: userId }, { sellerId: userId }],
          },
        });

        if (!chat) {
          socket.emit('error', { message: 'Chat not found or access denied' });
          return;
        }

        const now = new Date();
        
        // Mark messages as read
        const whereClause: any = {
          chatId,
          senderId: { not: userId }, // Only mark others' messages as read
          read: false,
        };
        
        if (messageIds && messageIds.length > 0) {
          whereClause.id = { in: messageIds };
        }

        const updatedMessages = await prisma.message.updateMany({
          where: whereClause,
          data: {
            read: true,
            readAt: now,
            delivered: true,
            deliveredAt: now,
          },
        });

        if (updatedMessages.count > 0) {
          // Get the IDs of updated messages
          const readMessages = await prisma.message.findMany({
            where: {
              chatId,
              senderId: { not: userId },
              readAt: now,
            },
            select: { id: true, senderId: true },
          });

          // Emit read receipt to all users in chat
          io.to(`chat:${chatId}`).emit('message:read', {
            chatId,
            messageIds: readMessages.map(m => m.id),
            readBy: userId,
            readAt: now,
          });

          // Also notify the sender directly
          const senderIds = [...new Set(readMessages.map(m => m.senderId))];
          senderIds.forEach(senderId => {
            io.to(`user:${senderId}`).emit('message:read', {
              chatId,
              messageIds: readMessages.filter(m => m.senderId === senderId).map(m => m.id),
              readBy: userId,
              readAt: now,
            });
          });
        }
      } catch (error) {
        console.error('Error marking messages as read:', error);
        socket.emit('error', { message: 'Failed to mark messages as read' });
      }
    });

    // Handle typing start
    socket.on('typing:start', async (chatId: string) => {
      try {
        // Verify user is part of this chat
        const chat = await prisma.chat.findFirst({
          where: {
            id: chatId,
            OR: [{ buyerId: userId }, { sellerId: userId }],
          },
        });

        if (!chat) return;

        // Set typing status with auto-clear timeout
        if (!typingUsers.has(chatId)) {
          typingUsers.set(chatId, new Map());
        }

        const chatTyping = typingUsers.get(chatId)!;
        
        // Clear existing timeout
        if (chatTyping.has(userId)) {
          clearTimeout(chatTyping.get(userId)!);
        }

        // Set new timeout (auto-clear after 5 seconds)
        const timeout = setTimeout(() => {
          clearTypingStatus(chatId, userId, io);
        }, 5000);
        
        chatTyping.set(userId, timeout);

        // Broadcast to other users in chat
        socket.to(`chat:${chatId}`).emit('typing:start', {
          chatId,
          userId,
        });
      } catch (error) {
        console.error('Error starting typing:', error);
      }
    });

    // Handle typing stop
    socket.on('typing:stop', (chatId: string) => {
      clearTypingStatus(chatId, userId, io);
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId} (socket: ${socket.id})`);
      
      // Remove socket from online users
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          // Emit offline status
          io.emit('user:offline', { userId });
        }
      }

      // Clear all typing statuses for this user
      typingUsers.forEach((chatTyping, chatId) => {
        if (chatTyping.has(userId)) {
          clearTimeout(chatTyping.get(userId)!);
          chatTyping.delete(userId);
          io.to(`chat:${chatId}`).emit('typing:stop', { chatId, userId });
        }
      });
    });

    // Get online users
    socket.on('users:online', () => {
      socket.emit('users:online', {
        userIds: Array.from(onlineUsers.keys()),
      });
    });
  });

  // Store the io instance for later use
  ioInstance = io;

  return io;
}

// Helper function to get the io instance
export function getIO(): Server {
  if (!ioInstance) {
    throw new Error('Socket.io not initialized');
  }
  return ioInstance;
}

// Helper function to mark messages as delivered
async function markMessagesAsDelivered(chatId: string, recipientId: string, io: Server) {
  const now = new Date();
  
  const updatedMessages = await prisma.message.updateMany({
    where: {
      chatId,
      senderId: { not: recipientId },
      delivered: false,
    },
    data: {
      delivered: true,
      deliveredAt: now,
    },
  });

  if (updatedMessages.count > 0) {
    const deliveredMessages = await prisma.message.findMany({
      where: {
        chatId,
        senderId: { not: recipientId },
        deliveredAt: now,
      },
      select: { id: true, senderId: true },
    });

    // Emit delivery receipt
    io.to(`chat:${chatId}`).emit('message:delivered', {
      chatId,
      messageIds: deliveredMessages.map(m => m.id),
      deliveredAt: now,
    });

    // Also notify senders directly
    const senderIds = [...new Set(deliveredMessages.map(m => m.senderId))];
    senderIds.forEach(senderId => {
      io.to(`user:${senderId}`).emit('message:delivered', {
        chatId,
        messageIds: deliveredMessages.filter(m => m.senderId === senderId).map(m => m.id),
        deliveredAt: now,
      });
    });
  }
}

// Helper function to clear typing status
function clearTypingStatus(chatId: string, userId: string, io: Server) {
  const chatTyping = typingUsers.get(chatId);
  if (chatTyping && chatTyping.has(userId)) {
    clearTimeout(chatTyping.get(userId)!);
    chatTyping.delete(userId);
    io.to(`chat:${chatId}`).emit('typing:stop', { chatId, userId });
  }
}

// Export for testing
export { onlineUsers, typingUsers };
