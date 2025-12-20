import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/authStore';
import { AuthStackParamList, MainStackParamList } from './types';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import VerifyOTPScreen from '../screens/VerifyOTPScreen';

// Main Screens
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ListingsScreen from '../screens/ListingsScreen';
import CreateListingScreen from '../screens/CreateListingScreen';
import EditListingScreen from '../screens/EditListingScreen';
import ListingDetailsScreen from '../screens/ListingDetailsScreen';
import ConversationsScreen from '../screens/ConversationsScreen';
import ChatScreen from '../screens/ChatScreen';
import RateUserScreen from '../screens/RateUserScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
      <AuthStack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
    </AuthStack.Navigator>
  );
}

function MainNavigator() {
  return (
    <MainStack.Navigator>
      <MainStack.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          title: 'UniXchange',
        }}
      />
      <MainStack.Screen 
        name="Listings" 
        component={ListingsScreen}
        options={{
          title: 'Browse Listings',
        }}
      />
      <MainStack.Screen 
        name="CreateListing" 
        component={CreateListingScreen}
        options={{
          title: 'Create Listing',
        }}
      />
      <MainStack.Screen 
        name="EditListing" 
        component={EditListingScreen}
        options={{
          title: 'Edit Listing',
        }}
      />
      <MainStack.Screen 
        name="ListingDetails" 
        component={ListingDetailsScreen}
        options={{
          title: 'Listing Details',
        }}
      />
      <MainStack.Screen 
        name="Conversations" 
        component={ConversationsScreen}
        options={{
          title: 'Messages',
        }}
      />
      <MainStack.Screen 
        name="Chat" 
        component={ChatScreen}
        options={{
          title: 'Chat',
        }}
      />
      <MainStack.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          title: 'My Profile',
        }}
      />
      <MainStack.Screen 
        name="RateUser" 
        component={RateUserScreen}
        options={{
          title: 'Rate User',
        }}
      />
    </MainStack.Navigator>
  );
}

export default function RootNavigator() {
  const { isAuthenticated } = useAuthStore();

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
