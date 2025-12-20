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
  RateUser: {
    reservationId: string;
    ratedUserId: string;
    ratedUserName: string;
    listingTitle: string;
  };
};

export type RootStackParamList = AuthStackParamList & MainStackParamList;
