import { create } from 'zustand';
import messageAPI, { Conversation, Chat, Message } from '../api/message';

interface MessageState {
  conversations: Conversation[];
  currentChat: Chat | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchConversations: () => Promise<void>;
  createChat: (listingId: string) => Promise<Chat>;
  fetchChatById: (chatId: string, silent?: boolean) => Promise<void>;
  sendMessage: (chatId: string, content: string) => Promise<void>;
  markAsRead: (chatId: string) => Promise<void>;
  deleteChat: (chatId: string) => Promise<void>;
  clearError: () => void;
  clearCurrentChat: () => void;
}

export const useMessageStore = create<MessageState>((set, get) => ({
  conversations: [],
  currentChat: null,
  isLoading: false,
  error: null,

  fetchConversations: async () => {
    set({ isLoading: true, error: null });
    try {
      const conversations = await messageAPI.getConversations();
      set({ conversations, isLoading: false });
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Failed to fetch conversations',
        isLoading: false,
      });
      throw err;
    }
  },

  createChat: async (listingId: string) => {
    set({ isLoading: true, error: null });
    try {
      const chat = await messageAPI.createChat({ listingId });
      set({ currentChat: chat, isLoading: false });
      return chat;
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Failed to create chat',
        isLoading: false,
      });
      throw err;
    }
  },

  fetchChatById: async (chatId: string, silent = false) => {
    if (!silent) {
      set({ isLoading: true, error: null });
    }
    try {
      const chat = await messageAPI.getChatById(chatId);
      set({ currentChat: chat, isLoading: false });
      
      // Mark messages as read
      await messageAPI.markAsRead(chatId);
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Failed to fetch chat',
        isLoading: false,
      });
      throw err;
    }
  },

  sendMessage: async (chatId: string, content: string) => {
    try {
      const message = await messageAPI.sendMessage(chatId, { content });
      
      // Update current chat with new message
      const { currentChat } = get();
      if (currentChat && currentChat.id === chatId) {
        set({
          currentChat: {
            ...currentChat,
            messages: [...currentChat.messages, message],
          },
        });
      }
      
      // Refresh conversations list to update last message
      get().fetchConversations();
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Failed to send message',
      });
      throw err;
    }
  },

  markAsRead: async (chatId: string) => {
    try {
      await messageAPI.markAsRead(chatId);
      
      // Update conversations to reset unread count
      const { conversations } = get();
      set({
        conversations: conversations.map((conv) =>
          conv.id === chatId ? { ...conv, unreadCount: 0 } : conv
        ),
      });
    } catch (err: any) {
      console.error('Failed to mark as read:', err);
    }
  },

  deleteChat: async (chatId: string) => {
    set({ isLoading: true, error: null });
    try {
      await messageAPI.deleteChat(chatId);
      
      // Remove from conversations list
      const { conversations } = get();
      set({
        conversations: conversations.filter((conv) => conv.id !== chatId),
        isLoading: false,
      });
      
      // Clear current chat if it was deleted
      const { currentChat } = get();
      if (currentChat && currentChat.id === chatId) {
        set({ currentChat: null });
      }
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Failed to delete chat',
        isLoading: false,
      });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
  clearCurrentChat: () => set({ currentChat: null }),
}));
