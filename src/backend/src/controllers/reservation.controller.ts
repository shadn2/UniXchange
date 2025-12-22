import { Request, Response } from 'express';
import reservationService from '../services/reservation.service';
import { reservationScheduler } from '../services/reservation-scheduler.service';

export const createReservation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chatId, offeredPrice } = req.body;
    const buyerId = req.user!.id;

    if (!chatId || offeredPrice === undefined) {
      res.status(400).json({ 
        success: false,
        error: 'Chat ID and offered price are required' 
      });
      return;
    }

    const reservation = await reservationService.createReservation({
      chatId,
      buyerId,
      offeredPrice: parseFloat(offeredPrice),
    });

    res.status(201).json({ success: true, data: reservation });
  } catch (error) {
    console.error('Create reservation error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create reservation' 
    });
  }
};

export const getReservationByChatId = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chatId } = req.params;
    const userId = req.user!.id;

    const reservation = await reservationService.getReservationByChatId(chatId, userId);

    res.json({ success: true, data: reservation });
  } catch (error) {
    console.error('Get reservation error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get reservation' 
    });
  }
};

export const acceptReservation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { meetingTime, meetingLocation } = req.body;
    const sellerId = req.user!.id;

    const reservation = await reservationService.acceptReservation(
      id,
      sellerId,
      {
        meetingTime: meetingTime ? new Date(meetingTime) : undefined,
        meetingLocation,
      }
    );

    res.json({ success: true, data: reservation });
  } catch (error) {
    console.error('Accept reservation error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to accept reservation' 
    });
  }
};

export const declineReservation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const sellerId = req.user!.id;

    const result = await reservationService.declineReservation(id, sellerId);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Decline reservation error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to decline reservation' 
    });
  }
};

export const markComplete = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const reservation = await reservationService.markComplete(id, userId);

    res.json({ success: true, data: reservation });
  } catch (error) {
    console.error('Mark complete error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark as complete' 
    });
  }
};

export const cancelReservation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const result = await reservationService.cancelReservation(id, userId);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Cancel reservation error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel reservation' 
    });
  }
};

export const updateMeetingDetails = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { meetingLocation, meetingTime } = req.body;
    const userId = req.user!.id;

    const reservation = await reservationService.updateMeetingDetails(
      id,
      userId,
      {
        meetingLocation,
        meetingTime: meetingTime ? new Date(meetingTime) : undefined,
      }
    );

    res.json({ success: true, data: reservation });
  } catch (error) {
    console.error('Update meeting details error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update meeting details' 
    });
  }
};

export const getUserReservations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { role } = req.query;

    const reservations = await reservationService.getUserReservations(
      userId, 
      role as 'buyer' | 'seller' | undefined
    );

    res.json({ success: true, data: reservations });
  } catch (error) {
    console.error('Get user reservations error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get reservations' 
    });
  }
};

export const getUpcomingReservations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const reservations = await reservationScheduler.getUpcomingReservations(userId);

    res.json({ success: true, data: reservations });
  } catch (error) {
    console.error('Get upcoming reservations error:', error);
    res.status(400).json({ 
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get upcoming reservations' 
    });
  }
};
