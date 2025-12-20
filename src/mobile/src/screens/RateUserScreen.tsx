import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, TextInput, Card } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import ratingAPI from '../api/rating';
import { AirbnbRating } from 'react-native-ratings';

type Props = NativeStackScreenProps<RootStackParamList, 'RateUser'>;

export default function RateUserScreen({ route, navigation }: Props) {
  const { reservationId, ratedUserId, ratedUserName, listingTitle } = route.params;
  
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmitRating = async () => {
    if (rating === 0) {
      Alert.alert('Error', 'Please select a rating');
      return;
    }

    try {
      setLoading(true);
      await ratingAPI.createRating({
        reservationId,
        ratedUserId,
        score: rating,
        comment: comment.trim() || undefined,
      });

      Alert.alert(
        'Success',
        'Rating submitted successfully!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      console.error('Submit rating error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to submit rating'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="headlineSmall" style={styles.title}>
            Rate Your Experience
          </Text>
          
          <Text variant="bodyMedium" style={styles.subtitle}>
            Transaction with {ratedUserName}
          </Text>
          
          <Text variant="bodySmall" style={styles.listingTitle}>
            {listingTitle}
          </Text>

          <View style={styles.ratingContainer}>
            <AirbnbRating
              count={5}
              defaultRating={5}
              size={40}
              showRating
              onFinishRating={setRating}
              reviews={['Terrible', 'Bad', 'OK', 'Good', 'Excellent']}
            />
          </View>

          <TextInput
            label="Comment (Optional)"
            value={comment}
            onChangeText={setComment}
            mode="outlined"
            multiline
            numberOfLines={4}
            placeholder="Share your experience..."
            style={styles.input}
          />

          <Button
            mode="contained"
            onPress={handleSubmitRating}
            loading={loading}
            disabled={loading}
            style={styles.submitButton}
          >
            Submit Rating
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
  title: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    color: '#666',
    marginBottom: 4,
  },
  listingTitle: {
    color: '#999',
    marginBottom: 24,
  },
  ratingContainer: {
    paddingVertical: 20,
  },
  input: {
    marginTop: 16,
    marginBottom: 24,
  },
  submitButton: {
    marginTop: 8,
  },
});
