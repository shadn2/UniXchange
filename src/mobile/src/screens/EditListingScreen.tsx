import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Card,
  SegmentedButtons,
  ActivityIndicator,
  HelperText,
  Menu,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import { useListingStore } from '../store';
import categoryAPI, { Category } from '../api/category';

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
  const [imageUrl, setImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [loadingListing, setLoadingListing] = useState(true);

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
        setImageUrl(currentListing.images[0] || '');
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
    if (!imageUrl) {
      newErrors.imageUrl = 'Image URL is required';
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
      await updateListing(listingId, {
        title,
        description,
        price: Number(price),
        condition,
        status,
        categoryId,
        images: [imageUrl],
        campusLocation: campusLocation || undefined,
      });

      Alert.alert(
        'Success',
        'Your listing has been updated!',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('ListingDetails', { listingId });
            },
          },
        ]
      );
    } catch (err: any) {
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

          <TextInput
            label="Image URL *"
            value={imageUrl}
            onChangeText={setImageUrl}
            mode="outlined"
            style={styles.input}
            error={!!errors.imageUrl}
            placeholder="https://example.com/image.jpg"
          />
          <HelperText type="error" visible={!!errors.imageUrl}>
            {errors.imageUrl}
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
            mode="outlined"
            style={styles.input}
            placeholder="e.g., Library Building"
          />

          <Button
            mode="contained"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={isLoading}
            style={styles.submitButton}
          >
            Update Listing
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
  },
  loadingText: {
    marginTop: 10,
  },
  card: {
    margin: 16,
  },
  heading: {
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    marginBottom: 4,
  },
  label: {
    marginTop: 12,
    marginBottom: 8,
  },
  segmented: {
    marginBottom: 12,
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
  },
  cancelButton: {
    marginBottom: 8,
  },
});
