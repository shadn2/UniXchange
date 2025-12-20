import { renderHook, act } from '@testing-library/react-native';
import { useListingStore } from '../../store/listingStore';
import listingAPI from '../../api/listing';

// Mock the listing API
jest.mock('../../api/listing');

const mockListingAPI = listingAPI as jest.Mocked<typeof listingAPI>;

describe('listingStore', () => {
  beforeEach(() => {
    // Reset the store state before each test
    const { result } = renderHook(() => useListingStore());
    act(() => {
      result.current.clearCurrentListing();
    });
    jest.clearAllMocks();
  });

  const mockListing = {
    id: '1',
    title: 'Test Listing',
    description: 'Test description',
    price: 50,
    condition: 'NEW' as const,
    campusLocation: 'Glasnevin',
    images: [],
    categoryId: 'cat-1',
    userId: 'user-1',
    status: 'ACTIVE' as const,
    seller: { id: 'user-1', fullName: 'Test User', reputationScore: 5 },
    category: { id: 'cat-1', name: 'Electronics' },
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const { result } = renderHook(() => useListingStore());
      
      expect(result.current.listings).toEqual([]);
      expect(result.current.currentListing).toBeNull();
      expect(result.current.myListings).toEqual([]);
      expect(result.current.pagination).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('fetchListings', () => {
    it('should fetch listings successfully', async () => {
      const mockResponse = {
        success: true,
        data: [mockListing],
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };

      mockListingAPI.getListings.mockResolvedValue(mockResponse);

      const { result } = renderHook(() => useListingStore());

      await act(async () => {
        await result.current.fetchListings();
      });

      expect(mockListingAPI.getListings).toHaveBeenCalled();
      expect(result.current.listings).toEqual([mockListing]);
      expect(result.current.pagination).toEqual(mockResponse.pagination);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('fetchListingById', () => {
    it('should fetch listing by id successfully', async () => {
      mockListingAPI.getListingById.mockResolvedValue(mockListing);

      const { result } = renderHook(() => useListingStore());

      await act(async () => {
        await result.current.fetchListingById('1');
      });

      expect(mockListingAPI.getListingById).toHaveBeenCalledWith('1');
      expect(result.current.currentListing).toEqual(mockListing);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('createListing', () => {
    it('should create listing successfully', async () => {
      const createData = {
        title: 'New Listing',
        description: 'New description',
        price: 100,
        condition: 'NEW' as const,
        campusLocation: 'Glasnevin',
        categoryId: 'cat-1',
        images: [],
      };

      mockListingAPI.createListing.mockResolvedValue(mockListing);

      const { result } = renderHook(() => useListingStore());

      let createdListing;
      await act(async () => {
        createdListing = await result.current.createListing(createData);
      });

      expect(mockListingAPI.createListing).toHaveBeenCalledWith(createData);
      expect(createdListing).toEqual(mockListing);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('updateListing', () => {
    it('should update listing successfully', async () => {
      const updatedListing = { ...mockListing, title: 'Updated Title' };
      mockListingAPI.updateListing.mockResolvedValue(updatedListing);

      const { result } = renderHook(() => useListingStore());

      let updated;
      await act(async () => {
        updated = await result.current.updateListing('1', { title: 'Updated Title' });
      });

      expect(mockListingAPI.updateListing).toHaveBeenCalledWith('1', { title: 'Updated Title' });
      expect(updated).toEqual(updatedListing);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('deleteListing', () => {
    it('should delete listing successfully', async () => {
      mockListingAPI.deleteListing.mockResolvedValue(undefined);

      const { result } = renderHook(() => useListingStore());

      await act(async () => {
        await result.current.deleteListing('1');
      });

      expect(mockListingAPI.deleteListing).toHaveBeenCalledWith('1');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('clearCurrentListing', () => {
    it('should clear current listing', () => {
      const { result } = renderHook(() => useListingStore());

      act(() => {
        result.current.clearCurrentListing();
      });

      expect(result.current.currentListing).toBeNull();
    });
  });

  describe('clearError', () => {
    it('should clear error', () => {
      const { result } = renderHook(() => useListingStore());

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });
  });
});
