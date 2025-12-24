import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Alert, Platform, Dimensions } from 'react-native';
import {
  Text,
  Card,
  Button,
  Chip,
  ActivityIndicator,
  Avatar,
  Divider,
  IconButton,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import { useListingStore, useAuthStore, useMessageStore } from '../store';

type ListingDetailsScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'ListingDetails'>;
  route: RouteProp<MainStackParamList, 'ListingDetails'>;
};

export default function ListingDetailsScreen({
  navigation,
  route,
}: ListingDetailsScreenProps) {
  const { listingId } = route.params;
  const { currentListing, isLoading, fetchListingById, deleteListing } = useListingStore();
  const { createChat } = useMessageStore();
  const { user } = useAuthStore();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    loadListing();
  }, [listingId]);

  const loadListing = async () => {
    try {
      await fetchListingById(listingId);
    } catch (err) {
      Alert.alert('Error', 'Failed to load listing');
      navigation.goBack();
    }
  };

  const handleDelete = () => {
    console.log('Delete button pressed for listing:', listingId);
    
    // Use window.confirm for web compatibility
    const confirmDelete = window.confirm('Are you sure you want to delete this listing? This action cannot be undone.');
    
    if (confirmDelete) {
      console.log('Confirmed delete for listing:', listingId);
      deleteListing(listingId)
        .then(() => {
          console.log('Delete successful');
          alert('Listing deleted successfully');
          navigation.navigate('Listings');
        })
        .catch((err: any) => {
          console.error('Delete error:', err);
          alert(err.message || 'Failed to delete listing');
        });
    }
  };

  const handleContactSeller = async () => {
    try {
      const chat = await createChat(listingId);
      navigation.navigate('Chat', { chatId: chat.id });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to start conversation');
    }
  };

  if (isLoading || !currentListing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading listing...</Text>
      </View>
    );
  }

  const isOwner = user?.id === currentListing.seller.id;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Image Gallery */}
      {currentListing.images.length > 0 && (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: currentListing.images[currentImageIndex] }}
            style={styles.image}
            resizeMode="contain"
          />
          {currentListing.images.length > 1 && (
            <View style={styles.imageIndicators}>
              {currentListing.images.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.indicator,
                    index === currentImageIndex && styles.activeIndicator,
                  ]}
                />
              ))}
            </View>
          )}
          {currentListing.images.length > 1 && (
            <>
              {currentImageIndex > 0 && (
                <IconButton
                  icon="chevron-left"
                  size={30}
                  style={styles.prevButton}
                  onPress={() => setCurrentImageIndex(currentImageIndex - 1)}
                />
              )}
              {currentImageIndex < currentListing.images.length - 1 && (
                <IconButton
                  icon="chevron-right"
                  size={30}
                  style={styles.nextButton}
                  onPress={() => setCurrentImageIndex(currentImageIndex + 1)}
                />
              )}
            </>
          )}
        </View>
      )}

      <Card style={styles.card}>
        <Card.Content>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text variant="headlineMedium" style={styles.title}>
                {currentListing.title}
              </Text>
              <View style={styles.chips}>
                <Chip mode="outlined" compact style={styles.chip}>
                  {currentListing.condition.replace('_', ' ')}
                </Chip>
                <Chip
                  mode="outlined"
                  compact
                  style={[
                    styles.chip,
                    currentListing.status === 'ACTIVE' && styles.activeChip,
                  ]}
                >
                  {currentListing.status}
                </Chip>
              </View>
            </View>
            <Text variant="headlineLarge" style={styles.price}>
              €{Number(currentListing.price).toFixed(2)}
            </Text>
          </View>

          <Divider style={styles.divider} />

          {/* Description */}
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Description
          </Text>
          <Text variant="bodyLarge" style={styles.description}>
            {currentListing.description}
          </Text>

          {/* Location */}
          {currentListing.campusLocation && (
            <>
              <Divider style={styles.divider} />
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Location
              </Text>
              <Text variant="bodyLarge">📍 {currentListing.campusLocation}</Text>
            </>
          )}

          {/* Category */}
          <Divider style={styles.divider} />
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Category
          </Text>
          <Text variant="bodyLarge">{currentListing.category.name}</Text>
          {currentListing.category.description && (
            <Text variant="bodySmall" style={styles.categoryDescription}>
              {currentListing.category.description}
            </Text>
          )}
        </Card.Content>
      </Card>

      {/* Seller Info */}
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Seller Information
          </Text>
          <View style={styles.sellerInfo}>
            <Avatar.Text
              size={48}
              label={currentListing.seller.fullName.charAt(0).toUpperCase()}
            />
            <View style={styles.sellerDetails}>
              <Text variant="titleMedium">{currentListing.seller.fullName}</Text>
              <Text variant="bodySmall" style={styles.reputation}>
                ⭐ {currentListing.seller.reputationScore.toString()} reputation
              </Text>
            </View>
          </View>
          
          {currentListing.seller.bio && (
            <Text variant="bodyMedium" style={styles.sellerBio}>
              {currentListing.seller.bio}
            </Text>
          )}
        </Card.Content>
      </Card>

      {/* Actions */}
      <View style={styles.actions}>
        {isOwner ? (
          <>
            <Button
              mode="contained"
              icon="pencil"
              onPress={() => {
                navigation.navigate('EditListing', { listingId });
              }}
              style={styles.actionButton}
            >
              Edit Listing
            </Button>
            <Button
              mode="outlined"
              icon="delete"
              onPress={handleDelete}
              style={styles.actionButton}
              buttonColor="#fff"
              textColor="#d32f2f"
            >
              Delete Listing
            </Button>
          </>
        ) : (
          <Button
            mode="contained"
            icon="message"
            onPress={handleContactSeller}
            style={styles.actionButton}
          >
            Contact Seller
          </Button>
        )}
      </View>

      {/* Metadata */}
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="bodySmall" style={styles.metadata}>
            Listed on {new Date(currentListing.createdAt).toLocaleDateString()}
          </Text>
          {currentListing.updatedAt !== currentListing.createdAt && (
            <Text variant="bodySmall" style={styles.metadata}>
              Updated on {new Date(currentListing.updatedAt).toLocaleDateString()}
            </Text>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';
// On web, constrain content width for better appearance
const MAX_CONTENT_WIDTH = 600;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    paddingTop: 90,
    ...(isWeb && {
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      width: '100%',
    }),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    color: '#666',
  },
  imageContainer: {
    width: '100%',
    aspectRatio: isWeb ? 16/10 : 1,
    maxHeight: isWeb ? 300 : 400,
    backgroundColor: '#000',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: '#fff',
    width: 24,
  },
  prevButton: {
    position: 'absolute',
    left: 8,
    top: '50%',
    marginTop: -20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  nextButton: {
    position: 'absolute',
    right: 8,
    top: '50%',
    marginTop: -20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    marginRight: 8,
    marginBottom: 4,
  },
  activeChip: {
    backgroundColor: '#e8f5e9',
  },
  price: {
    color: '#2e7d32',
    fontWeight: 'bold',
    marginLeft: 16,
  },
  divider: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    lineHeight: 24,
  },
  categoryDescription: {
    color: '#666',
    marginTop: 4,
  },
  sellerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  sellerDetails: {
    marginLeft: 12,
    flex: 1,
  },
  reputation: {
    color: '#666',
    marginTop: 2,
  },
  sellerBio: {
    marginTop: 12,
    fontStyle: 'italic',
    color: '#666',
  },
  actions: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  actionButton: {
    marginBottom: 8,
  },
  metadata: {
    color: '#999',
    textAlign: 'center',
  },
});
