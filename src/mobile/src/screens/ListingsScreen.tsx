import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Text, Card, Searchbar, FAB, Chip, ActivityIndicator } from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/types';
import { useListingStore } from '../store';
import { Listing } from '../api/listing';

type ListingsScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Listings'>;
};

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

  const renderListingItem = ({ item }: { item: Listing }) => (
    <Card
      style={styles.listingCard}
      onPress={() => navigation.navigate('ListingDetails', { listingId: item.id })}
    >
      {item.images.length > 0 && (
        <Card.Cover source={{ uri: item.images[0] }} style={styles.image} />
      )}
      <Card.Content style={styles.cardContent}>
        <View style={styles.headerRow}>
          <Text variant="titleMedium" style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Chip mode="outlined" compact>
            {item.condition}
          </Chip>
        </View>
        
        <Text variant="bodyMedium" numberOfLines={2} style={styles.description}>
          {item.description}
        </Text>
        
        <View style={styles.footerRow}>
          <Text variant="titleLarge" style={styles.price}>
            €{Number(item.price).toFixed(2)}
          </Text>
          <Text variant="bodySmall" style={styles.seller}>
            by {item.seller.fullName}
          </Text>
        </View>
        
        {item.campusLocation && (
          <Text variant="bodySmall" style={styles.location}>
            📍 {item.campusLocation}
          </Text>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search listings..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          onSubmitEditing={handleSearch}
          style={styles.searchbar}
        />
      </View>

      <View style={styles.filterContainer}>
        <Text variant="labelMedium" style={styles.filterLabel}>
          Condition:
        </Text>
        <Chip
          selected={selectedCondition === 'NEW'}
          onPress={() => handleConditionFilter('NEW')}
          style={styles.filterChip}
        >
          New
        </Chip>
        <Chip
          selected={selectedCondition === 'LIKE_NEW'}
          onPress={() => handleConditionFilter('LIKE_NEW')}
          style={styles.filterChip}
        >
          Like New
        </Chip>
        <Chip
          selected={selectedCondition === 'USED'}
          onPress={() => handleConditionFilter('USED')}
          style={styles.filterChip}
        >
          Used
        </Chip>
        <Chip
          selected={selectedCondition === 'WORN'}
          onPress={() => handleConditionFilter('WORN')}
          style={styles.filterChip}
        >
          Worn
        </Chip>
      </View>

      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Loading listings...</Text>
        </View>
      ) : listings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text variant="titleMedium" style={styles.emptyText}>
            No listings found
          </Text>
          <Text variant="bodyMedium" style={styles.emptySubtext}>
            Be the first to create a listing!
          </Text>
        </View>
      ) : (
        <FlatList
          data={listings}
          renderItem={renderListingItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}

      {pagination && (
        <View style={styles.paginationContainer}>
          <Text variant="bodySmall">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </Text>
        </View>
      )}

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('CreateListing')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  searchbar: {
    elevation: 0,
    backgroundColor: '#f5f5f5',
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    flexWrap: 'wrap',
  },
  filterLabel: {
    marginRight: 8,
  },
  filterChip: {
    marginRight: 8,
    marginBottom: 4,
  },
  listContainer: {
    padding: 16,
  },
  listingCard: {
    marginBottom: 16,
    elevation: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  image: {
    height: 200,
  },
  cardContent: {
    paddingTop: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontWeight: 'bold',
    marginRight: 8,
    fontSize: 17,
  },
  description: {
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  price: {
    color: '#2e7d32',
    fontWeight: 'bold',
    fontSize: 20,
  },
  seller: {
    color: '#666',
  },
  location: {
    color: '#666',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#666',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '600',
  },
  emptySubtext: {
    color: '#666',
    textAlign: 'center',
  },
  paginationContainer: {
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    elevation: 6,
  },
});
