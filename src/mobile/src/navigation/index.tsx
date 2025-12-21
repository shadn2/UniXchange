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
import CreateRatingScreen from '../screens/CreateRatingScreen';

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
    <MainStack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: {
          backgroundColor: '#fff',
        },
        headerTitleStyle: {
          fontWeight: '600',
          fontSize: 18,
        },
        contentStyle: {
          backgroundColor: '#F8F9FA',
        },
      }}
    >
      <MainStack.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          title: 'UniXchange',
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 22,
            color: '#6200ee',
          },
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
          title: '',
          headerTransparent: true,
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
          title: 'Conversation',
          headerTransparent: true,
          headerTintColor: '#1A1A1A',
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: 18,
            color: '#1A1A1A',
          },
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
        name="CreateRating" 
        component={CreateRatingScreen}
        options={{
          title: 'Leave Review',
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
