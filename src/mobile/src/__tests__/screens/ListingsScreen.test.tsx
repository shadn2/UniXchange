import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ListingsScreen from '../../screens/ListingsScreen';
import { useListingStore } from '../../store/listingStore';

// Mock the listing store
jest.mock('../../store/listingStore');

const mockUseListingStore = useListingStore as jest.MockedFunction<typeof useListingStore>;

describe('ListingsScreen', () => {
  const mockFetchListings = jest.fn();
  const mockNavigate = jest.fn();

  const mockListings = [
    {
      id: '1',
      title: 'Test Listing 1',
      description: 'Description 1',
      price: 50,
      condition: 'New' as const,
      campusLocation: 'Glasnevin',
      images: ['https://example.com/image1.jpg'],
      categoryId: 'cat-1',
      userId: 'user-1',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: '2',
      title: 'Test Listing 2',
      description: 'Description 2',
      price: 100,
      condition: 'Used' as const,
      campusLocation: 'Glasnevin',
      images: [],
      categoryId: 'cat-2',
      userId: 'user-2',
      createdAt: '2024-01-02T00:00:00.000Z',
      updatedAt: '2024-01-02T00:00:00.000Z',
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

    // Mock the listing store with default values
    mockUseListingStore.mockReturnValue({
      listings: mockListings,
      currentListing: null,
      myListings: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
      isLoading: false,
      error: null,
      fetchListings: mockFetchListings,
      fetchListingById: jest.fn(),
      fetchMyListings: jest.fn(),
      createListing: jest.fn(),
      updateListing: jest.fn(),
      deleteListing: jest.fn(),
      clearCurrentListing: jest.fn(),
      clearError: jest.fn(),
    });
  });

  it('should render listings list', () => {
    const { getByText } = render(<ListingsScreen />);

    expect(getByText('Test Listing 1')).toBeTruthy();
    expect(getByText('Test Listing 2')).toBeTruthy();
    expect(getByText('€50')).toBeTruthy();
    expect(getByText('€100')).toBeTruthy();
  });

  it('should call fetchListings on mount', () => {
    render(<ListingsScreen />);

    expect(mockFetchListings).toHaveBeenCalled();
  });

  it('should show loading indicator when loading', () => {
    mockUseListingStore.mockReturnValue({
      listings: [],
      currentListing: null,
      myListings: [],
      pagination: null,
      isLoading: true,
      error: null,
      fetchListings: mockFetchListings,
      fetchListingById: jest.fn(),
      fetchMyListings: jest.fn(),
      createListing: jest.fn(),
      updateListing: jest.fn(),
      deleteListing: jest.fn(),
      clearCurrentListing: jest.fn(),
      clearError: jest.fn(),
    });

    const { getByTestId } = render(<ListingsScreen />);

    expect(getByTestId('loading-indicator')).toBeTruthy();
  });

  it('should show empty state when no listings', () => {
    mockUseListingStore.mockReturnValue({
      listings: [],
      currentListing: null,
      myListings: [],
      pagination: null,
      isLoading: false,
      error: null,
      fetchListings: mockFetchListings,
      fetchListingById: jest.fn(),
      fetchMyListings: jest.fn(),
      createListing: jest.fn(),
      updateListing: jest.fn(),
      deleteListing: jest.fn(),
      clearCurrentListing: jest.fn(),
      clearError: jest.fn(),
    });

    const { getByText } = render(<ListingsScreen />);

    expect(getByText(/No listings found/i)).toBeTruthy();
  });

  it('should navigate to listing details on press', () => {
    const { getByText } = render(<ListingsScreen />);

    const listing = getByText('Test Listing 1');
    fireEvent.press(listing);

    expect(mockNavigate).toHaveBeenCalledWith('ListingDetail', { listingId: '1' });
  });

  it('should navigate to create listing on FAB press', () => {
    const { getByTestId } = render(<ListingsScreen />);

    const fab = getByTestId('create-listing-fab');
    fireEvent.press(fab);

    expect(mockNavigate).toHaveBeenCalledWith('CreateListing');
  });

  it('should filter listings by search term', async () => {
    const { getByPlaceholderText } = render(<ListingsScreen />);

    const searchInput = getByPlaceholderText(/Search/i);
    fireEvent.changeText(searchInput, 'Listing 1');

    await waitFor(() => {
      expect(mockFetchListings).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Listing 1' })
      );
    });
  });
});
