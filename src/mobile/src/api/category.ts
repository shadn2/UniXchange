import client from './client';

export interface Category {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

/**
 * Get all categories
 */
export async function getCategories(): Promise<Category[]> {
  const response = await client.get('/categories');
  return response.data.data;
}

const categoryAPI = {
  getCategories,
};

export default categoryAPI;
