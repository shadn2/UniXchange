import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Image, TouchableOpacity, Dimensions } from 'react-native';
import { Text, Searchbar, FAB, ActivityIndicator, Surface, Chip, IconButton } from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { useListingStore } from '../store';
import { Listing } from '../api/listing';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

type ListingsScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Listings'>;
};

const CONDITIONS = [
  { key: 'NEW', label: 'New' },
  { key: 'LIKE_NEW', label: 'Like New' },
  { key: 'USED', label: 'Used' },
  { key: 'WORN', label: 'Worn' },
] as const;

export default function ListingsScreen({ navigation }: ListingsScreenProps) {
  const { listings, isLoading, pagination, fetchListings, clearError } = useListingStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCondition, setSelectedCondition] = useState<'NEW' | 'LIKE_NEW' | 'USED' | 'WORN' | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadListings();
  }, []);

  const loadListings = async () => {
    try {
      await fetchListings({
        search: searchQuery || undefined,
        condition: selectedCondition || undefined,
        status: 'ACTIVE',
      });
    } catch (err) {
      console.error('Failed to load listings:', err);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadListings();
    setRefreshing(false);
  };

  const handleSearch = () => {
    loadListings();
  };

  const handleConditionFilter = (condition: 'NEW' | 'LIKE_NEW' | 'USED' | 'WORN') => {
    if (selectedCondition === condition) {
      setSelectedCondition(null);
    } else {
      setSelectedCondition(condition);
    }
  };

  useEffect(() => {
    loadListings();
  }, [selectedCondition]);

  const renderListingItem = ({ item, index }: { item: Listing; index: number }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => navigation.navigate('ListingDetails', { listingId: item.id })}
      style={[styles.cardContainer, index % 2 === 0 ? styles.cardLeft : styles.cardRight]}
    >
      <Surface style={styles.listingCard} elevation={2}>
        <View style={styles.imageContainer}>
          {item.images.length > 0 ? (
            <Image source={{ uri: item.images[0] }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.placeholderImage]}>
              <IconButton icon="image-off" size={32} iconColor="#ccc" />
            </View>
          )}
          <View style={styles.conditionBadge}>
            <Text style={styles.conditionText}>{item.condition.replace('_', ' ')}</Text>
          </View>
        </View>
        <View style={styles.cardContent}>
          <Text style={styles.price}>€{Number(item.price).toFixed(0)}</Text>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          {item.campusLocation && (
            <Text style={styles.location} numberOfLines={1}>
              📍 {item.campusLocation}
            </Text>
          )}
        </View>
      </Surface>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <Surface style={styles.searchContainer} elevation={0}>
        <Searchbar
          placeholder="Search listings..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          onSubmitEditing={handleSearch}
          style={styles.searchbar}
          inputStyle={styles.searchInput}
          iconColor="#888"
          placeholderTextColor="#999"
        />
      </Surface>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CONDITIONS}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <Chip
              selected={selectedCondition === item.key}
              onPress={() => handleConditionFilter(item.key)}
              style={[
                styles.filterChip,
                selectedCondition === item.key && styles.filterChipSelected,
              ]}
              textStyle={[
                styles.filterChipText,
                selectedCondition === item.key && styles.filterChipTextSelected,
              ]}
              mode="flat"
            >
              {item.label}
            </Chip>
          )}
        />
      </View>

      {/* Content */}
      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6200ee" />
          <Text style={styles.loadingText}>Loading listings...</Text>
        </View>
      ) : listings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <IconButton icon="package-variant" size={64} iconColor="#DDD" />
          <Text style={styles.emptyText}>No listings found</Text>
          <Text style={styles.emptySubtext}>Be the first to list something!</Text>
        </View>
      ) : (
        <FlatList
          data={listings}
          renderItem={renderListingItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6200ee']} />
          }
        />
      )}

      {/* FAB */}
      <FAB
        icon="plus"
        style={styles.fab}
        color="#fff"
        onPress={() => navigation.navigate('CreateListing')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  searchbar: {
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    elevation: 0,
  },
  searchInput: {
    fontSize: 15,
  },
  filterContainer: {
    backgroundColor: '#fff',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  filterList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
  },
  filterChipSelected: {
    backgroundColor: '#6200ee',
  },
  filterChipText: {
    color: '#666',
    fontSize: 13,
  },
  filterChipTextSelected: {
    color: '#fff',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 80,
  },
  cardContainer: {
    width: CARD_WIDTH,
    marginBottom: 16,
  },
  cardLeft: {
    marginRight: 8,
  },
  cardRight: {
    marginLeft: 8,
  },
  listingCard: {
    borderRadius: 16,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: CARD_WIDTH,
    backgroundColor: '#f0f0f0',
  },
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  conditionBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  conditionText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  cardContent: {
    padding: 12,
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6200ee',
    marginBottom: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A1A1A',
    lineHeight: 18,
    marginBottom: 4,
  },
  location: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#888',
    fontSize: 15,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#6200ee',
    borderRadius: 16,
  },
});
