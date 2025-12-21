import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { messageRateLimiter } from '../middleware/rateLimiter.middleware';
import {
  getConversations,
  createChat,
  getChatById,
  sendMessage,
  markAsRead,
  deleteChat,
} from '../controllers/message.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Conversations
router.get('/conversations', getConversations);

// Chats
router.post('/chats', createChat);
router.get('/chats/:chatId', getChatById);
router.delete('/chats/:chatId', deleteChat);

// Messages (with rate limiting)
router.post('/chats/:chatId/messages', messageRateLimiter, sendMessage);
router.post('/chats/:chatId/read', markAsRead);

export default router;
