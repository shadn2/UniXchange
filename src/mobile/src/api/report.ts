import api from './client';

export interface Report {
  id: string;
  reason: string;
  description?: string;
  status: 'PENDING' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

export interface CreateReportData {
  reason: string;
  description?: string;
  reportedUserId?: string;
  listingId?: string;
}

/**
 * Report a user
 */
export const reportUser = async (userId: string, reason: string, description?: string): Promise<Report> => {
  const response = await api.post<{ success: boolean; data: Report }>('/reports', {
    reportedUserId: userId,
    reason,
    description,
  });
  return response.data.data;
};

/**
 * Report a listing
 */
export const reportListing = async (listingId: string, reason: string, description?: string): Promise<Report> => {
  const response = await api.post<{ success: boolean; data: Report }>('/reports', {
    listingId,
    reason,
    description,
  });
  return response.data.data;
};

/**
 * Get user's reports
 */
export const getMyReports = async (): Promise<Report[]> => {
  const response = await api.get<{ success: boolean; data: Report[] }>('/reports/my-reports');
  return response.data.data;
};

export default {
  reportUser,
  reportListing,
  getMyReports,
};
