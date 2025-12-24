import { Request, Response } from 'express';
import prisma from '../config/database';
import { z } from 'zod';

// Validation schemas
const createMeetingLocationSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  address: z.string().max(200).optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().optional().default(0),
});

const updateMeetingLocationSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  address: z.string().max(200).nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

const reorderSchema = z.object({
  locations: z.array(z.object({
    id: z.string().uuid(),
    sortOrder: z.number().int(),
  })),
});

class MeetingLocationController {
  /**
   * Get all active meeting locations (public)
   * GET /api/meeting-locations
   */
  async getActiveMeetingLocations(req: Request, res: Response) {
    try {
      const locations = await prisma.meetingLocation.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          description: true,
          address: true,
        },
      });

      res.json({
        success: true,
        data: locations,
      });
    } catch (error: any) {
      console.error('Get active meeting locations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch meeting locations',
        error: error.message,
      });
    }
  }

  /**
   * Get all meeting locations (admin only)
   * GET /api/meeting-locations/all
   */
  async getAllMeetingLocations(req: Request, res: Response) {
    try {
      const locations = await prisma.meetingLocation.findMany({
        orderBy: { sortOrder: 'asc' },
      });

      res.json({
        success: true,
        data: locations,
        count: locations.length,
      });
    } catch (error: any) {
      console.error('Get all meeting locations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch meeting locations',
        error: error.message,
      });
    }
  }

  /**
   * Get a single meeting location by ID (admin only)
   * GET /api/meeting-locations/:id
   */
  async getMeetingLocationById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const location = await prisma.meetingLocation.findUnique({
        where: { id },
      });

      if (!location) {
        return res.status(404).json({
          success: false,
          message: 'Meeting location not found',
        });
      }

      res.json({
        success: true,
        data: location,
      });
    } catch (error: any) {
      console.error('Get meeting location by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch meeting location',
        error: error.message,
      });
    }
  }

  /**
   * Create a new meeting location (admin only)
   * POST /api/meeting-locations
   */
  async createMeetingLocation(req: Request, res: Response) {
    try {
      const validatedData = createMeetingLocationSchema.parse(req.body);

      // Check for duplicate name
      const existing = await prisma.meetingLocation.findUnique({
        where: { name: validatedData.name },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'A meeting location with this name already exists',
        });
      }

      const location = await prisma.meetingLocation.create({
        data: validatedData,
      });

      res.status(201).json({
        success: true,
        message: 'Meeting location created successfully',
        data: location,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Create meeting location error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create meeting location',
        error: error.message,
      });
    }
  }

  /**
   * Update a meeting location (admin only)
   * PUT /api/meeting-locations/:id
   */
  async updateMeetingLocation(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = updateMeetingLocationSchema.parse(req.body);

      // Check if location exists
      const existing = await prisma.meetingLocation.findUnique({
        where: { id },
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Meeting location not found',
        });
      }

      // Check for duplicate name if name is being updated
      if (validatedData.name && validatedData.name !== existing.name) {
        const duplicate = await prisma.meetingLocation.findUnique({
          where: { name: validatedData.name },
        });

        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: 'A meeting location with this name already exists',
          });
        }
      }

      const location = await prisma.meetingLocation.update({
        where: { id },
        data: validatedData,
      });

      res.json({
        success: true,
        message: 'Meeting location updated successfully',
        data: location,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Update meeting location error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update meeting location',
        error: error.message,
      });
    }
  }

  /**
   * Delete a meeting location (admin only)
   * DELETE /api/meeting-locations/:id
   */
  async deleteMeetingLocation(req: Request, res: Response) {
    try {
      const { id } = req.params;

      // Check if location exists
      const existing = await prisma.meetingLocation.findUnique({
        where: { id },
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Meeting location not found',
        });
      }

      await prisma.meetingLocation.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Meeting location deleted successfully',
      });
    } catch (error: any) {
      console.error('Delete meeting location error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete meeting location',
        error: error.message,
      });
    }
  }

  /**
   * Reorder meeting locations (admin only)
   * PATCH /api/meeting-locations/reorder
   */
  async reorderMeetingLocations(req: Request, res: Response) {
    try {
      const { locations } = reorderSchema.parse(req.body);

      // Update sort orders in a transaction
      await prisma.$transaction(
        locations.map(({ id, sortOrder }) =>
          prisma.meetingLocation.update({
            where: { id },
            data: { sortOrder },
          })
        )
      );

      res.json({
        success: true,
        message: 'Meeting locations reordered successfully',
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Reorder meeting locations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to reorder meeting locations',
        error: error.message,
      });
    }
  }
}

export default new MeetingLocationController();
