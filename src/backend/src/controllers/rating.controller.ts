import { Request, Response } from 'express';
import ratingService from '../services/rating.service';

export const createRating = async (req: Request, res: Response) => {
  try {
    const { reservationId, ratedUserId, score, comment } = req.body;
    const raterId = req.user!.id;

    if (!reservationId || !ratedUserId || !score) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: reservationId, ratedUserId, score',
      });
    }

    const rating = await ratingService.createRating({
      reservationId,
      raterId,
      ratedUserId,
      score,
      comment,
    });

    res.status(201).json({
      success: true,
      data: rating,
    });
  } catch (error: any) {
    console.error('Create rating error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to create rating',
    });
  }
};

export const getUserRatings = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const ratings = await ratingService.getUserRatings(userId);
    const stats = await ratingService.getUserRatingStats(userId);

    res.json({
      success: true,
      data: {
        ratings,
        stats,
      },
    });
  } catch (error: any) {
    console.error('Get user ratings error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch ratings',
    });
  }
};

export const getRatingStats = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const stats = await ratingService.getUserRatingStats(userId);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('Get rating stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch rating stats',
    });
  }
};

export const canRateReservation = async (req: Request, res: Response) => {
  try {
    const { reservationId } = req.params;
    const userId = req.user!.id;

    const canRate = await ratingService.canUserRateReservation(userId, reservationId);

    res.json({
      success: true,
      data: { canRate },
    });
  } catch (error: any) {
    console.error('Check can rate error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to check rating eligibility',
    });
  }
};
