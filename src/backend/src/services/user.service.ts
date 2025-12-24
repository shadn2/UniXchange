import { prisma } from '../config/database';

/**
 * Get user by ID (public profile view)
 */
export const getUserById = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      bio: true,
      personality: true,
      profileImageUrl: true,
      reputationScore: true,
      verified: true,
      createdAt: true,
    },
  });
};

/**
 * Get current user profile (includes more details)
 */
export const getCurrentUserProfile = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      bio: true,
      personality: true,
      profileImageUrl: true,
      reputationScore: true,
      verified: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

/**
 * Update user profile
 */
export const updateUserProfile = async (
  userId: string,
  data: {
    fullName?: string;
    bio?: string;
    personality?: string;
    profileImageUrl?: string;
  }
) => {
  // Remove undefined values
  const updateData = Object.fromEntries(
    Object.entries(data).filter(([_, value]) => value !== undefined)
  );

  return prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      fullName: true,
      bio: true,
      personality: true,
      profileImageUrl: true,
      reputationScore: true,
      verified: true,
      updatedAt: true,
    },
  });
};

/**
 * Get user statistics (for profile display)
 */
export const getUserStats = async (userId: string) => {
  const [listingsCount, ratingsCount, avgRating, soldCount, unreadMessagesCount] = await Promise.all([
    prisma.listing.count({ where: { sellerId: userId } }),
    prisma.rating.count({ where: { ratedUserId: userId } }),
    prisma.rating.aggregate({
      where: { ratedUserId: userId },
      _avg: { score: true },
    }),
    // Count completed reservations where user was the seller
    prisma.reservation.count({ 
      where: { 
        sellerId: userId,
        status: 'COMPLETED'
      } 
    }),
    // Count unread messages
    prisma.message.count({
      where: {
        chat: {
          OR: [
            { buyerId: userId },
            { sellerId: userId }
          ]
        },
        senderId: { not: userId },
        read: false
      }
    })
  ]);

  return {
    listingsCount,
    ratingsCount,
    averageRating: avgRating._avg.score ? Number(avgRating._avg.score) : null,
    soldCount,
    unreadMessagesCount,
  };
};

/**
 * Update user's push notification token
 */
export const updatePushToken = async (userId: string, pushToken: string) => {
  return prisma.user.update({
    where: { id: userId },
    data: { pushToken },
  });
};
