import { create } from 'zustand';
import listingAPI, { Listing, CreateListingData, UpdateListingData, ListingQueryParams } from '../api/listing';

interface ListingState {
  listings: Listing[];
  currentListing: Listing | null;
  myListings: Listing[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchListings: (params?: ListingQueryParams) => Promise<void>;
  fetchListingById: (id: string) => Promise<void>;
  fetchMyListings: () => Promise<void>;
  createListing: (data: CreateListingData) => Promise<Listing>;
  updateListing: (id: string, data: UpdateListingData) => Promise<Listing>;
  deleteListing: (id: string) => Promise<void>;
  clearCurrentListing: () => void;
  clearError: () => void;
}

export const useListingStore = create<ListingState>((set, get) => ({
  listings: [],
  currentListing: null,
  myListings: [],
  pagination: null,
  isLoading: false,
  error: null,

  fetchListings: async (params?: ListingQueryParams) => {
    set({ isLoading: true, error: null });
    try {
      const response = await listingAPI.getListings(params);
      set({
        listings: response.data,
        pagination: response.pagination,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to fetch listings',
        isLoading: false,
      });
      throw error;
    }
  },

  fetchListingById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const listing = await listingAPI.getListingById(id);
      set({
        currentListing: listing,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to fetch listing',
        isLoading: false,
      });
      throw error;
    }
  },

  fetchMyListings: async () => {
    set({ isLoading: true, error: null });
    try {
      const listings = await listingAPI.getMyListings();
      set({
        myListings: listings,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to fetch your listings',
        isLoading: false,
      });
      throw error;
    }
  },

  createListing: async (data: CreateListingData) => {
    set({ isLoading: true, error: null });
    try {
      const listing = await listingAPI.createListing(data);
      set((state) => ({
        myListings: [listing, ...state.myListings],
        isLoading: false,
      }));
      return listing;
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to create listing',
        isLoading: false,
      });
      throw error;
    }
  },

  updateListing: async (id: string, data: UpdateListingData) => {
    set({ isLoading: true, error: null });
    try {
      const listing = await listingAPI.updateListing(id, data);
      set((state) => ({
        myListings: state.myListings.map((l) => (l.id === id ? listing : l)),
        currentListing: state.currentListing?.id === id ? listing : state.currentListing,
        isLoading: false,
      }));
      return listing;
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to update listing',
        isLoading: false,
      });
      throw error;
    }
  },

  deleteListing: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await listingAPI.deleteListing(id);
      set((state) => ({
        myListings: state.myListings.filter((l) => l.id !== id),
        listings: state.listings.filter((l) => l.id !== id),
        isLoading: false,
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Failed to delete listing',
        isLoading: false,
      });
      throw error;
    }
  },

  clearCurrentListing: () => set({ currentListing: null }),
  clearError: () => set({ error: null }),
}));
