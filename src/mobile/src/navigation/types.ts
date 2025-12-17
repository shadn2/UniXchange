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
  ListingDetails: { listingId: string };
};
