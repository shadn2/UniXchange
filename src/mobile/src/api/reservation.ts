import api from './client';

export interface Reservation {
  id: string;
  offeredPrice: string;
  meetingTime?: string;
  meetingLocation?: string;
  status: 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
  chatId: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  buyer?: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
  seller?: {
    id: string;
    fullName: string;
    profileImageUrl?: string;
  };
  listing?: {
    id: string;
    title: string;
    price: string;
    images: string[];
  };
  ratings?: {
    id: string;
    raterId: string;
  }[];
  chat?: {
    id: string;
  };
}

interface CreateReservationInput {
  chatId: string;
  offeredPrice: number;
}

interface AcceptReservationInput {
  meetingTime?: string;
  meetingLocation?: string;
}

// Create a reservation request
export const createReservation = async (data: CreateReservationInput): Promise<Reservation> => {
  const response = await api.post<{ success: boolean; data: Reservation }>('/reservations', data);
  return response.data.data;
};

// Get reservation by chat ID
export const getReservationByChatId = async (chatId: string): Promise<Reservation | null> => {
  const response = await api.get<{ success: boolean; data: Reservation | null }>(`/reservations/chat/${chatId}`);
  return response.data.data;
};

// Get user's reservations
export const getUserReservations = async (role?: 'buyer' | 'seller'): Promise<Reservation[]> => {
  const params = role ? { role } : {};
  const response = await api.get<{ success: boolean; data: Reservation[] }>('/reservations/my', { params });
  return response.data.data;
};

// Accept reservation
export const acceptReservation = async (
  reservationId: string,
  data?: AcceptReservationInput
): Promise<Reservation> => {
  const response = await api.patch<{ success: boolean; data: Reservation }>(
    `/reservations/${reservationId}/accept`,
    data || {}
  );
  return response.data.data;
};

// Decline reservation
export const declineReservation = async (reservationId: string): Promise<{ success: boolean }> => {
  const response = await api.patch<{ success: boolean; data: { success: boolean } }>(
    `/reservations/${reservationId}/decline`
  );
  return response.data.data;
};

// Mark reservation as complete
export const markComplete = async (reservationId: string): Promise<Reservation> => {
  const response = await api.patch<{ success: boolean; data: Reservation }>(
    `/reservations/${reservationId}/complete`
  );
  return response.data.data;
};

// Cancel reservation
export const cancelReservation = async (reservationId: string): Promise<{ success: boolean }> => {
  const response = await api.patch<{ success: boolean; data: { success: boolean } }>(
    `/reservations/${reservationId}/cancel`
  );
  return response.data.data;
};

// Update meeting details (location/time)
export const updateMeetingDetails = async (
  reservationId: string,
  data: { meetingLocation?: string; meetingTime?: string }
): Promise<Reservation> => {
  const response = await api.patch<{ success: boolean; data: Reservation }>(
    `/reservations/${reservationId}/meeting`,
    data
  );
  return response.data.data;
};
