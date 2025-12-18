import { Request, Response } from 'express';
import messageService from '../services/message.service';
import { createChatSchema, sendMessageSchema } from '../validators/message.validator';
import { z } from 'zod';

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
    
    const chat = await messageService.getOrCreateChat(validated.listingId, userId);
    
    res.status(201).json({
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
    
    // Validate UUID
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
    
    // Validate UUID
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chatId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid chat ID',
      });
    }
    
    const message = await messageService.sendMessage(chatId, userId, validated.content);
    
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
