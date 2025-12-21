import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Text,
  TextInput,
  ActivityIndicator,
  Snackbar,
  Divider,
  IconButton,
  Chip,
} from 'react-native-paper';
import { AirbnbRating } from 'react-native-ratings';
import { useAuthStore } from '../store/authStore';
import { useUserStore } from '../store/userStore';
import ratingAPI, { Rating, RatingStats } from '../api/rating';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const { profile, stats, fetchProfile, updateProfile, isLoading } = useUserStore();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [personality, setPersonality] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [ratingStats, setRatingStats] = useState<RatingStats | null>(null);
  const [loadingRatings, setLoadingRatings] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setBio(profile.bio || '');
      setPersonality(profile.personality || '');
    }
  }, [profile]);

  const loadProfile = async () => {
    try {
      await fetchProfile();
      if (user?.id) {
        await loadRatings();
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  const loadRatings = async () => {
    if (!user?.id) return;
    
    try {
      setLoadingRatings(true);
      const data = await ratingAPI.getUserRatings(user.id);
      setRatings(data.ratings);
      setRatingStats(data.stats);
    } catch (err) {
      console.error('Failed to load ratings:', err);
    } finally {
      setLoadingRatings(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadProfile();
    setRefreshing(false);
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      setError('Name cannot be empty');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await updateProfile({
        fullName: fullName.trim(),
        bio: bio.trim() || undefined,
        personality: personality.trim() || undefined,
      });
      setSuccess('Profile updated successfully');
      setEditing(false);
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to update profile';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setFullName(profile.fullName);
      setBio(profile.bio || '');
      setPersonality(profile.personality || '');
    }
    setEditing(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  if (isLoading && !profile) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.header}>
        <Avatar.Text
          size={80}
          label={profile?.fullName.charAt(0).toUpperCase() || 'U'}
          style={styles.avatar}
        />
        <Text variant="headlineSmall" style={styles.name}>
          {profile?.fullName}
        </Text>
        <Text variant="bodyMedium" style={styles.email}>
          {profile?.email}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Title title="Profile Information" />
        <Card.Content>
          {editing ? (
            <>
              <TextInput
                label="Full Name"
                value={fullName}
                onChangeText={setFullName}
                mode="outlined"
                style={styles.input}
                disabled={saving}
              />
              <TextInput
                label="Bio"
                value={bio}
                onChangeText={setBio}
                mode="outlined"
                multiline
                numberOfLines={3}
                style={styles.input}
                disabled={saving}
                placeholder="Tell us about yourself..."
              />
              <TextInput
                label="Personality"
                value={personality}
                onChangeText={setPersonality}
                mode="outlined"
                multiline
                numberOfLines={2}
                style={styles.input}
                disabled={saving}
                placeholder="Describe your personality..."
              />

              <View style={styles.buttonRow}>
                <Button
                  mode="outlined"
                  onPress={handleCancel}
                  disabled={saving}
                  style={styles.cancelButton}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={handleSave}
                  loading={saving}
                  disabled={saving}
                  style={styles.saveButton}
                >
                  Save
                </Button>
              </View>
            </>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text variant="labelMedium" style={styles.label}>
                  Name
                </Text>
                <Text variant="bodyLarge">{profile?.fullName}</Text>
              </View>

              <Divider style={styles.divider} />

              <View style={styles.infoRow}>
                <Text variant="labelMedium" style={styles.label}>
                  Bio
                </Text>
                <Text variant="bodyMedium">
                  {profile?.bio || 'No bio yet'}
                </Text>
              </View>

              <Divider style={styles.divider} />

              <View style={styles.infoRow}>
                <Text variant="labelMedium" style={styles.label}>
                  Personality
                </Text>
                <Text variant="bodyMedium">
                  {profile?.personality || 'No personality description'}
                </Text>
              </View>

              <Button
                mode="contained"
                onPress={() => setEditing(true)}
                style={styles.editButton}
                icon="pencil"
              >
                Edit Profile
              </Button>
            </>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Statistics" />
        <Card.Content>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={styles.statValue}>
                {stats?.listingsCount || 0}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                Listings
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={styles.statValue}>
                {ratingStats?.totalRatings || 0}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                Ratings
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={styles.statValue}>
                {ratingStats?.averageRating.toFixed(1) || '0.0'}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                Avg Rating
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Ratings Section */}
      <Card style={styles.card}>
        <Card.Title title="Ratings & Reviews" />
        <Card.Content>
          {loadingRatings ? (
            <ActivityIndicator />
          ) : ratingStats && ratingStats.totalRatings > 0 ? (
            <>
              <View style={styles.ratingOverview}>
                <View style={styles.ratingLeft}>
                  <Text variant="displaySmall" style={styles.avgRating}>
                    {ratingStats.averageRating.toFixed(1)}
                  </Text>
                  <AirbnbRating
                    count={5}
                    defaultRating={ratingStats.averageRating}
                    size={20}
                    showRating={false}
                    isDisabled
                  />
                  <Text variant="bodySmall" style={styles.totalRatings}>
                    {ratingStats.totalRatings} {ratingStats.totalRatings === 1 ? 'rating' : 'ratings'}
                  </Text>
                </View>
                
                <View style={styles.ratingRight}>
                  {[5, 4, 3, 2, 1].map((star) => (
                    <View key={star} style={styles.distributionRow}>
                      <Text variant="bodySmall" style={styles.starLabel}>
                        {star}★
                      </Text>
                      <View style={styles.barContainer}>
                        <View
                          style={[
                            styles.bar,
                            {
                              width: `${
                                (ratingStats.distribution[star as keyof typeof ratingStats.distribution] / ratingStats.totalRatings) * 100
                              }%`,
                            },
                          ]}
                        />
                      </View>
                      <Text variant="bodySmall" style={styles.starCount}>
                        {ratingStats.distribution[star as keyof typeof ratingStats.distribution]}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <Divider style={styles.divider} />

              <Text variant="titleMedium" style={styles.reviewsTitle}>
                Recent Reviews
              </Text>

              {ratings.slice(0, 5).map((rating) => (
                <View key={rating.id} style={styles.reviewItem}>
                  <View style={styles.reviewHeader}>
                    <View style={styles.reviewerInfo}>
                      <Avatar.Text
                        size={32}
                        label={rating.rater.fullName.charAt(0).toUpperCase()}
                      />
                      <View style={styles.reviewerDetails}>
                        <Text variant="bodyMedium" style={styles.reviewerName}>
                          {rating.rater.fullName}
                        </Text>
                        <Text variant="bodySmall" style={styles.reviewDate}>
                          {new Date(rating.createdAt).toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                    <Chip mode="outlined" compact>
                      {rating.score}★
                    </Chip>
                  </View>
                  {rating.comment && (
                    <Text variant="bodySmall" style={styles.reviewComment}>
                      {rating.comment}
                    </Text>
                  )}
                  <Text variant="bodySmall" style={styles.reviewListing}>
                    Transaction: {rating.reservation.listing.title}
                  </Text>
                </View>
              ))}
            </>
          ) : (
            <Text variant="bodyMedium" style={styles.noRatings}>
              No ratings yet
            </Text>
          )}
        </Card.Content>
      </Card>

      <Button
        mode="outlined"
        onPress={handleLogout}
        style={styles.logoutButton}
        icon="logout"
        textColor="#d32f2f"
      >
        Logout
      </Button>

      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={4000}
        action={{
          label: 'Dismiss',
          onPress: () => setError(''),
        }}
      >
        {error}
      </Snackbar>

      <Snackbar
        visible={!!success}
        onDismiss={() => setSuccess('')}
        duration={3000}
      >
        {success}
      </Snackbar>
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
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  avatar: {
    marginBottom: 16,
  },
  name: {
    marginBottom: 4,
  },
  email: {
    opacity: 0.6,
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 8,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  infoRow: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 4,
    opacity: 0.6,
  },
  divider: {
    marginVertical: 16,
  },
  editButton: {
    marginTop: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontWeight: 'bold',
  },
  statLabel: {
    opacity: 0.6,
    marginTop: 4,
  },
  logoutButton: {
    margin: 16,
    marginTop: 8,
    borderColor: '#d32f2f',
  },
  ratingOverview: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  ratingLeft: {
    alignItems: 'center',
    marginRight: 24,
    minWidth: 100,
  },
  avgRating: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  totalRatings: {
    marginTop: 8,
    opacity: 0.6,
  },
  ratingRight: {
    flex: 1,
  },
  distributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  starLabel: {
    width: 30,
  },
  barContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    backgroundColor: '#FFD700',
  },
  starCount: {
    width: 30,
    textAlign: 'right',
  },
  reviewsTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  reviewItem: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reviewerDetails: {
    marginLeft: 12,
  },
  reviewerName: {
    fontWeight: '600',
  },
  reviewDate: {
    opacity: 0.6,
    fontSize: 12,
  },
  reviewComment: {
    marginBottom: 8,
    lineHeight: 20,
  },
  reviewListing: {
    opacity: 0.6,
    fontSize: 12,
    fontStyle: 'italic',
  },
  noRatings: {
    textAlign: 'center',
    opacity: 0.6,
    paddingVertical: 16,
  },
});
