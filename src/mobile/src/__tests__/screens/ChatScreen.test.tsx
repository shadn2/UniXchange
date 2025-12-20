import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ChatScreen from '../../screens/ChatScreen';
import { useMessageStore } from '../../store/messageStore';

// Mock the message store
jest.mock('../../store/messageStore');

const mockUseMessageStore = useMessageStore as jest.MockedFunction<typeof useMessageStore>;

describe('ChatScreen', () => {
  const mockSendMessage = jest.fn();
  const mockFetchChatById = jest.fn();
  const mockMarkAsRead = jest.fn();
  const mockGoBack = jest.fn();

  const mockChat = {
    id: '1',
    listingId: 'listing-1',
    buyerId: 'buyer-1',
    sellerId: 'seller-1',
    listing: {
      id: 'listing-1',
      title: 'Test Listing',
      price: 50,
      images: ['https://example.com/image.jpg'],
    },
    messages: [
      {
        id: 'msg-1',
        chatId: '1',
        senderId: 'other-user',
        content: 'Hello!',
        createdAt: '2024-01-01T10:00:00.000Z',
        isRead: true,
      },
      {
        id: 'msg-2',
        chatId: '1',
        senderId: 'current-user',
        content: 'Hi there!',
        createdAt: '2024-01-01T10:01:00.000Z',
        isRead: true,
      },
    ],
    createdAt: '2024-01-01T09:00:00.000Z',
    updatedAt: '2024-01-01T10:01:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock navigation
    jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
      navigate: jest.fn(),
      goBack: mockGoBack,
      reset: jest.fn(),
      setOptions: jest.fn(),
    });

    jest.spyOn(require('@react-navigation/native'), 'useRoute').mockReturnValue({
      params: { chatId: '1' },
    });

    jest.spyOn(require('@react-navigation/native'), 'useFocusEffect').mockImplementation((callback) => {
      callback();
    });

    // Mock the message store
    mockUseMessageStore.mockReturnValue({
      conversations: [],
      currentChat: mockChat,
      isLoading: false,
      error: null,
      fetchConversations: jest.fn(),
      createChat: jest.fn(),
      fetchChatById: mockFetchChatById,
      sendMessage: mockSendMessage,
      markAsRead: mockMarkAsRead,
      deleteChat: jest.fn(),
      clearError: jest.fn(),
      clearCurrentChat: jest.fn(),
    });

    // Mock auth store to provide current user ID
    jest.mock('../../store/authStore', () => ({
      useAuthStore: jest.fn(() => ({
        user: { id: 'current-user' },
      })),
    }));
  });

  it('should render chat messages', () => {
    const { getByText } = render(<ChatScreen />);

    expect(getByText('Hello!')).toBeTruthy();
    expect(getByText('Hi there!')).toBeTruthy();
  });

  it('should call fetchChatById on mount', () => {
    render(<ChatScreen />);

    expect(mockFetchChatById).toHaveBeenCalledWith('1');
  });

  it('should call markAsRead on mount', () => {
    render(<ChatScreen />);

    expect(mockMarkAsRead).toHaveBeenCalledWith('1');
  });

  it('should show listing info card', () => {
    const { getByText } = render(<ChatScreen />);

    expect(getByText('Test Listing')).toBeTruthy();
    expect(getByText('€50')).toBeTruthy();
  });

  it('should send message on submit', async () => {
    mockSendMessage.mockResolvedValue(undefined);

    const { getByPlaceholderText, getByTestId } = render(<ChatScreen />);

    const input = getByPlaceholderText(/Type a message/i);
    const sendButton = getByTestId('send-button');

    fireEvent.changeText(input, 'New message');
    fireEvent.press(sendButton);

    await waitFor(() => {
      expect(mockSendMessage).toHaveBeenCalledWith('1', 'New message');
    });
  });

  it('should clear input after sending message', async () => {
    mockSendMessage.mockResolvedValue(undefined);

    const { getByPlaceholderText, getByTestId } = render(<ChatScreen />);

    const input = getByPlaceholderText(/Type a message/i);
    const sendButton = getByTestId('send-button');

    fireEvent.changeText(input, 'Test message');
    fireEvent.press(sendButton);

    await waitFor(() => {
      expect(input.props.value).toBe('');
    });
  });

  it('should disable send button when input is empty', () => {
    const { getByTestId } = render(<ChatScreen />);

    const sendButton = getByTestId('send-button');

    expect(sendButton.props.accessibilityState?.disabled).toBe(true);
  });

  it('should show loading state when chat is loading', () => {
    mockUseMessageStore.mockReturnValue({
      conversations: [],
      currentChat: null,
      isLoading: true,
      error: null,
      fetchConversations: jest.fn(),
      createChat: jest.fn(),
      fetchChatById: mockFetchChatById,
      sendMessage: mockSendMessage,
      markAsRead: mockMarkAsRead,
      deleteChat: jest.fn(),
      clearError: jest.fn(),
      clearCurrentChat: jest.fn(),
    });

    const { getByTestId } = render(<ChatScreen />);

    expect(getByTestId('loading-indicator')).toBeTruthy();
  });
});
