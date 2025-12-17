# User Profile Testing Guide

## Setup Complete ✅

### Backend & Frontend are Running
- **Backend**: http://localhost:3000 
- **Mobile App**: Expo Dev Server on exp://192.168.0.145:8081

## What's Been Built

### Backend
1. **User Profile Endpoints**:
   - `GET /api/v1/users/:id` - Get public user profile
   - `GET /api/v1/users/me` - Get own profile (authenticated)
   - `PUT /api/v1/users/me` - Update profile (authenticated)

2. **Profile Fields**:
   - Full Name
   - Bio (optional)
   - Personality (optional)
   - Email
   - Reputation Score
   - Stats (listings count, ratings count)

### Mobile App
1. **Screens Created**:
   - LoginScreen - Email/password login
   - RegisterScreen - New user registration with allowed domains
   - VerifyOTPScreen - Email verification with 6-digit code
   - ProfileScreen - View and edit profile

2. **Features**:
   - JWT authentication with auto-refresh
   - Secure token storage (Expo SecureStore)
   - React Native Paper UI components
   - Form validation
   - Pull-to-refresh on profile
   - Loading states

## Testing the Complete Flow

### 1. Register a New User
1. Open the Expo Go app on your phone
2. Scan the QR code shown in the terminal
3. The app should open to the Login screen
4. Tap "Don't have an account? Register"
5. Fill in:
   - Full Name: "Test User"
   - Email: Use an allowed domain (check backend console for OTP)
   - Password: At least 8 characters
   - Confirm Password: Same as above
6. Tap "Register"

### 2. Verify Email
1. Check backend console for OTP code (e.g., `[EMAIL] OTP for test@example.com: 123456`)
2. Enter the 6-digit code
3. Tap "Verify"
4. You'll be automatically logged in

### 3. View Profile
1. After verification, you should see the Profile screen
2. It displays:
   - Your avatar (first letter of name)
   - Full name
   - Email
   - Bio (placeholder if empty)
   - Personality (placeholder if empty)
   - Statistics (listings, ratings, reputation)

### 4. Edit Profile
1. Tap "Edit Profile" button
2. Update:
   - Full Name
   - Bio (e.g., "Computer Science student passionate about tech")
   - Personality (e.g., "Friendly, organized, and detail-oriented")
3. Tap "Save"
4. Profile should update immediately

### 5. Pull to Refresh
1. Pull down on the profile screen
2. Data should refresh from the server

### 6. Test Logout
1. Tap "Logout" button at the bottom
2. You should be taken back to Login screen
3. Token should be cleared from secure storage

### 7. Test Login
1. Enter your registered email and password
2. Tap "Login"
3. Should navigate to Profile screen
4. Your profile data should be loaded

## Backend API Testing (with cURL)

### Get Auth Token
```powershell
# Login
$response = Invoke-RestMethod -Uri http://localhost:3000/api/v1/auth/login -Method POST -ContentType "application/json" -Body '{"email":"test@example.com","password":"yourpassword"}'
$token = $response.tokens.accessToken
```

### Get Profile
```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/v1/users/me -Headers @{Authorization="Bearer $token"}
```

### Update Profile
```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/v1/users/me -Method PUT -Headers @{Authorization="Bearer $token"} -ContentType "application/json" -Body '{"fullName":"Updated Name","bio":"New bio","personality":"New personality"}'
```

## Common Issues & Solutions

### "Network Error" in Mobile App
- **Problem**: App can't reach backend
- **Solution**: 
  1. Make sure backend is running on http://localhost:3000
  2. If using physical device, update API_BASE_URL in `src/mobile/src/api/client.ts` to your computer's IP address (e.g., `http://192.168.0.XXX:3000/api/v1`)
  3. Make sure your phone and computer are on the same WiFi network

### "Invalid Token" Error
- **Problem**: Token expired or invalid
- **Solution**: Logout and login again. The app should auto-refresh tokens but manual login will definitely work.

### OTP Not Showing
- **Problem**: Email sending not configured (using console logging)
- **Solution**: Check the backend terminal for the OTP code. It will be printed as:
  ```
  [EMAIL] OTP for your@email.com: 123456
  ```

### Backend Not Starting
- **Problem**: `dist/index.js` not found
- **Solution**: Run `npm run build` in the backend directory

### Expo Warnings About Node Version
- **Problem**: Node v20.11.0 vs required v20.19.4+
- **Solution**: These are warnings, not errors. The app will still work. To fix, update Node.js to v20.19.4+

## Architecture

### Data Flow
```
Mobile App (React Native)
    ↓ HTTP requests with JWT
API Client (axios + interceptors)
    ↓ Auto-refresh tokens
Backend API (Express + TypeScript)
    ↓ Validate JWT
Auth Middleware
    ↓ Attach user to request
Controllers → Services → Prisma
    ↓ Query database
PostgreSQL
```

### State Management
- **Zustand**: Global state (auth, user profile)
- **React Native Paper**: UI components
- **Expo SecureStore**: Encrypted token storage
- **Axios Interceptors**: Auto-refresh tokens on 401

## Next Steps

### Suggested Enhancements
1. **Profile Picture Upload**
   - Add image picker
   - Upload to MinIO/S3
   - Update profileImageUrl field

2. **Password Change**
   - Add change password screen
   - Implement backend endpoint

3. **Profile Validation**
   - Add more validation rules
   - Character limits
   - Profanity filter

4. **User Stats**
   - Show actual listings (when listings feature is built)
   - Show ratings/reviews
   - Calculate reputation score

5. **Social Features**
   - View other users' profiles
   - Follow/unfollow users
   - Activity feed

## Files Created This Session

### Backend
- `src/services/user.service.ts` - User business logic
- `src/controllers/user.controller.ts` - HTTP handlers
- `src/validators/user.validator.ts` - Input validation
- `src/routes/user.routes.ts` - Route definitions
- `prisma/migrations/20251216222447_add_bio_personality/` - DB migration

### Mobile
- `src/api/client.ts` - Axios instance with auth
- `src/api/auth.ts` - Auth API calls
- `src/api/user.ts` - User API calls
- `src/store/authStore.ts` - Auth state management
- `src/store/userStore.ts` - User state management
- `src/screens/LoginScreen.tsx` - Login UI
- `src/screens/RegisterScreen.tsx` - Registration UI
- `src/screens/VerifyOTPScreen.tsx` - OTP verification UI
- `src/screens/ProfileScreen.tsx` - Profile view/edit UI
- `src/navigation/index.tsx` - Navigation setup
- `src/navigation/types.ts` - Navigation types
- `App.tsx` - Root component (updated)

## Status Summary
✅ Backend auth system (register, login, OTP, tokens, refresh)
✅ Backend user profile endpoints (get, update)
✅ Database schema with bio and personality fields
✅ Mobile app infrastructure (API client, state management)
✅ Mobile auth flow (login, register, verify)
✅ Mobile profile screen (view, edit, refresh)
✅ JWT token management with auto-refresh
✅ Form validation and error handling
✅ Pull-to-refresh functionality
✅ Secure token storage

🎉 **Ready to Test!**
