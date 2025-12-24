import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Surface,
  ActivityIndicator,
  IconButton,
  Avatar,
} from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import ratingAPI from '../api/rating';
import { Reservation } from '../api/reservation';
import api from '../api/client';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'CreateRating'>;
  route: RouteProp<MainStackParamList, 'CreateRating'>;
};

interface UserInfo {
  id: string;
  fullName: string;
  profileImageUrl?: string;
}

export default function CreateRatingScreen({ navigation, route }: Props) {
  const { reservationId, targetUserId, chatId } = route.params;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [targetUser, setTargetUser] = useState<UserInfo | null>(null);
  const [listingTitle, setListingTitle] = useState('');

  useEffect(() => {
    loadUserInfo();
  }, []);

  const loadUserInfo = async () => {
    try {
      // Fetch user info
      const response = await api.get<{ user: UserInfo; stats: any }>(`/users/${targetUserId}`);
      setTargetUser(response.data.user);
      
      // Try to get listing info from the reservation
      const reservationsResponse = await api.get<{ success: boolean; data: Reservation[] }>('/reservations/my');
      const reservation = reservationsResponse.data.data.find(r => r.id === reservationId);
      if (reservation?.listing) {
        setListingTitle(reservation.listing.title);
      }
    } catch (err) {
      console.error('Failed to load user info:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Rating Required', 'Please select a star rating');
      return;
    }

    try {
      setSubmitting(true);
      await ratingAPI.createRating({
        reservationId,
        ratedUserId: targetUserId,
        score: rating,
        comment: comment.trim() || undefined,
      });

      Alert.alert(
        'Review Submitted! 🎉',
        'Thank you for your feedback!',
        [{ text: 'OK', onPress: () => navigation.replace('Chat', { chatId }) }]
      );
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <TouchableOpacity
          key={i}
          onPress={() => setRating(i)}
          activeOpacity={0.7}
          style={styles.starButton}
        >
          <IconButton
            icon={i <= rating ? 'star' : 'star-outline'}
            size={44}
            iconColor={i <= rating ? '#FFB800' : '#DDD'}
          />
        </TouchableOpacity>
      );
    }
    return stars;
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Surface style={styles.card} elevation={2}>
        {/* Header */}
        <View style={styles.header}>
          {targetUser?.profileImageUrl ? (
            <Image
              source={{ uri: targetUser.profileImageUrl }}
              style={styles.avatar}
            />
          ) : (
            <Avatar.Icon
              size={80}
              icon="account"
              style={styles.avatarIcon}
            />
          )}
          <Text style={styles.userName}>{targetUser?.fullName || 'User'}</Text>
          {listingTitle && (
            <Text style={styles.listingInfo}>for "{listingTitle}"</Text>
          )}
        </View>

        {/* Star Rating */}
        <Text style={styles.sectionTitle}>How was your experience?</Text>
        <View style={styles.starsContainer}>{renderStars()}</View>
        <Text style={styles.ratingLabel}>
          {rating === 0 && 'Tap to rate'}
          {rating === 1 && 'Poor'}
          {rating === 2 && 'Fair'}
          {rating === 3 && 'Good'}
          {rating === 4 && 'Very Good'}
          {rating === 5 && 'Excellent!'}
        </Text>

        {/* Comment */}
        <Text style={styles.sectionTitle}>Add a comment (optional)</Text>
        <TextInput
          mode="outlined"
          placeholder="Share your experience with this user..."
          placeholderTextColor="#999"
          textColor="#000"
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={4}
          style={styles.commentInput}
          maxLength={500}
        />
        <Text style={styles.charCount}>{comment.length}/500</Text>

        {/* Submit Button */}
        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting || rating === 0}
          style={styles.submitButton}
          labelStyle={styles.submitButtonLabel}
        >
          Submit Review
        </Button>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  content: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  card: {
    padding: 24,
    borderRadius: 20,
    backgroundColor: '#fff',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    marginBottom: 12,
  },
  avatarIcon: {
    backgroundColor: '#6200ee',
    marginBottom: 12,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  listingInfo: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
  },
  starButton: {
    padding: 0,
    margin: 0,
  },
  ratingLabel: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: '500',
  },
  commentInput: {
    backgroundColor: '#fff',
    marginBottom: 4,
  },
  charCount: {
    fontSize: 12,
    color: '#888',
    textAlign: 'right',
    marginBottom: 24,
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 6,
  },
  submitButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
