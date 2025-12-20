import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image, TouchableOpacity, Platform } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Card,
  SegmentedButtons,
  ActivityIndicator,
  HelperText,
  Menu,
  IconButton,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import { useListingStore } from '../store';
import categoryAPI, { Category } from '../api/category';
import * as ImagePicker from 'expo-image-picker';
import { uploadListingImages } from '../api/images';
import apiClient from '../api/client';

type EditListingScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'EditListing'>;
  route: RouteProp<MainStackParamList, 'EditListing'>;
};

export default function EditListingScreen({ navigation, route }: EditListingScreenProps) {
  const { listingId } = route.params;
  const { currentListing, updateListing, isLoading, fetchListingById } = useListingStore();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<'NEW' | 'LIKE_NEW' | 'USED' | 'WORN'>('USED');
  const [status, setStatus] = useState<'ACTIVE' | 'RESERVED' | 'SOLD' | 'CLOSED'>('ACTIVE');
  const [campusLocation, setCampusLocation] = useState('');
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<string[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [loadingListing, setLoadingListing] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadCategories();
    loadListing();
  }, [listingId]);

  const loadListing = async () => {
    try {
      await fetchListingById(listingId);
      if (currentListing) {
        setTitle(currentListing.title);
        setDescription(currentListing.description);
        setPrice(currentListing.price.toString());
        setCondition(currentListing.condition);
        setStatus(currentListing.status);
        setCampusLocation(currentListing.campusLocation || '');
        setExistingImages(currentListing.images || []);
        setCategoryId(currentListing.category.id);
      }
      setLoadingListing(false);
    } catch (err) {
      Alert.alert('Error', 'Failed to load listing');
      navigation.goBack();
    }
  };

  const loadCategories = async () => {
    try {
      const data = await categoryAPI.getCategories();
      setCategories(data);
      setLoadingCategories(false);
    } catch (err) {
      console.error('Failed to load categories:', err);
      Alert.alert('Error', 'Failed to load categories. Please try again.');
      setLoadingCategories(false);
    }
  };

  const selectedCategory = categories.find((c) => c.id === categoryId);

  const totalImages = existingImages.length + newImages.length;
  const maxImages = 5;

  const pickImages = async () => {
    if (totalImages >= maxImages) {
      Alert.alert('Limit Reached', `You can only have ${maxImages} images per listing.`);
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant permission to access your photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: maxImages - totalImages,
    });

    if (!result.canceled && result.assets) {
      const newImageUris = result.assets.map(asset => asset.uri);
      setNewImages(prev => [...prev, ...newImageUris].slice(0, maxImages - existingImages.length));
      setErrors(prev => ({ ...prev, images: '' }));
    }
  };

  const removeExistingImage = (imageUrl: string) => {
    setExistingImages(prev => prev.filter(img => img !== imageUrl));
    setImagesToDelete(prev => [...prev, imageUrl]);
  };

  const removeNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title || title.length < 3) {
      newErrors.title = 'Title must be at least 3 characters';
    }
    if (!description || description.length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }
    if (!price || isNaN(Number(price)) || Number(price) < 0) {
      newErrors.price = 'Please enter a valid price';
    }
    if (existingImages.length + newImages.length === 0) {
      newErrors.images = 'Please add at least one image';
    }
    if (!categoryId) {
      newErrors.categoryId = 'Please select a category';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    try {
      setUploading(true);

      // Delete images that were removed
      for (const imageUrl of imagesToDelete) {
        try {
          await apiClient.delete(`/listings/${listingId}/images`, {
            data: { imageUrl },
          });
        } catch (err) {
          console.error('Failed to delete image:', err);
        }
      }

      // Update listing with existing images (minus deleted ones)
      await updateListing(listingId, {
        title,
        description,
        price: Number(price),
        condition,
        status,
        categoryId,
        images: existingImages, // Only keep existing images not marked for deletion
        campusLocation: campusLocation || undefined,
      });

      // Upload new images
      if (newImages.length > 0) {
        try {
          const imageFiles = newImages.map((uri, index) => ({
            uri,
            name: `listing_${Date.now()}_${index}.jpg`,
            type: 'image/jpeg',
          }));

          await uploadListingImages(listingId, imageFiles);
        } catch (uploadErr: any) {
          console.error('Image upload error:', uploadErr);
          Alert.alert('Warning', 'Listing updated but new images failed to upload.');
        }
      }

      setUploading(false);
      navigation.navigate('ListingDetails', { listingId });
      setTimeout(() => {
        Alert.alert('Success', 'Your listing has been updated!');
      }, 300);
    } catch (err: any) {
      setUploading(false);
      Alert.alert('Error', err.message || 'Failed to update listing');
    }
  };

  if (loadingListing || loadingCategories) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="headlineSmall" style={styles.heading}>
            Edit Listing
          </Text>

          <TextInput
            label="Title *"
            value={title}
            onChangeText={setTitle}
            mode="flat"
            style={styles.input}
            textColor="#000"
            underlineColor="#ccc"
            activeUnderlineColor="#6200ee"
            theme={{ colors: { onSurfaceVariant: '#6200ee' } }}
            error={!!errors.title}
            placeholder="e.g., iPhone 13 Pro Max"
          />
          <HelperText type="error" visible={!!errors.title}>
            {errors.title}
          </HelperText>

          <TextInput
            label="Description *"
            value={description}
            onChangeText={setDescription}
            mode="flat"
            multiline
            numberOfLines={4}
            style={styles.input}
            textColor="#000"
            underlineColor="#ccc"
            activeUnderlineColor="#6200ee"
            theme={{ colors: { onSurfaceVariant: '#6200ee' } }}
            error={!!errors.description}
            placeholder="Describe your item in detail..."
          />
          <HelperText type="error" visible={!!errors.description}>
            {errors.description}
          </HelperText>

          <TextInput
            label="Price (€) *"
            value={price}
            onChangeText={setPrice}
            mode="flat"
            keyboardType="decimal-pad"
            style={styles.input}
            textColor="#000"
            underlineColor="#ccc"
            activeUnderlineColor="#6200ee"
            theme={{ colors: { onSurfaceVariant: '#6200ee' } }}
            error={!!errors.price}
            placeholder="0.00"
          />
          <HelperText type="error" visible={!!errors.price}>
            {errors.price}
          </HelperText>

          <Text variant="labelLarge" style={styles.label}>
            Condition *
          </Text>
          <SegmentedButtons
            value={condition}
            onValueChange={(value) => setCondition(value as any)}
            buttons={[
              { value: 'NEW', label: 'New' },
              { value: 'LIKE_NEW', label: 'Like New' },
              { value: 'USED', label: 'Used' },
              { value: 'WORN', label: 'Worn' },
            ]}
            style={styles.segmented}
          />

          <Text variant="labelLarge" style={styles.label}>
            Status *
          </Text>
          <SegmentedButtons
            value={status}
            onValueChange={(value) => setStatus(value as any)}
            buttons={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'RESERVED', label: 'Reserved' },
              { value: 'SOLD', label: 'Sold' },
              { value: 'CLOSED', label: 'Closed' },
            ]}
            style={styles.segmented}
          />

          <Text variant="labelLarge" style={styles.label}>
            Images * ({existingImages.length + newImages.length}/{maxImages})
          </Text>
          
          {/* Existing Images */}
          {existingImages.length > 0 && (
            <View style={styles.imageSection}>
              <Text variant="labelSmall" style={styles.imageSectionLabel}>Current Images</Text>
              <View style={styles.imageGrid}>
                {existingImages.map((uri, index) => (
                  <View key={`existing-${index}`} style={styles.imageContainer}>
                    <Image source={{ uri }} style={styles.imagePreview} />
                    <IconButton
                      icon="close-circle"
                      size={20}
                      iconColor="#ffffffff"
                      style={styles.removeImageButton}
                      onPress={() => removeExistingImage(uri)}
                    />
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* New Images */}
          {newImages.length > 0 && (
            <View style={styles.imageSection}>
              <Text variant="labelSmall" style={styles.imageSectionLabel}>New Images</Text>
              <View style={styles.imageGrid}>
                {newImages.map((uri, index) => (
                  <View key={`new-${index}`} style={styles.imageContainer}>
                    <Image source={{ uri }} style={styles.imagePreview} />
                    <IconButton
                      icon="close-circle"
                      size={20}
                      iconColor="#ffffffff"
                      style={styles.removeImageButton}
                      onPress={() => removeNewImage(index)}
                    />
                  </View>
                ))}
              </View>
            </View>
          )}

          <Button
            mode="outlined"
            onPress={pickImages}
            icon="image-plus"
            style={styles.addImageButton}
            disabled={totalImages >= maxImages}
          >
            {totalImages === 0 ? 'Add Images' : 'Add More Images'}
          </Button>
          <HelperText type="error" visible={!!errors.images}>
            {errors.images}
          </HelperText>

          <Text variant="labelLarge" style={styles.label}>
            Category *
          </Text>
          <Menu
            visible={categoryMenuVisible}
            onDismiss={() => setCategoryMenuVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setCategoryMenuVisible(true)}
                style={styles.categoryButton}
                contentStyle={styles.categoryButtonContent}
              >
                {selectedCategory ? selectedCategory.name : 'Select a category'}
              </Button>
            }
          >
            {categories.map((category) => (
              <Menu.Item
                key={category.id}
                onPress={() => {
                  setCategoryId(category.id);
                  setCategoryMenuVisible(false);
                }}
                title={category.name}
              />
            ))}
          </Menu>
          {selectedCategory && (
            <HelperText type="info" visible={true}>
              {selectedCategory.description}
            </HelperText>
          )}
          <HelperText type="error" visible={!!errors.categoryId}>
            {errors.categoryId}
          </HelperText>

          <TextInput
            label="Campus Location (Optional)"
            value={campusLocation}
            onChangeText={setCampusLocation}
            mode="flat"
            style={styles.input}
            textColor="#000"
            underlineColor="#ccc"
            activeUnderlineColor="#6200ee"
            theme={{ colors: { onSurfaceVariant: '#6200ee' } }}
            placeholder="e.g., Library Building"
          />

          <Button
            mode="contained"
            onPress={handleSubmit}
            loading={isLoading || uploading}
            disabled={isLoading || uploading}
            style={styles.submitButton}
          >
            {uploading ? 'Uploading Images...' : 'Update Listing'}
          </Button>

          <Button
            mode="outlined"
            onPress={() => navigation.goBack()}
            disabled={isLoading}
            style={styles.cancelButton}
          >
            Cancel
          </Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  card: {
    margin: 16,
    elevation: 4,
    borderRadius: 12,
  },
  heading: {
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  input: {
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  label: {
    marginTop: 12,
    marginBottom: 8,
    fontWeight: '600',
    color: '#000',
  },
  segmented: {
    marginBottom: 12,
  },
  imageSection: {
    marginBottom: 12,
  },
  imageSectionLabel: {
    color: '#6200ee',
    marginBottom: 8,
    fontWeight: '500',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  imageContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    margin: 0,
  },
  addImageButton: {
    marginTop: 8,
    marginBottom: 4,
  },
  categoryButton: {
    marginBottom: 4,
    justifyContent: 'flex-start',
  },
  categoryButtonContent: {
    justifyContent: 'flex-start',
  },
  submitButton: {
    marginTop: 24,
    marginBottom: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cancelButton: {
    marginBottom: 8,
    borderRadius: 8,
  },
});
