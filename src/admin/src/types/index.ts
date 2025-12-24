export interface User {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "MODERATOR" | "STUDENT";
  bio?: string;
  profileImageUrl?: string;
  verified: boolean;
  reputationScore?: number;
  createdAt: string;
  _count?: {
    listings: number;
    reportsReceived: number;
  };
}

export interface Report {
  id: string;
  type: "USER" | "LISTING" | "MESSAGE";
  reason: string;
  description?: string;
  status: "PENDING" | "REVIEWING" | "RESOLVED" | "DISMISSED" | "ESCALATED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  riskScore: number;
  reporterId: string;
  reporter: User;
  reportedUserId?: string;
  reportedUser?: User;
  reportedListingId?: string;
  reportedListing?: Listing;
  assignedToId?: string;
  assignedTo?: User;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  moderationActions?: ModerationAction[];
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: string | number; // Decimal from Prisma
  condition: string;
  images: string[];
  status: "ACTIVE" | "SOLD" | "RESERVED" | "CLOSED";
  sellerId: string;
  seller: {
    id: string;
    email: string;
    fullName: string;
  };
  categoryId: string;
  category?: Category;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
}

export interface ModerationAction {
  id: string;
  actionType: "WARNING" | "CONTENT_REMOVAL" | "TEMPORARY_SUSPENSION" | "PERMANENT_BAN" | "ACCOUNT_RESTRICTION" | "LISTING_HIDE" | "LISTING_DELETE" | "MESSAGE_DELETE";
  reason: string;
  notes?: string;
  duration?: number;
  expiresAt?: string;
  targetUserId: string;
  targetUser: User;
  moderatorId: string;
  moderator: User;
  reportId?: string;
  report?: Report;
  createdAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalListings: number;
  activeListings: number;
  pendingReports: number;
  resolvedToday: number;
  newUsersToday: number;
  moderationActionsToday: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MeetingLocation {
  id: string;
  name: string;
  description?: string | null;
  address?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
