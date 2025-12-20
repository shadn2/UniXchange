import { apiClient } from './index';
import { Platform } from 'react-native';

/**
 * Convert image URI to base64
 */
const uriToBase64 = async (uri: string): Promise<string> => {
  // For web, fetch the blob and convert
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1]; // Remove data:image/...;base64, prefix
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  
  // For native, use expo-file-system
  const FileSystem = require('expo-file-system');
  return await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
};

/**
 * Upload images to a listing using base64
 */
export const uploadListingImages = async (listingId: string, images: { uri: string; name: string; type: string }[]) => {
  // Convert images to base64
  const base64Images = await Promise.all(
    images.map(async (image) => {
      const base64 = await uriToBase64(image.uri);
      return {
        data: base64,
        name: image.name,
        type: image.type,
      };
    })
  );

  const response = await apiClient.post(`/listings/${listingId}/images`, {
    images: base64Images,
  });

  return response.data;
};

/**
 * Delete an image from a listing
 */
export const deleteListingImage = async (listingId: string, imageUrl: string) => {
  const response = await apiClient.delete(`/listings/${listingId}/images`, {
    data: { imageUrl },
  });

  return response.data;
};
