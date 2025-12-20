import { renderHook, act } from '@testing-library/react-native';
import { useMessageStore } from '../../store/messageStore';
import messageAPI from '../../api/message';

// Mock the message API
jest.mock('../../api/message');

const mockMessageAPI = messageAPI as jest.Mocked<typeof messageAPI>;

describe('messageStore', () => {
  beforeEach(() => {
    // Reset the store state before each test
    const { result } = renderHook(() => useMessageStore());
    act(() => {
      result.current.clearCurrentChat();
    });
    jest.clearAllMocks();
  });

  const mockConversation = {
    id: '1',
    listingTitle: 'Test Listing',
    otherUserName: 'Test User',
    lastMessage: {
      id: '1',
      chatId: '1',
      content: 'Hello',
      senderId: 'buyer-1',
      sender: { id: 'buyer-1', fullName: 'Buyer Name' },
      read: false,
      createdAt: '2024-01-01T00:00:00.000Z',
    },
    lastMessageAt: '2024-01-01T00:00:00.000Z',
    unreadCount: 1,
    listing: { 
      id: 'listing-1', 
      title: 'Test Listing',
      price: 50,
      images: [],
      status: 'ACTIVE' as const,
    },
    buyer: { id: 'buyer-1', fullName: 'Buyer Name' },
    seller: { id: 'seller-1', fullName: 'Seller Name' },
    createdAt: '2024-01-01T00:00:00.000Z',
  };

  const mockChat = {
    id: '1',
    listingId: 'listing-1',
    buyerId: 'buyer-1',
    sellerId: 'seller-1',
    buyer: { id: 'buyer-1', fullName: 'Buyer Name' },
    seller: { id: 'seller-1', fullName: 'Seller Name' },
    listing: {
      id: 'listing-1',
      title: 'Test Listing',
      price: 50,
      images: [],
      status: 'ACTIVE' as const,
      seller: { id: 'seller-1', fullName: 'Seller Name' },
    },
    messages: [
      {
        id: 'msg-1',
        chatId: '1',
        senderId: 'sender-1',
        content: 'Hello',
        createdAt: '2024-01-01T00:00:00.000Z',
        isRead: false,
        read: false,
        sender: { id: 'sender-1', fullName: 'Sender Name' },
      },
    ],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useMessageStore());
      
      expect(result.current.conversations).toEqual([]);
      expect(result.current.currentChat).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('fetchConversations', () => {
    it('should fetch conversations successfully', async () => {
      mockMessageAPI.getConversations.mockResolvedValue([mockConversation]);

      const { result } = renderHook(() => useMessageStore());

      await act(async () => {
        await result.current.fetchConversations();
      });

      expect(mockMessageAPI.getConversations).toHaveBeenCalled();
      expect(result.current.conversations).toEqual([mockConversation]);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('createChat', () => {
    it('should create chat successfully', async () => {
      mockMessageAPI.createChat.mockResolvedValue(mockChat);

      const { result } = renderHook(() => useMessageStore());

      let chat;
      await act(async () => {
        chat = await result.current.createChat('listing-1');
      });

      expect(mockMessageAPI.createChat).toHaveBeenCalledWith({ listingId: 'listing-1' });
      expect(chat).toEqual(mockChat);
      expect(result.current.currentChat).toEqual(mockChat);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('fetchChatById', () => {
    it('should fetch chat by id successfully', async () => {
      mockMessageAPI.getChatById.mockResolvedValue(mockChat);

      const { result } = renderHook(() => useMessageStore());

      await act(async () => {
        await result.current.fetchChatById('1');
      });

      expect(mockMessageAPI.getChatById).toHaveBeenCalledWith('1');
      expect(result.current.currentChat).toEqual(mockChat);
      expect(result.current.isLoading).toBe(false);
    });

    it('should fetch chat silently when silent flag is true', async () => {
      mockMessageAPI.getChatById.mockResolvedValue(mockChat);

      const { result } = renderHook(() => useMessageStore());

      // Set loading to false initially
      expect(result.current.isLoading).toBe(false);

      await act(async () => {
        await result.current.fetchChatById('1', true);
      });

      expect(mockMessageAPI.getChatById).toHaveBeenCalledWith('1');
      expect(result.current.currentChat).toEqual(mockChat);
      // Loading should not have been set to true due to silent flag
    });
  });

  describe('sendMessage', () => {
    it('should send message successfully', async () => {
      const newMessage = {
        id: 'msg-2',
        chatId: '1',
        senderId: 'sender-1',
        content: 'New message',
        createdAt: '2024-01-01T01:00:00.000Z',
        isRead: false,
        read: false,
        sender: { id: 'sender-1', fullName: 'Sender Name' },
      };

      mockMessageAPI.sendMessage.mockResolvedValue(newMessage);

      const { result } = renderHook(() => useMessageStore());

      await act(async () => {
        await result.current.sendMessage('1', 'New message');
      });

      expect(mockMessageAPI.sendMessage).toHaveBeenCalledWith('1', { content: 'New message' });
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('markAsRead', () => {
    it('should mark messages as read successfully', async () => {
      mockMessageAPI.markAsRead.mockResolvedValue(undefined);

      const { result } = renderHook(() => useMessageStore());

      await act(async () => {
        await result.current.markAsRead('1');
      });

      expect(mockMessageAPI.markAsRead).toHaveBeenCalledWith('1');
    });
  });

  describe('deleteChat', () => {
    it('should delete chat successfully', async () => {
      mockMessageAPI.deleteChat.mockResolvedValue(undefined);

      const { result } = renderHook(() => useMessageStore());

      await act(async () => {
        await result.current.deleteChat('1');
      });

      expect(mockMessageAPI.deleteChat).toHaveBeenCalledWith('1');
      expect(result.current.currentChat).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('clearCurrentChat', () => {
    it('should clear current chat', () => {
      const { result } = renderHook(() => useMessageStore());

      act(() => {
        result.current.clearCurrentChat();
      });

      expect(result.current.currentChat).toBeNull();
    });
  });

  describe('clearError', () => {
    it('should clear error', () => {
      const { result } = renderHook(() => useMessageStore());

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });
  });
});
