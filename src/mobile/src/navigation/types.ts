export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  VerifyOTP: { email: string };
};

export type MainStackParamList = {
  Home: undefined;
  Profile: undefined;
  Listings: undefined;
  CreateListing: undefined;
  EditListing: { listingId: string };
  ListingDetails: { listingId: string };
  Conversations: undefined;
  Chat: { chatId: string };
  CreateRating: {
    reservationId: string;
    targetUserId: string;
    chatId: string;
  };
  UserProfile: { userId: string };
  MyReservations: undefined;
};

export type RootStackParamList = AuthStackParamList & MainStackParamList;
