import apiClient from './client';

export interface MeetingLocation {
  id: string;
  name: string;
  description?: string | null;
  address?: string | null;
}

/**
 * Get all active meeting locations
 */
export const getMeetingLocations = async (): Promise<MeetingLocation[]> => {
  const response = await apiClient.get('/meeting-locations');
  return response.data.data;
};
