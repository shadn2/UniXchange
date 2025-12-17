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
} from 'react-native-paper';
import { useAuthStore } from '../store/authStore';
import { useUserStore } from '../store/userStore';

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
    } catch (err) {
      console.error('Failed to load profile:', err);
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
                {stats?.ratingsCount || 0}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                Ratings
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text variant="headlineMedium" style={styles.statValue}>
                {profile?.reputationScore || 0}
              </Text>
              <Text variant="bodySmall" style={styles.statLabel}>
                Reputation
              </Text>
            </View>
          </View>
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
});
