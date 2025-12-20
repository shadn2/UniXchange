import client from './client';

export interface Rating {
  id: string;
  score: number;
  comment: string | null;
  createdAt: string;
  rater: {
    id: string;
    fullName: string;
    profileImageUrl: string | null;
  };
  reservation: {
    id: string;
    listing: {
      id: string;
      title: string;
    };
  };
}

export interface RatingStats {
  averageRating: number;
  totalRatings: number;
  distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export interface CreateRatingData {
  reservationId: string;
  ratedUserId: string;
  score: number;
  comment?: string;
}

const ratingAPI = {
  async createRating(data: CreateRatingData): Promise<Rating> {
    const response = await client.post('/ratings', data);
    return response.data.data;
  },

  async getUserRatings(userId: string): Promise<{ ratings: Rating[]; stats: RatingStats }> {
    const response = await client.get(`/ratings/user/${userId}`);
    return response.data.data;
  },

  async getRatingStats(userId: string): Promise<RatingStats> {
    const response = await client.get(`/ratings/user/${userId}/stats`);
    return response.data.data;
  },

  async canRateReservation(reservationId: string): Promise<boolean> {
    const response = await client.get(`/ratings/reservation/${reservationId}/can-rate`);
    return response.data.data.canRate;
  },
};

export default ratingAPI;
