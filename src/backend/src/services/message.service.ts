import prisma from '../config/database';
import notificationService from './notification.service';

export class MessageService {
  /**
   * Get all conversations for a user
   */
  async getUserConversations(userId: string) {
    const chats = await prisma.chat.findMany({
      where: {
        OR: [
          { buyerId: userId },
          { sellerId: userId },
        ],
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            price: true,
            images: true,
            status: true,
          },
        },
        buyer: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        messages: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
        _count: {
          select: {
            messages: {
              where: {
                read: false,
                senderId: {
                  not: userId,
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return chats.map((chat) => ({
      id: chat.id,
      listing: chat.listing,
      buyer: chat.buyer,
      seller: chat.seller,
      lastMessage: chat.messages[0] || null,
      unreadCount: chat._count.messages,
      createdAt: chat.createdAt,
    }));
  }

  /**
   * Get an existing chat for a listing (without creating it)
   */
  async getChat(listingId: string, buyerId: string) {
    // Get the listing to find the seller
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { sellerId: true },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId === buyerId) {
      throw new Error('You cannot chat with yourself about your own listing');
    }

    // Find existing chat (don't create)
    const chat = await prisma.chat.findUnique({
      where: {
        listingId_buyerId: {
          listingId,
          buyerId,
        },
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            price: true,
            images: true,
            status: true,
          },
        },
        buyer: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
      },
    });

    return chat; // Can be null if doesn't exist yet
  }

  /**
   * Get or create a chat for a listing
   */
  async getOrCreateChat(listingId: string, buyerId: string) {
    // Get the listing to find the seller
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { sellerId: true },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId === buyerId) {
      throw new Error('You cannot chat with yourself about your own listing');
    }

    // Find existing chat or create new one
    let chat = await prisma.chat.findUnique({
      where: {
        listingId_buyerId: {
          listingId,
          buyerId,
        },
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            price: true,
            images: true,
            status: true,
          },
        },
        buyer: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
      },
    });

    if (!chat) {
      chat = await prisma.chat.create({
        data: {
          listingId,
          buyerId,
          sellerId: listing.sellerId,
        },
        include: {
          listing: {
            select: {
              id: true,
              title: true,
              price: true,
              images: true,
              status: true,
            },
          },
          buyer: {
            select: {
              id: true,
              fullName: true,
              profileImageUrl: true,
            },
          },
          seller: {
            select: {
              id: true,
              fullName: true,
              profileImageUrl: true,
            },
          },
          messages: true,
        },
      });
    }

    return chat;
  }

  /**
   * Get a single chat with all messages
   */
  async getChatById(chatId: string, userId: string) {
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            price: true,
            images: true,
            status: true,
            seller: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
        buyer: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        messages: {
          orderBy: {
            createdAt: 'asc',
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
        },
      },
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    // Verify user is part of this chat
    if (chat.buyerId !== userId && chat.sellerId !== userId) {
      throw new Error('You do not have access to this chat');
    }

    return chat;
  }

  /**
   * Send a message in a chat
   */
  async sendMessage(chatId: string, senderId: string, content: string) {
    // Verify user is part of this chat
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        buyer: {
          select: {
            id: true,
            fullName: true,
          },
        },
        seller: {
          select: {
            id: true,
            fullName: true,
          },
        },
        listing: {
          select: {
            title: true,
          },
        },
      },
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    if (chat.buyerId !== senderId && chat.sellerId !== senderId) {
      throw new Error('You do not have access to this chat');
    }

    const message = await prisma.message.create({
      data: {
        chatId,
        senderId,
        content,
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

    // Send push notification to the receiver
    const receiverId = senderId === chat.buyerId ? chat.sellerId : chat.buyerId;
    const senderName = senderId === chat.buyerId ? chat.buyer.fullName : chat.seller.fullName;
    
    // Send notification asynchronously (don't wait for it)
    notificationService.notifyNewMessage(
      receiverId,
      senderName,
      content.substring(0, 100), // Preview first 100 chars
      chatId
    ).catch((err) => console.error('Failed to send notification:', err));

    return message;
  }

  /**
   * Mark messages as read
   */
  async markMessagesAsRead(chatId: string, userId: string) {
    // Verify user is part of this chat
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      select: {
        buyerId: true,
        sellerId: true,
      },
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    if (chat.buyerId !== userId && chat.sellerId !== userId) {
      throw new Error('You do not have access to this chat');
    }

    // Mark all unread messages from other user as read
    await prisma.message.updateMany({
      where: {
        chatId,
        senderId: {
          not: userId,
        },
        read: false,
      },
      data: {
        read: true,
      },
    });
  }

  /**
   * Delete a chat (only if user is part of it)
   */
  async deleteChat(chatId: string, userId: string) {
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      select: {
        buyerId: true,
        sellerId: true,
      },
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    if (chat.buyerId !== userId && chat.sellerId !== userId) {
      throw new Error('You do not have access to this chat');
    }

    await prisma.chat.delete({
      where: { id: chatId },
    });
  }
}

export default new MessageService();
