import { Request, Response } from 'express';
import messageService from '../services/message.service';
import { createChatSchema, sendMessageSchema } from '../validators/message.validator';
import { z } from 'zod';
import { prisma } from '../config/database';

/**
 * Get all conversations for the authenticated user
 * GET /api/v1/messages/conversations
 */
export const getConversations = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const conversations = await messageService.getUserConversations(userId);
    
    res.json({
      success: true,
      data: conversations,
    });
  } catch (err: any) {
    console.error('Get conversations error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations',
    });
  }
};

/**
 * Get or create a chat for a listing
 * POST /api/v1/messages/chats
 */
export const createChat = async (req: Request, res: Response) => {
  try {
    const validated = createChatSchema.parse(req.body);
    const userId = req.user!.id;
    
    // Check if chat exists
    let chat = await messageService.getChat(validated.listingId, userId);
    
    // If chat doesn't exist, return a virtual chat object
    // The actual chat will be created when the first message is sent
    if (!chat) {
      // Get listing details to create virtual chat
      const listing = await prisma.listing.findUnique({
        where: { id: validated.listingId },
        include: {
          seller: {
            select: {
              id: true,
              fullName: true,
              profileImageUrl: true,
            },
          },
        },
      });

      if (!listing) {
        return res.status(404).json({
          success: false,
          message: 'Listing not found',
        });
      }

      if (listing.sellerId === userId) {
        return res.status(400).json({
          success: false,
          message: 'You cannot chat with yourself about your own listing',
        });
      }

      // Get buyer details
      const buyer = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          profileImageUrl: true,
        },
      });

      // Return virtual chat object (no database entry yet)
      chat = {
        id: `virtual_${validated.listingId}_${userId}`, // Virtual ID
        listingId: validated.listingId,
        buyerId: userId,
        sellerId: listing.sellerId,
        createdAt: new Date(),
        updatedAt: new Date(),
        listing: {
          id: listing.id,
          title: listing.title,
          price: listing.price,
          images: listing.images,
          status: listing.status,
        },
        buyer: buyer!,
        seller: listing.seller,
        messages: [],
      } as any;
    }
    
    res.status(200).json({
      success: true,
      data: chat,
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: err.issues,
      });
    }
    
    console.error('Create chat error:', err);
    res.status(err.message === 'Listing not found' ? 404 : 400).json({
      success: false,
      message: err.message || 'Failed to create chat',
    });
  }
};

/**
 * Get a single chat with all messages
 * GET /api/v1/messages/chats/:chatId
 */
export const getChatById = async (req: Request, res: Response) => {
  try {
    const { chatId } = req.params;
    const userId = req.user!.id;
    
    // Check if this is a virtual chat ID
    if (chatId.startsWith('virtual_')) {
      // Parse virtual chat ID: virtual_<listingId>_<buyerId>
      const parts = chatId.split('_');
      if (parts.length === 3) {
        const listingId = parts[1];
        const buyerId = parts[2];
        
        // Check if actual chat exists now
        const existingChat = await messageService.getChat(listingId, buyerId);
        
        if (existingChat) {
          // Return the real chat
          return res.json({
            success: true,
            data: existingChat,
          });
        }
        
        // Return virtual chat (same as createChat does)
        const listing = await prisma.listing.findUnique({
          where: { id: listingId },
          include: {
            seller: {
              select: {
                id: true,
                fullName: true,
                profileImageUrl: true,
              },
            },
          },
        });

        if (!listing) {
          return res.status(404).json({
            success: false,
            message: 'Listing not found',
          });
        }

        const buyer = await prisma.user.findUnique({
          where: { id: buyerId },
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        });

        const virtualChat = {
          id: chatId,
          listingId: listingId,
          buyerId: buyerId,
          sellerId: listing.sellerId,
          createdAt: new Date(),
          updatedAt: new Date(),
          listing: {
            id: listing.id,
            title: listing.title,
            price: listing.price,
            images: listing.images,
            status: listing.status,
          },
          buyer: buyer!,
          seller: listing.seller,
          messages: [],
        };

        return res.json({
          success: true,
          data: virtualChat,
        });
      } else {
        return res.status(400).json({
          success: false,
          message: 'Invalid virtual chat ID format',
        });
      }
    }
    
    // Validate UUID for real chat IDs
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid chat ID',
      });
    }
    
    const chat = await messageService.getChatById(chatId, userId);
    
    res.json({
      success: true,
      data: chat,
    });
  } catch (err: any) {
    console.error('Get chat error:', err);
    const status = err.message === 'Chat not found' ? 404 : 
                   err.message === 'You do not have access to this chat' ? 403 : 500;
    
    res.status(status).json({
      success: false,
      message: err.message || 'Failed to fetch chat',
    });
  }
};

/**
 * Send a message in a chat
 * POST /api/v1/messages/chats/:chatId/messages
 */
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { chatId } = req.params;
    const validated = sendMessageSchema.parse(req.body);
    const userId = req.user!.id;
    
    let actualChatId = chatId;
    
    // Check if this is a virtual chat ID (format: virtual_listingId_buyerId)
    if (chatId.startsWith('virtual_')) {
      // Parse virtual chat ID: virtual_<listingId>_<buyerId>
      const parts = chatId.split('_');
      if (parts.length === 3) {
        const listingId = parts[1];
        const buyerId = parts[2];
        
        // Create the actual chat now
        const chat = await messageService.getOrCreateChat(listingId, buyerId);
        actualChatId = chat.id;
      } else {
        return res.status(400).json({
          success: false,
          message: 'Invalid virtual chat ID format',
        });
      }
    } else {
      // Validate UUID for real chat IDs
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chatId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid chat ID',
        });
      }
    }
    
    const message = await messageService.sendMessage(actualChatId, userId, validated.content);
    
    // Emit socket event for real-time delivery to other users
    const io = req.app.get('io');
    if (io) {
      // Emit to the chat room for real-time updates
      io.to(`chat:${actualChatId}`).emit('message:new', message);
      
      // Also get the chat to find the recipient and emit to their user room
      const chat = await prisma.chat.findUnique({
        where: { id: actualChatId },
        select: { buyerId: true, sellerId: true },
      });
      
      if (chat) {
        const recipientId = chat.buyerId === userId ? chat.sellerId : chat.buyerId;
        io.to(`user:${recipientId}`).emit('message:new', message);
      }
    }
    
    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: err.issues,
      });
    }
    
    console.error('Send message error:', err);
    const status = err.message === 'Chat not found' ? 404 : 
                   err.message === 'You do not have access to this chat' ? 403 : 500;
    
    res.status(status).json({
      success: false,
      message: err.message || 'Failed to send message',
    });
  }
};

/**
 * Mark messages as read
 * POST /api/v1/messages/chats/:chatId/read
 */
export const markAsRead = async (req: Request, res: Response) => {
  try {
    const { chatId } = req.params;
    const userId = req.user!.id;
    
    // Validate UUID
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid chat ID',
      });
    }
    
    await messageService.markMessagesAsRead(chatId, userId);
    
    res.json({
      success: true,
      message: 'Messages marked as read',
    });
  } catch (err: any) {
    console.error('Mark as read error:', err);
    const status = err.message === 'Chat not found' ? 404 : 
                   err.message === 'You do not have access to this chat' ? 403 : 500;
    
    res.status(status).json({
      success: false,
      message: err.message || 'Failed to mark messages as read',
    });
  }
};

/**
 * Delete a chat
 * DELETE /api/v1/messages/chats/:chatId
 */
export const deleteChat = async (req: Request, res: Response) => {
  try {
    const { chatId } = req.params;
    const userId = req.user!.id;
    
    // Validate UUID
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid chat ID',
      });
    }
    
    await messageService.deleteChat(chatId, userId);
    
    res.json({
      success: true,
      message: 'Chat deleted successfully',
    });
  } catch (err: any) {
    console.error('Delete chat error:', err);
    const status = err.message === 'Chat not found' ? 404 : 
                   err.message === 'You do not have access to this chat' ? 403 : 500;
    
    res.status(status).json({
      success: false,
      message: err.message || 'Failed to delete chat',
    });
  }
};
