# Quick Setup Guide

## Prerequisites
- Node.js 20+
- PostgreSQL running on port 5433
- Expo Go app on your phone (optional)

## Setup (5 minutes)

### 1. Install Dependencies
```powershell
# Clone repo and install everything
cd 2026-csc1097-shadn2-mostofa2

cd src/backend
npm install

cd ../mobile
npm install
```

### 2. Database Setup
```powershell
cd src/backend

# Run migrations (uses existing .env file - no need to edit)
npx prisma generate
npx prisma migrate deploy
```

The `.env` file is already configured in the repo - just use it as-is.

### 3. Start Backend
```powershell
cd src/backend
npm run build
npm start
```
Backend runs on http://localhost:3000

### 4. Start Mobile App
```powershell
cd src/mobile
npx expo start
```

**Press `w`** to open in browser (easiest way)

**Or scan QR code** with Expo Go app on your phone

## Testing

1. Open app in browser
2. Click "Register" 
3. Use email ending in `@dcu.ie` and password like `Password123`
4. Check backend terminal for OTP code
5. Enter OTP code → You're in!

## Common Issues

**"Network Error"** → Make sure backend is running (check terminal)

**Expo version mismatch** → Update Expo Go app from store OR just use web browser (or click -a for android, -w for web like I do)

**Database error** → Make sure PostgreSQL is running on port 5433

That's it! Check `TESTING_GUIDE.md` for more details.
