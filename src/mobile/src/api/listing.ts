import client from './client';

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  condition: 'NEW' | 'LIKE_NEW' | 'USED' | 'WORN';
  status: 'ACTIVE' | 'RESERVED' | 'SOLD' | 'CLOSED';
  images: string[];
  campusLocation?: string;
  createdAt: string;
  updatedAt: string;
  seller: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
    reputationScore: number;
    bio?: string;
  };
  category: {
    id: string;
    name: string;
    description?: string;
  };
}

export interface CreateListingData {
  title: string;
  description: string;
  price: number;
  condition: 'NEW' | 'LIKE_NEW' | 'USED' | 'WORN';
  categoryId: string;
  images: string[];
  campusLocation?: string;
}

export interface UpdateListingData {
  title?: string;
  description?: string;
  price?: number;
  condition?: 'NEW' | 'LIKE_NEW' | 'USED' | 'WORN';
  categoryId?: string;
  images?: string[];
  campusLocation?: string;
  status?: 'ACTIVE' | 'RESERVED' | 'SOLD' | 'CLOSED';
}

export interface ListingQueryParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: 'NEW' | 'LIKE_NEW' | 'USED' | 'WORN';
  status?: 'ACTIVE' | 'RESERVED' | 'SOLD' | 'CLOSED';
  search?: string;
  sellerId?: string;
}

export interface ListingsResponse {
  success: boolean;
  data: Listing[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Get all listings with optional filters
 */
export async function getListings(params?: ListingQueryParams): Promise<ListingsResponse> {
  const queryString = new URLSearchParams(
    Object.entries(params || {}).reduce((acc, [key, value]) => {
      if (value !== undefined) {
        acc[key] = String(value);
      }
      return acc;
    }, {} as Record<string, string>)
  ).toString();

  const url = `/listings${queryString ? `?${queryString}` : ''}`;
  const response = await client.get(url);
  return response.data;
}

/**
 * Get a single listing by ID
 */
export async function getListingById(id: string): Promise<Listing> {
  const response = await client.get(`/listings/${id}`);
  return response.data.data;
}

/**
 * Create a new listing (requires authentication)
 */
export async function createListing(data: CreateListingData): Promise<Listing> {
  const response = await client.post('/listings', data);
  return response.data.data;
}

/**
 * Update a listing (requires authentication & ownership)
 */
export async function updateListing(id: string, data: UpdateListingData): Promise<Listing> {
  const response = await client.put(`/listings/${id}`, data);
  return response.data.data;
}

/**
 * Delete a listing (requires authentication & ownership)
 */
export async function deleteListing(id: string): Promise<void> {
  await client.delete(`/listings/${id}`);
}

/**
 * Get current user's listings (requires authentication)
 */
export async function getMyListings(): Promise<Listing[]> {
  const response = await client.get('/listings/me/listings');
  return response.data.data;
}

const listingAPI = {
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
};

export default listingAPI;
