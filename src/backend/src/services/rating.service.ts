import prisma from '../config/database';

export interface CreateRatingInput {
  reservationId: string;
  raterId: string;
  ratedUserId: string;
  score: number;
  comment?: string;
}

export interface RatingWithDetails {
  id: string;
  score: number;
  comment: string | null;
  createdAt: Date;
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

class RatingService {
  async createRating(data: CreateRatingInput) {
    const { reservationId, raterId, ratedUserId, score, comment } = data;

    // Validate score range
    if (score < 1 || score > 5) {
      throw new Error('Rating score must be between 1 and 5');
    }

    // Verify reservation exists and user is part of it
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) {
      throw new Error('Reservation not found');
    }

    // Check if reservation is completed
    if (reservation.status !== 'COMPLETED') {
      throw new Error('You can only rate completed transactions');
    }

    // Check if user is buyer or seller in this reservation
    if (reservation.buyerId !== raterId && reservation.sellerId !== raterId) {
      throw new Error('You are not part of this reservation');
    }

    // Check if already rated
    const existingRating = await prisma.rating.findUnique({
      where: {
        reservationId_raterId: {
          reservationId,
          raterId,
        },
      },
    });

    if (existingRating) {
      throw new Error('You have already rated this transaction');
    }

    // Create rating
    const rating = await prisma.rating.create({
      data: {
        reservationId,
        raterId,
        ratedUserId,
        score,
        comment,
      },
      include: {
        rater: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        reservation: {
          include: {
            listing: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    });

    // Update reputation score of rated user
    await this.updateUserReputationScore(ratedUserId);

    return rating;
  }

  async getUserRatings(userId: string): Promise<RatingWithDetails[]> {
    const ratings = await prisma.rating.findMany({
      where: {
        ratedUserId: userId,
      },
      include: {
        rater: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        reservation: {
          include: {
            listing: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return ratings;
  }

  async getUserRatingStats(userId: string) {
    const ratings = await prisma.rating.findMany({
      where: {
        ratedUserId: userId,
      },
      select: {
        score: true,
      },
    });

    if (ratings.length === 0) {
      return {
        averageRating: 0,
        totalRatings: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }

    const totalScore = ratings.reduce((sum: number, r: { score: number }) => sum + r.score, 0);
    const averageRating = totalScore / ratings.length;

    const distribution = ratings.reduce(
      (acc: Record<number, number>, r: { score: number }) => {
        acc[r.score] = (acc[r.score] || 0) + 1;
        return acc;
      },
      {} as Record<number, number>
    );

    return {
      averageRating: Number(averageRating.toFixed(2)),
      totalRatings: ratings.length,
      distribution: {
        1: distribution[1] || 0,
        2: distribution[2] || 0,
        3: distribution[3] || 0,
        4: distribution[4] || 0,
        5: distribution[5] || 0,
      },
    };
  }

  private async updateUserReputationScore(userId: string) {
    const stats = await this.getUserRatingStats(userId);

    await prisma.user.update({
      where: { id: userId },
      data: {
        reputationScore: stats.averageRating,
      },
    });
  }

  async canUserRateReservation(userId: string, reservationId: string): Promise<boolean> {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        ratings: {
          where: {
            raterId: userId,
          },
        },
      },
    });

    if (!reservation) {
      return false;
    }

    // User must be buyer or seller
    const isParticipant = reservation.buyerId === userId || reservation.sellerId === userId;
    
    // User hasn't rated yet
    const hasNotRated = reservation.ratings.length === 0;

    // Reservation must be completed
    const isCompleted = reservation.status === 'COMPLETED';

    return isParticipant && hasNotRated && isCompleted;
  }
}

export default new RatingService();
