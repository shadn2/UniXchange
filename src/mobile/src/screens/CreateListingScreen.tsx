import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image, TouchableOpacity } from 'react-native';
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
import { MainStackParamList } from '../navigation/types';
import { useListingStore } from '../store';
import categoryAPI, { Category } from '../api/category';
import * as ImagePicker from 'expo-image-picker';
import { uploadListingImages } from '../api/images';

type CreateListingScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'CreateListing'>;
};

export default function CreateListingScreen({ navigation }: CreateListingScreenProps) {
  const { createListing, isLoading } = useListingStore();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<'NEW' | 'LIKE_NEW' | 'USED' | 'WORN'>('USED');
  const [campusLocation, setCampusLocation] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadCategories();
  }, []);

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
  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant permission to access your photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 5,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets.map(asset => asset.uri);
      setSelectedImages(prev => [...prev, ...newImages].slice(0, 5)); // Max 5 images
      setErrors(prev => ({ ...prev, images: '' }));
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    console.log('Validating form...');
    console.log('Title:', title, 'Description:', description.length, 'Price:', price, 'CategoryId:', categoryId, 'Images:', selectedImages.length);

    if (!title || title.length < 3) {
      newErrors.title = 'Title must be at least 3 characters';
    }
    if (!description || description.length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }
    if (!price || isNaN(Number(price)) || Number(price) < 0) {
      newErrors.price = 'Please enter a valid price';
    }
    if (selectedImages.length === 0) {
      newErrors.images = 'Please select at least one image';
    }
    if (!categoryId) {
      newErrors.categoryId = 'Please enter a category ID';
    }

    setErrors(newErrors);
    console.log('Validation errors:', newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    try {
      setUploading(true);

      // Create listing first without images
      const listing = await createListing({
        title,
        description,
        price: Number(price),
        condition,
        categoryId,
        images: [], // Will upload images separately
        campusLocation: campusLocation || undefined,
      });

      console.log('Created listing:', listing.id);

      // Upload images to the created listing
      if (selectedImages.length > 0) {
        try {
          const imageFiles = selectedImages.map((uri, index) => ({
            uri,
            name: `listing_${Date.now()}_${index}.jpg`,
            type: 'image/jpeg',
          }));

          console.log('Uploading images:', imageFiles.length);
          const uploadResult = await uploadListingImages(listing.id, imageFiles);
          console.log('Upload result:', uploadResult);
        } catch (uploadErr: any) {
          console.error('Image upload error:', uploadErr);
          Alert.alert('Warning', 'Listing created but images failed to upload. You can add images later.');
        }
      }

      setUploading(false);

      // Navigate immediately to Home
      navigation.navigate('Home');
      
      // Show success message after navigation
      setTimeout(() => {
        Alert.alert('Success', 'Your listing has been created!');
      }, 100);
    } catch (err: any) {
      setUploading(false);
      Alert.alert('Error', err.message || 'Failed to create listing');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="headlineSmall" style={styles.heading}>
            Create New Listing
          </Text>

          <TextInput
            label="Title *"
            value={title}
            onChangeText={setTitle}
            mode="outlined"
            style={styles.input}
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
            mode="outlined"
            multiline
            numberOfLines={4}
            style={styles.input}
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
            mode="outlined"
            keyboardType="decimal-pad"
            style={styles.input}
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
            Images * (Max 5)
          </Text>
          <View style={styles.imagesContainer}>
            {selectedImages.map((uri, index) => (
              <View key={index} style={styles.imageWrapper}>
                <Image source={{ uri }} style={styles.image} />
                <IconButton
                  icon="close-circle"
                  size={24}
                  iconColor="#fff"
                  style={styles.removeButton}
                  onPress={() => removeImage(index)}
                />
              </View>
            ))}
            {selectedImages.length < 5 && (
              <TouchableOpacity style={styles.addImageButton} onPress={pickImages}>
                <IconButton icon="camera-plus" size={40} iconColor="#6200ee" />
                <Text variant="labelSmall">Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
          <HelperText type="error" visible={!!errors.images}>
            {errors.images}
          </HelperText>

          <TextInput
            label="Campus Location"
            value={campusLocation}
            onChangeText={setCampusLocation}
            mode="outlined"
            style={styles.input}
            placeholder="e.g., DCU Glasnevin, Building X"
          />

          <Text variant="labelLarge" style={styles.label}>
            Category *
          </Text>
          {loadingCategories ? (
            <ActivityIndicator style={styles.categoryLoader} />
          ) : (
            <Menu
              visible={categoryMenuVisible}
              onDismiss={() => setCategoryMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setCategoryMenuVisible(true)}
                  style={[styles.categoryButton, !!errors.categoryId && styles.errorButton]}
                  contentStyle={styles.categoryButtonContent}
                  icon="chevron-down"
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
                    setErrors((prev) => ({ ...prev, categoryId: '' }));
                  }}
                  title={category.name}
                  leadingIcon={categoryId === category.id ? 'check' : undefined}
                />
              ))}
            </Menu>
          )}
          <HelperText type="error" visible={!!errors.categoryId}>
            {errors.categoryId}
          </HelperText>
          {selectedCategory?.description && (
            <HelperText type="info" visible>
              {selectedCategory.description}
            </HelperText>
          )}

          <Button
            mode="contained"
            onPress={handleSubmit}
            style={styles.submitButton}
            disabled={isLoading || uploading}
            loading={isLoading || uploading}
          >
            {uploading ? 'Uploading Images...' : 'Create Listing'}
          </Button>

          <Button
            mode="outlined"
            onPress={() => navigation.goBack()}
            style={styles.cancelButton}
            disabled={isLoading}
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
  card: {
    margin: 16,
  },
  heading: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  input: {
    marginBottom: 4,
  },
  label: {
    marginTop: 12,
    marginBottom: 8,
  },
  segmented: {
    marginBottom: 16,
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  imageWrapper: {
    position: 'relative',
    marginRight: 8,
    marginBottom: 8,
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    margin: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  addImageButton: {
    width: 100,
    height: 100,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#6200ee',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryLoader: {
    marginVertical: 16,
  },
  categoryButton: {
    marginBottom: 4,
    justifyContent: 'flex-start',
  },
  categoryButtonContent: {
    justifyContent: 'space-between',
    flexDirection: 'row-reverse',
  },
  errorButton: {
    borderColor: '#B00020',
  },
  submitButton: {
    marginTop: 24,
    marginBottom: 12,
  },
  cancelButton: {
    marginBottom: 8,
  },
});
