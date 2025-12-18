import { z } from 'zod';

// Create a new chat/conversation
export const createChatSchema = z.object({
  listingId: z.string().uuid('Invalid listing ID'),
});

// Send a message in a chat
export const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(2000, 'Message too long'),
});

// Mark messages as read
export const markAsReadSchema = z.object({
  messageIds: z.array(z.string().uuid('Invalid message ID')),
});

export type CreateChatInput = z.infer<typeof createChatSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type MarkAsReadInput = z.infer<typeof markAsReadSchema>;
