import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ConversationsScreen from '../../screens/ConversationsScreen';
import { useMessageStore } from '../../store/messageStore';

// Mock the message store
jest.mock('../../store/messageStore');

const mockUseMessageStore = useMessageStore as jest.MockedFunction<typeof useMessageStore>;

describe('ConversationsScreen', () => {
  const mockFetchConversations = jest.fn();
  const mockNavigate = jest.fn();

  const mockConversations = [
    {
      id: '1',
      listingTitle: 'Test Listing 1',
      otherUserName: 'John Doe',
      lastMessage: 'Hello, is this available?',
      lastMessageAt: '2024-01-01T10:00:00.000Z',
      unreadCount: 2,
    },
    {
      id: '2',
      listingTitle: 'Test Listing 2',
      otherUserName: 'Jane Smith',
      lastMessage: 'Thanks!',
      lastMessageAt: '2024-01-01T09:00:00.000Z',
      unreadCount: 0,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock navigation
    jest.spyOn(require('@react-navigation/native'), 'useNavigation').mockReturnValue({
      navigate: mockNavigate,
      goBack: jest.fn(),
      reset: jest.fn(),
      setOptions: jest.fn(),
    });

    jest.spyOn(require('@react-navigation/native'), 'useFocusEffect').mockImplementation((callback) => {
      callback();
    });

    // Mock the message store
    mockUseMessageStore.mockReturnValue({
      conversations: mockConversations,
      currentChat: null,
      isLoading: false,
      error: null,
      fetchConversations: mockFetchConversations,
      createChat: jest.fn(),
      fetchChatById: jest.fn(),
      sendMessage: jest.fn(),
      markAsRead: jest.fn(),
      deleteChat: jest.fn(),
      clearError: jest.fn(),
      clearCurrentChat: jest.fn(),
    });
  });

  it('should render conversations list', () => {
    const { getByText } = render(<ConversationsScreen />);

    expect(getByText('Test Listing 1')).toBeTruthy();
    expect(getByText('John Doe')).toBeTruthy();
    expect(getByText('Hello, is this available?')).toBeTruthy();
    expect(getByText('Test Listing 2')).toBeTruthy();
    expect(getByText('Jane Smith')).toBeTruthy();
  });

  it('should call fetchConversations on mount', () => {
    render(<ConversationsScreen />);

    expect(mockFetchConversations).toHaveBeenCalled();
  });

  it('should show unread count badge', () => {
    const { getByText } = render(<ConversationsScreen />);

    expect(getByText('2')).toBeTruthy();
  });

  it('should show loading indicator when loading', () => {
    mockUseMessageStore.mockReturnValue({
      conversations: [],
      currentChat: null,
      isLoading: true,
      error: null,
      fetchConversations: mockFetchConversations,
      createChat: jest.fn(),
      fetchChatById: jest.fn(),
      sendMessage: jest.fn(),
      markAsRead: jest.fn(),
      deleteChat: jest.fn(),
      clearError: jest.fn(),
      clearCurrentChat: jest.fn(),
    });

    const { getByTestId } = render(<ConversationsScreen />);

    expect(getByTestId('loading-indicator')).toBeTruthy();
  });

  it('should show empty state when no conversations', () => {
    mockUseMessageStore.mockReturnValue({
      conversations: [],
      currentChat: null,
      isLoading: false,
      error: null,
      fetchConversations: mockFetchConversations,
      createChat: jest.fn(),
      fetchChatById: jest.fn(),
      sendMessage: jest.fn(),
      markAsRead: jest.fn(),
      deleteChat: jest.fn(),
      clearError: jest.fn(),
      clearCurrentChat: jest.fn(),
    });

    const { getByText } = render(<ConversationsScreen />);

    expect(getByText(/No conversations yet/i)).toBeTruthy();
  });

  it('should navigate to chat on conversation press', () => {
    const { getByText } = render(<ConversationsScreen />);

    const conversation = getByText('Test Listing 1');
    fireEvent.press(conversation);

    expect(mockNavigate).toHaveBeenCalledWith('Chat', { chatId: '1' });
  });

  it('should pull to refresh conversations', async () => {
    mockFetchConversations.mockResolvedValue(undefined);

    const { getByTestId } = render(<ConversationsScreen />);

    const flatList = getByTestId('conversations-list');
    
    // Simulate pull to refresh
    fireEvent(flatList, 'refresh');

    await waitFor(() => {
      expect(mockFetchConversations).toHaveBeenCalledTimes(2); // Once on mount, once on refresh
    });
  });
});
