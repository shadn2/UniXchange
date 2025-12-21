# UniXchange

[![Pipeline Status](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/badges/main/pipeline.svg)](https://gitlab.computing.dcu.ie/shadn2/2026-csc1097-shadn2-mostofa2/-/pipelines)


> A peer-to-peer marketplace platform for university students to buy, sell, and exchange items within their campus community.

##  Features

### Implemented ✅
- **User Authentication** - Register, login, OTP verification via email, JWT access & refresh tokens
- **User Profiles** - View and update profiles with avatar, bio, and personality traits
- **Listings** - Full CRUD for marketplace items with categories and conditions
- **Image Uploads** - Profile pictures and listing images (up to 5 per listing)
- **Search & Filters** - Full-text search by keywords, category, price range, condition, and campus location
- **Real-time Messaging** - WebSocket-based chat between buyers and sellers with delivery status
- **Reservations** - Buyers can make offers, sellers can accept/decline, mark as complete workflow
- **Ratings & Reviews** - 5-star rating system with comments after completed transactions
- **Push Notifications** - Firebase Cloud Messaging for new messages, reservations, and ratings
- **Mobile App** - React Native + Expo with complete UI for all features
- **Automated Testing** - Comprehensive test coverage for all backend endpoints
- **CI/CD Pipeline** - Automated linting, testing, and security scans

### Planned 🚧
- **Reports & Moderation** - User reporting system and admin review dashboard
- **Safety Features** - Risk scoring and automated content moderation
- **Image Processing** - Automatic resize, thumbnails, and EXIF stripping
- **Calendar Integration** - Add reservations to device calendar
- **Enhanced Analytics** - User activity tracking and moderation metrics

##  Project Structure

```
src/
├── backend/          # Node.js + Express + Prisma
│   ├── src/          # Source code
│   ├── tests/        # Jest test suites (56 tests)
│   └── prisma/       # Database schema & migrations
└── mobile/           # React Native + Expo
    └── src/          # Screens, navigation, and API client
```

##  Testing & Quality

**Backend Test Coverage:**
- ✅ Health checks
- ✅ Authentication API (register, login, OTP, tokens)
- ✅ User profile API (get, update, validation)
- ✅ Listing API (CRUD, search, filters)
- ✅ Message API (create, get, WebSocket)
- ✅ Reservation API (create, accept, decline, complete, cancel)
- ✅ Rating API (create, get stats, validation)

**Mobile Test Coverage:**
- ✅ Auth store (login, register, OTP)
- ✅ Listing store (CRUD, filters)
- ✅ Component rendering tests

**CI/CD Pipeline:**
-  Automated TypeScript linting
-  Automated testing with PostgreSQL
-  Build verification for both backend and mobile
-  Security audits (npm audit)
-  Coverage reporting

See [Testing Guide](./TESTING_GUIDE.md) and [CI/CD Documentation](./docs/CI_CD.md) for details.

##  Documentation

- [Setup Guide](./SETUP_GUIDE.md) - Installation and configuration for team members
- [Testing Guide](./TESTING_GUIDE.md) - Running and writing tests
- [Architecture](./ARCHITECTURE.md) - System design and component structure
- [CI/CD Pipeline](./docs/CI_CD.md) - Automated workflows and deployment

## Technology Stack

**Backend:**
- Node.js 20 + Express + TypeScript
- PostgreSQL 15 + Prisma ORM
- JWT authentication with refresh token rotation
- Jest + Supertest for automated testing

**Mobile:**
- React Native + Expo SDK 54
- React Navigation 7 for routing
- Zustand for state management
- Axios for API communication
- Socket.IO client for real-time messaging
- React Native Paper for UI components
- Expo Notifications for push notifications
- Firebase Cloud Messaging integration

**DevOps:**
- Docker + Docker Compose
- GitLab CI/CD
- MinIO for object storage
- PostgreSQL 15

##  Project Status

**Current Sprint:** Core Features Complete ✅  
**Next Sprint:** Reporting & Moderation System  
**Last Updated:** December 21, 2025

**Completed Features:**
- Authentication & OTP verification
- User profiles with reputation scores
- Listings with search and filters
- Real-time chat messaging
- Reservation workflow (offer → accept → complete)
- Ratings and reviews system
- Push notifications
- Modern mobile UI with 2-column grid layouts

##  Team

- Shad Ahmed (shadn2)
- Mostofa Hossain (mostofa2)



