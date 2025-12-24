import prisma from '../config/database';
import notificationService from './notification.service';
import { getIO } from '../websocket/socket';

interface CreateReservationInput {
  chatId: string;
  buyerId: string;
  offeredPrice: number;
}

interface UpdateReservationInput {
  meetingTime?: Date;
  meetingLocation?: string;
}

class ReservationService {
  /**
   * Create a reservation request (by buyer)
   */
  async createReservation(data: CreateReservationInput) {
    const { chatId, buyerId, offeredPrice } = data;

    // Get chat to verify buyer and get listing/seller info
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        listing: true,
        reservation: true,
      },
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    if (chat.buyerId !== buyerId) {
      throw new Error('Only the buyer can create a reservation request');
    }

    if (chat.reservation) {
      throw new Error('A reservation already exists for this chat');
    }

    if (chat.listing.status !== 'ACTIVE') {
      throw new Error('This listing is no longer available');
    }

    // Create reservation
    const reservation = await prisma.reservation.create({
      data: {
        chatId,
        listingId: chat.listingId,
        buyerId,
        sellerId: chat.sellerId,
        offeredPrice,
        status: 'PENDING',
      },
      include: {
        buyer: {
          select: { id: true, fullName: true, profileImageUrl: true },
        },
        seller: {
          select: { id: true, fullName: true, profileImageUrl: true },
        },
        listing: {
          select: { id: true, title: true, price: true, images: true },
        },
      },
    });

    // Notify seller
    await notificationService.sendToUser(chat.sellerId, {
      title: 'New Reservation Request',
      body: `${reservation.buyer.fullName} wants to buy "${reservation.listing.title}" for €${offeredPrice}`,
      data: {
        type: 'reservation_request',
        chatId,
        reservationId: reservation.id,
      },
    });

    return reservation;
  }

  /**
   * Get reservation by chat ID
   */
  async getReservationByChatId(chatId: string, userId: string) {
    const reservation = await prisma.reservation.findUnique({
      where: { chatId },
      include: {
        buyer: {
          select: { id: true, fullName: true, profileImageUrl: true },
        },
        seller: {
          select: { id: true, fullName: true, profileImageUrl: true },
        },
        listing: {
          select: { id: true, title: true, price: true, images: true },
        },
        ratings: {
          select: { id: true, raterId: true },
        },
      },
    });

    if (!reservation) {
      return null;
    }

    // Verify user is part of this reservation
    if (reservation.buyerId !== userId && reservation.sellerId !== userId) {
      throw new Error('You are not part of this reservation');
    }

    return reservation;
  }

  /**
   * Accept reservation (by seller)
   */
  async acceptReservation(
    reservationId: string,
    sellerId: string,
    meetingDetails?: UpdateReservationInput
  ) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        listing: true,
        buyer: { select: { fullName: true } },
      },
    });

    if (!reservation) {
      throw new Error('Reservation not found');
    }

    if (reservation.sellerId !== sellerId) {
      throw new Error('Only the seller can accept this reservation');
    }

    if (reservation.status !== 'PENDING') {
      throw new Error('This reservation cannot be accepted');
    }

    // Update reservation status and optionally set meeting details
    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        status: 'ACCEPTED',
        meetingTime: meetingDetails?.meetingTime,
        meetingLocation: meetingDetails?.meetingLocation,
      },
      include: {
        buyer: { select: { id: true, fullName: true, profileImageUrl: true } },
        seller: { select: { id: true, fullName: true, profileImageUrl: true } },
        listing: { select: { id: true, title: true, price: true, images: true } },
      },
    });

    // Update listing status to RESERVED
    await prisma.listing.update({
      where: { id: reservation.listingId },
      data: { status: 'RESERVED' },
    });

    // Notify buyer
    await notificationService.sendToUser(reservation.buyerId, {
      title: 'Reservation Accepted! 🎉',
      body: `Your reservation for "${reservation.listing.title}" has been accepted`,
      data: {
        type: 'reservation_accepted',
        reservationId,
      },
    });

    // Emit socket event for real-time update
    try {
      const io = getIO();
      const chatId = reservation.chatId;
      io.to(`chat:${chatId}`).emit('reservation:updated', {
        ...updated,
        chatId,
      });
      io.to(`user:${reservation.buyerId}`).emit('reservation:updated', {
        ...updated,
        chatId,
      });
    } catch (socketErr) {
      console.error('Failed to emit reservation update:', socketErr);
    }

    return updated;
  }

  /**
   * Decline reservation (by seller)
   */
  async declineReservation(reservationId: string, sellerId: string) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        listing: true,
        buyer: { select: { fullName: true } },
      },
    });

    if (!reservation) {
      throw new Error('Reservation not found');
    }

    if (reservation.sellerId !== sellerId) {
      throw new Error('Only the seller can decline this reservation');
    }

    if (reservation.status !== 'PENDING') {
      throw new Error('This reservation cannot be declined');
    }

    // Delete the reservation
    await prisma.reservation.delete({
      where: { id: reservationId },
    });

    // Notify buyer
    await notificationService.sendToUser(reservation.buyerId, {
      title: 'Reservation Declined',
      body: `Your reservation for "${reservation.listing.title}" was not accepted`,
      data: {
        type: 'reservation_declined',
      },
    });

    return { success: true };
  }

  /**
   * Mark reservation as complete (by either party)
   */
  async markComplete(reservationId: string, userId: string) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        listing: true,
        buyer: { select: { id: true, fullName: true } },
        seller: { select: { id: true, fullName: true } },
      },
    });

    if (!reservation) {
      throw new Error('Reservation not found');
    }

    if (reservation.buyerId !== userId && reservation.sellerId !== userId) {
      throw new Error('You are not part of this reservation');
    }

    if (reservation.status !== 'ACCEPTED') {
      throw new Error('Only accepted reservations can be marked as complete');
    }

    // Update reservation status
    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: { status: 'COMPLETED' },
      include: {
        buyer: { select: { id: true, fullName: true, profileImageUrl: true } },
        seller: { select: { id: true, fullName: true, profileImageUrl: true } },
        listing: { select: { id: true, title: true, price: true, images: true } },
      },
    });

    // Update listing status to SOLD
    await prisma.listing.update({
      where: { id: reservation.listingId },
      data: { status: 'SOLD' },
    });

    // Notify the other party
    const otherUserId = userId === reservation.buyerId ? reservation.sellerId : reservation.buyerId;
    const currentUserName = userId === reservation.buyerId ? reservation.buyer.fullName : reservation.seller.fullName;
    
    await notificationService.sendToUser(otherUserId, {
      title: 'Transaction Complete! ⭐',
      body: `${currentUserName} marked the transaction for "${reservation.listing.title}" as complete. Leave a review!`,
      data: {
        type: 'reservation_completed',
        reservationId,
      },
    });

    // Emit socket event for real-time update
    try {
      const io = getIO();
      const chatId = reservation.chatId;
      io.to(`chat:${chatId}`).emit('reservation:updated', {
        ...updated,
        chatId,
      });
      // Also notify the other user directly
      io.to(`user:${otherUserId}`).emit('reservation:updated', {
        ...updated,
        chatId,
      });
    } catch (socketErr) {
      console.error('Failed to emit reservation update:', socketErr);
    }

    return updated;
  }

  /**
   * Cancel reservation (by either party before completion)
   */
  async cancelReservation(reservationId: string, userId: string) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        listing: true,
        buyer: { select: { id: true, fullName: true } },
        seller: { select: { id: true, fullName: true } },
      },
    });

    if (!reservation) {
      throw new Error('Reservation not found');
    }

    if (reservation.buyerId !== userId && reservation.sellerId !== userId) {
      throw new Error('You are not part of this reservation');
    }

    if (reservation.status === 'COMPLETED') {
      throw new Error('Completed reservations cannot be cancelled');
    }

    // Delete the cancelled reservation to allow buyer to make new offers
    await prisma.reservation.delete({
      where: { id: reservationId },
    });

    // Restore listing to active if it was reserved
    if (reservation.listing.status === 'RESERVED') {
      await prisma.listing.update({
        where: { id: reservation.listingId },
        data: { status: 'ACTIVE' },
      });
    }

    // Notify the other party
    const otherUserId = userId === reservation.buyerId ? reservation.sellerId : reservation.buyerId;
    const currentUserName = userId === reservation.buyerId ? reservation.buyer.fullName : reservation.seller.fullName;
    
    await notificationService.sendToUser(otherUserId, {
      title: 'Reservation Cancelled',
      body: `${currentUserName} cancelled the reservation for "${reservation.listing.title}"`,
      data: {
        type: 'reservation_cancelled',
      },
    });

    // Emit socket event to clear reservation on frontend
    try {
      const io = getIO();
      const chatId = reservation.chatId;
      io.to(`chat:${chatId}`).emit('reservation:cancelled', {
        chatId,
        reservationId,
      });
      io.to(`user:${otherUserId}`).emit('reservation:cancelled', {
        chatId,
        reservationId,
      });
    } catch (socketErr) {
      console.error('Failed to emit reservation cancelled:', socketErr);
    }

    return { success: true };
  }

  /**
   * Update meeting details (either party can update for accepted reservations)
   */
  async updateMeetingDetails(
    reservationId: string,
    userId: string,
    data: { meetingLocation?: string; meetingTime?: Date }
  ) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        listing: { select: { title: true } },
        buyer: { select: { id: true, fullName: true } },
        seller: { select: { id: true, fullName: true } },
      },
    });

    if (!reservation) {
      throw new Error('Reservation not found');
    }

    if (reservation.buyerId !== userId && reservation.sellerId !== userId) {
      throw new Error('You are not part of this reservation');
    }

    if (reservation.status !== 'ACCEPTED') {
      throw new Error('Meeting details can only be set for accepted reservations');
    }

    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        meetingLocation: data.meetingLocation,
        meetingTime: data.meetingTime,
      },
      include: {
        buyer: { select: { id: true, fullName: true, profileImageUrl: true } },
        seller: { select: { id: true, fullName: true, profileImageUrl: true } },
        listing: { select: { id: true, title: true, price: true, images: true } },
        ratings: { select: { id: true, raterId: true } },
      },
    });

    // Notify the other party
    const otherUserId = userId === reservation.buyerId ? reservation.sellerId : reservation.buyerId;
    const currentUserName = userId === reservation.buyerId ? reservation.buyer.fullName : reservation.seller.fullName;
    
    await notificationService.sendToUser(otherUserId, {
      title: 'Meeting Details Updated 📍',
      body: `${currentUserName} updated the meeting details for "${reservation.listing.title}"`,
      data: {
        type: 'meeting_updated',
        reservationId,
      },
    });

    // Emit socket event for real-time update
    try {
      const io = getIO();
      const chatId = reservation.chatId;
      io.to(`chat:${chatId}`).emit('reservation:updated', {
        ...updated,
        chatId,
      });
      io.to(`user:${otherUserId}`).emit('reservation:updated', {
        ...updated,
        chatId,
      });
    } catch (socketErr) {
      console.error('Failed to emit reservation update:', socketErr);
    }

    return updated;
  }

  /**
   * Get user's reservations
   */
  async getUserReservations(userId: string, role?: 'buyer' | 'seller') {
    const where: any = {};
    
    if (role === 'buyer') {
      where.buyerId = userId;
    } else if (role === 'seller') {
      where.sellerId = userId;
    } else {
      where.OR = [{ buyerId: userId }, { sellerId: userId }];
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        buyer: { select: { id: true, fullName: true, profileImageUrl: true } },
        seller: { select: { id: true, fullName: true, profileImageUrl: true } },
        listing: { select: { id: true, title: true, price: true, images: true } },
        ratings: { select: { id: true, raterId: true } },
        chat: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reservations;
  }
}

export default new ReservationService();
