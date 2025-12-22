import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../config/database';
import { z } from 'zod';
import { generateAccessToken, generateRefreshToken } from '../utils';

// BCrypt salt rounds
const SALT_ROUNDS = 12;

// Validation schemas
const adminLoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

const createAdminSchema = z.object({
  email: z.string().email('Invalid email'),
  fullName: z.string().min(1, 'Name is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['ADMIN', 'MODERATOR']),
});

const updateRoleSchema = z.object({
  role: z.enum(['STUDENT', 'ADMIN', 'MODERATOR']),
});

class AdminController {
  /**
   * Admin login
   * POST /api/admin/login
   */
  async login(req: Request, res: Response) {
    try {
      const { email, password } = adminLoginSchema.parse(req.body);

      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials',
        });
      }

      // Check if user is admin or moderator
      if (user.role !== 'ADMIN' && user.role !== 'MODERATOR') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Admin or moderator role required.',
        });
      }

      // Verify password
      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials',
        });
      }

      // Generate tokens
      const accessToken = generateAccessToken(user.id, user.email);

      const { token: refreshToken, tokenId } = generateRefreshToken(user.id);

      // Store refresh token
      await prisma.refreshToken.create({
        data: {
          tokenId,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
            profileImageUrl: user.profileImageUrl,
          },
          accessToken,
          refreshToken,
        },
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Admin login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed',
        error: error.message,
      });
    }
  }

  /**
   * Get current admin user
   * GET /api/admin/me
   */
  async getMe(req: Request, res: Response) {
    try {
      const userId = req.user!.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          profileImageUrl: true,
          createdAt: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error: any) {
      console.error('Get admin me error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user info',
        error: error.message,
      });
    }
  }

  /**
   * Get all admin/moderator users
   * GET /api/admin/admins
   */
  async getAdmins(req: Request, res: Response) {
    try {
      const admins = await prisma.user.findMany({
        where: {
          role: { in: ['ADMIN', 'MODERATOR'] },
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          profileImageUrl: true,
          createdAt: true,
          _count: {
            select: {
              moderationActions: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        success: true,
        data: admins,
        count: admins.length,
      });
    } catch (error: any) {
      console.error('Get admins error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch admins',
        error: error.message,
      });
    }
  }

  /**
   * Create a new admin/moderator account
   * POST /api/admin/admins
   */
  async createAdmin(req: Request, res: Response) {
    try {
      // Only ADMIN can create new admins
      if (req.user!.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can create new admin accounts',
        });
      }

      const { email, fullName, password, role } = createAdminSchema.parse(req.body);

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists',
        });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      // Create admin user (pre-verified)
      const newAdmin = await prisma.user.create({
        data: {
          email,
          fullName,
          passwordHash,
          role,
          verified: true, // Admins are pre-verified
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          createdAt: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Admin account created successfully',
        data: newAdmin,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Create admin error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create admin account',
        error: error.message,
      });
    }
  }

  /**
   * Promote/demote a user to admin/moderator
   * PATCH /api/admin/admins/:userId/role
   */
  async updateUserRole(req: Request, res: Response) {
    try {
      // Only ADMIN can change roles
      if (req.user!.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can change user roles',
        });
      }

      const { userId } = req.params;
      const { role } = updateRoleSchema.parse(req.body);

      // Prevent self-demotion
      if (userId === req.user!.id && role !== 'ADMIN') {
        return res.status(400).json({
          success: false,
          message: 'You cannot demote yourself',
        });
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      // Update role
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { role },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
        },
      });

      res.json({
        success: true,
        message: `User role updated to ${role}`,
        data: updatedUser,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.issues,
        });
      }

      console.error('Update role error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update user role',
        error: error.message,
      });
    }
  }

  /**
   * Delete an admin/moderator account
   * DELETE /api/admin/admins/:userId
   */
  async deleteAdmin(req: Request, res: Response) {
    try {
      // Only ADMIN can delete accounts
      if (req.user!.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can delete admin accounts',
        });
      }

      const { userId } = req.params;

      // Prevent self-deletion
      if (userId === req.user!.id) {
        return res.status(400).json({
          success: false,
          message: 'You cannot delete your own account',
        });
      }

      // Check if user exists and is admin/moderator
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      if (user.role !== 'ADMIN' && user.role !== 'MODERATOR') {
        return res.status(400).json({
          success: false,
          message: 'User is not an admin or moderator',
        });
      }

      // Delete user
      await prisma.user.delete({
        where: { id: userId },
      });

      res.json({
        success: true,
        message: 'Admin account deleted successfully',
      });
    } catch (error: any) {
      console.error('Delete admin error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete admin account',
        error: error.message,
      });
    }
  }

  /**
   * Get all users with pagination and filtering
   * GET /api/admin/users
   */
  async getUsers(req: Request, res: Response) {
    try {
      const { search, role, page = '1', limit = '20' } = req.query;

      const where: any = {};

      if (search) {
        where.OR = [
          { email: { contains: search as string, mode: 'insensitive' } },
          { fullName: { contains: search as string, mode: 'insensitive' } },
        ];
      }

      if (role) {
        where.role = role as string;
      }

      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
      const take = parseInt(limit as string);

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take,
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            verified: true,
            profileImageUrl: true,
            reputationScore: true,
            createdAt: true,
            _count: {
              select: {
                listings: true,
                reportsReceived: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.count({ where }),
      ]);

      res.json({
        success: true,
        data: users,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error: any) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch users',
        error: error.message,
      });
    }
  }

  /**
   * Search users for promotion
   * GET /api/admin/users/search
   */
  async searchUsers(req: Request, res: Response) {
    try {
      const { q } = req.query;

      if (!q || (q as string).length < 2) {
        return res.json({
          success: true,
          data: [],
        });
      }

      const users = await prisma.user.findMany({
        where: {
          AND: [
            { role: 'STUDENT' }, // Only search non-admin users
            {
              OR: [
                { email: { contains: q as string, mode: 'insensitive' } },
                { fullName: { contains: q as string, mode: 'insensitive' } },
              ],
            },
          ],
        },
        take: 10,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          profileImageUrl: true,
        },
      });

      res.json({
        success: true,
        data: users,
      });
    } catch (error: any) {
      console.error('Search users error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search users',
        error: error.message,
      });
    }
  }

  /**
   * Get user by ID with details
   * GET /api/admin/users/:userId
   */
  async getUserById(req: Request, res: Response) {
    try {
      const { userId } = req.params;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          bio: true,
          role: true,
          verified: true,
          profileImageUrl: true,
          reputationScore: true,
          createdAt: true,
          _count: {
            select: {
              listings: true,
              buyerReservations: true,
              sellerReservations: true,
              reportsMade: true,
              reportsReceived: true,
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error: any) {
      console.error('Get user by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user',
        error: error.message,
      });
    }
  }

  /**
   * Get all listings with pagination and filtering
   * GET /api/admin/listings
   */
  async getListings(req: Request, res: Response) {
    try {
      const { search, status, page = '1', limit = '20' } = req.query;

      const where: any = {};

      if (search) {
        where.OR = [
          { title: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } },
        ];
      }

      if (status) {
        where.status = status as string;
      }

      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
      const take = parseInt(limit as string);

      const [listings, total] = await Promise.all([
        prisma.listing.findMany({
          where,
          skip,
          take,
          select: {
            id: true,
            title: true,
            description: true,
            price: true,
            status: true,
            images: true,
            createdAt: true,
            seller: {
              select: {
                id: true,
                email: true,
                fullName: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
            _count: {
              select: {
                reports: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.listing.count({ where }),
      ]);

      res.json({
        success: true,
        data: listings,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error: any) {
      console.error('Get listings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch listings',
        error: error.message,
      });
    }
  }

  /**
   * Update listing status (hide/restore)
   * PATCH /api/admin/listings/:listingId
   */
  async updateListing(req: Request, res: Response) {
    try {
      const { listingId } = req.params;
      const { status } = req.body;

      if (!['ACTIVE', 'CLOSED'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Must be ACTIVE or CLOSED',
        });
      }

      const listing = await prisma.listing.update({
        where: { id: listingId },
        data: { status },
        select: {
          id: true,
          title: true,
          status: true,
        },
      });

      res.json({
        success: true,
        message: `Listing ${status === 'ACTIVE' ? 'restored' : 'hidden'} successfully`,
        data: listing,
      });
    } catch (error: any) {
      console.error('Update listing error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update listing',
        error: error.message,
      });
    }
  }

  /**
   * Delete a listing
   * DELETE /api/admin/listings/:listingId
   */
  async deleteListing(req: Request, res: Response) {
    try {
      const { listingId } = req.params;

      await prisma.listing.delete({
        where: { id: listingId },
      });

      res.json({
        success: true,
        message: 'Listing deleted successfully',
      });
    } catch (error: any) {
      console.error('Delete listing error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete listing',
        error: error.message,
      });
    }
  }

  /**
   * Get dashboard statistics
   * GET /api/admin/stats/dashboard
   */
  async getDashboardStats(req: Request, res: Response) {
    try {
      const [
        totalUsers,
        totalListings,
        activeListings,
        totalReports,
        pendingReports,
        totalModerationActions,
        recentUsers,
        recentReports,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.listing.count(),
        prisma.listing.count({ where: { status: 'ACTIVE' } }),
        prisma.report.count(),
        prisma.report.count({ where: { status: 'PENDING' } }),
        prisma.moderationAction.count(),
        prisma.user.count({
          where: {
            createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        }),
        prisma.report.count({
          where: {
            createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        }),
      ]);

      res.json({
        success: true,
        data: {
          users: {
            total: totalUsers,
            recentSignups: recentUsers,
          },
          listings: {
            total: totalListings,
            active: activeListings,
          },
          reports: {
            total: totalReports,
            pending: pendingReports,
            recent: recentReports,
          },
          moderation: {
            totalActions: totalModerationActions,
          },
        },
      });
    } catch (error: any) {
      console.error('Get dashboard stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard stats',
        error: error.message,
      });
    }
  }

  /**
   * Get moderation actions history
   * GET /api/admin/moderation/actions
   */
  async getModerationActions(req: Request, res: Response) {
    try {
      const { page = '1', limit = '20', moderatorId, action } = req.query;

      const where: any = {};

      if (moderatorId) {
        where.moderatorId = moderatorId as string;
      }

      if (action) {
        where.action = action as string;
      }

      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
      const take = parseInt(limit as string);

      const [actions, total] = await Promise.all([
        prisma.moderationAction.findMany({
          where,
          skip,
          take,
          select: {
            id: true,
            action: true,
            reason: true,
            notes: true,
            createdAt: true,
            moderator: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
            report: {
              select: {
                id: true,
                reason: true,
              },
            },
            targetUserId: true,
            listingId: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.moderationAction.count({ where }),
      ]);

      res.json({
        success: true,
        data: actions,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      });
    } catch (error: any) {
      console.error('Get moderation actions error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch moderation actions',
        error: error.message,
      });
    }
  }

  /**
   * Get analytics data
   * GET /api/admin/stats/analytics
   */
  async getAnalytics(req: Request, res: Response) {
    try {
      const { period = '30' } = req.query;
      const days = parseInt(period as string);
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      // Get user growth data (using Prisma field mapping)
      const userGrowth = await prisma.$queryRaw<Array<{ date: Date; count: bigint }>>`
        SELECT DATE_TRUNC('day', "createdAt")::date as date, COUNT(*)::int as count
        FROM users
        WHERE "createdAt" >= ${startDate}
        GROUP BY DATE_TRUNC('day', "createdAt")
        ORDER BY date
      `;

      // Get listing growth data
      const listingGrowth = await prisma.$queryRaw<Array<{ date: Date; count: bigint }>>`
        SELECT DATE_TRUNC('day', "createdAt")::date as date, COUNT(*)::int as count
        FROM listings
        WHERE "createdAt" >= ${startDate}
        GROUP BY DATE_TRUNC('day', "createdAt")
        ORDER BY date
      `;

      // Get report trends
      const reportTrends = await prisma.$queryRaw<Array<{ date: Date; count: bigint }>>`
        SELECT DATE_TRUNC('day', "createdAt")::date as date, COUNT(*)::int as count
        FROM reports
        WHERE "createdAt" >= ${startDate}
        GROUP BY DATE_TRUNC('day', "createdAt")
        ORDER BY date
      `;

      // Get category distribution - filter out categories with no listings
      const categoryDistribution = await prisma.category.findMany({
        select: {
          name: true,
          _count: {
            select: { listings: true },
          },
        },
        where: {
          listings: {
            some: {},
          },
        },
      });

      // Get report types distribution
      const reportsByStatus = await prisma.report.groupBy({
        by: ['status'],
        _count: true,
      });

      res.json({
        success: true,
        data: {
          userGrowth: userGrowth.map((r) => ({
            date: r.date,
            count: Number(r.count),
          })),
          listingGrowth: listingGrowth.map((r) => ({
            date: r.date,
            count: Number(r.count),
          })),
          reportTrends: reportTrends.map((r) => ({
            date: r.date,
            count: Number(r.count),
          })),
          categoryDistribution: categoryDistribution.map((c) => ({
            name: c.name,
            count: c._count.listings,
          })),
          reportsByStatus: reportsByStatus.map((r) => ({
            status: r.status,
            count: r._count,
          })),
        },
      });
    } catch (error: any) {
      console.error('Get analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch analytics',
        error: error.message,
      });
    }
  }

  /**
   * Update admin settings
   * PUT /api/admin/settings
   */
  async updateSettings(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { fullName, email } = req.body;

      const updateData: any = {};
      if (fullName) updateData.fullName = fullName;
      if (email) updateData.email = email;

      const user = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
        },
      });

      res.json({
        success: true,
        message: 'Settings updated successfully',
        data: user,
      });
    } catch (error: any) {
      console.error('Update settings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update settings',
        error: error.message,
      });
    }
  }

  /**
   * Change admin password
   * PUT /api/admin/settings/password
   */
  async changePassword(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password and new password are required',
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters',
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      // Verify current password
      const validPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect',
        });
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

      await prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      });

      res.json({
        success: true,
        message: 'Password changed successfully',
      });
    } catch (error: any) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to change password',
        error: error.message,
      });
    }
  }
}

export default new AdminController();
