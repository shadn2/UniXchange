import client from './client';

export interface Message {
  id: string;
  content: string;
  read: boolean;
  createdAt: string;
  chatId: string;
  senderId: string;
  sender: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
}

export interface Conversation {
  id: string;
  listing: {
    id: string;
    title: string;
    price: number;
    images: string[];
    status: 'ACTIVE' | 'RESERVED' | 'SOLD' | 'CLOSED';
  };
  buyer: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
  seller: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
  lastMessage: Message | null;
  unreadCount: number;
  createdAt: string;
}

export interface Chat {
  id: string;
  listing: {
    id: string;
    title: string;
    price: number;
    images: string[];
    status: 'ACTIVE' | 'RESERVED' | 'SOLD' | 'CLOSED';
    seller: {
      id: string;
      fullName: string;
    };
  };
  buyer: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
  seller: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
  messages: Message[];
  createdAt: string;
}

export interface CreateChatData {
  listingId: string;
}

export interface SendMessageData {
  content: string;
}

const messageAPI = {
  /**
   * Get all conversations for the authenticated user
   */
  async getConversations(): Promise<Conversation[]> {
    const response = await client.get('/messages/conversations');
    return response.data.data;
  },

  /**
   * Get or create a chat for a listing
   */
  async createChat(data: CreateChatData): Promise<Chat> {
    const response = await client.post('/messages/chats', data);
    return response.data.data;
  },

  /**
   * Get a single chat with all messages
   */
  async getChatById(chatId: string): Promise<Chat> {
    const response = await client.get(`/messages/chats/${chatId}`);
    return response.data.data;
  },

  /**
   * Send a message in a chat
   */
  async sendMessage(chatId: string, data: SendMessageData): Promise<Message> {
    const response = await client.post(`/messages/chats/${chatId}/messages`, data);
    return response.data.data;
  },

  /**
   * Mark all messages in a chat as read
   */
  async markAsRead(chatId: string): Promise<void> {
    await client.post(`/messages/chats/${chatId}/read`);
  },

  /**
   * Delete a chat
   */
  async deleteChat(chatId: string): Promise<void> {
    await client.delete(`/messages/chats/${chatId}`);
  },
};

export default messageAPI;
