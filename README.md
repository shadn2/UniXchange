# UniXchange

[![Pipeline Status](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/badges/main/pipeline.svg)](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/pipelines)
[![Coverage Report](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/badges/main/coverage.svg)](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/-/graphs/main/charts)

> A peer-to-peer marketplace for university students to buy, sell, and exchange items within their campus community.

## 🚀 Features

### Implemented ✅
- **User Authentication** - Register, login, OTP verification, refresh tokens
- **User Profiles** - View and update profiles with bio and personality traits
- **Mobile App** - React Native + Expo with full authentication flow
- **Automated Testing** - 19 comprehensive tests covering all endpoints
- **CI/CD Pipeline** - Automated linting, testing, building, and security scans

### In Progress 🚧
- **Listings** - Create, browse, and manage marketplace items
- **Image Uploads** - Profile pictures and listing images with MinIO
- **Search & Filters** - Find items by category, price, and location

### Planned 📋
- **Messaging** - Real-time chat between buyers and sellers
- **Ratings & Reviews** - Trust system for users
- **Push Notifications** - Alerts for messages and listing updates

## 🏗️ Project Structure

```
src/
├── backend/          # Node.js + Express + Prisma
│   ├── src/          # Source code
│   ├── tests/        # Jest test suites (19 tests)
│   └── prisma/       # Database schema & migrations
└── mobile/           # React Native + Expo
    └── src/          # Screens, navigation, API client
```

## 🧪 Testing & Quality

**Test Coverage:** 19/19 passing ✅
- Health checks
- Authentication API (register, login, OTP, tokens)
- User profile API (get, update, validation)

**CI/CD Pipeline:**
- ✅ Automated linting (TypeScript compilation)
- ✅ Automated testing with PostgreSQL
- ✅ Build verification
- ✅ Security audits (npm audit)
- ✅ Coverage reporting

See [CI/CD Documentation](./docs/CI_CD.md) for details.

## 📚 Documentation

- [Setup Guide](./SETUP_GUIDE.md) - Quick start for team members
- [Testing Guide](./TESTING_GUIDE.md) - How to run and write tests
- [Architecture](./ARCHITECTURE.md) - System design and structure
- [CI/CD Pipeline](./docs/CI_CD.md) - Automated testing and deployment

## 🛠️ Tech Stack

**Backend:**
- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- JWT authentication + OTP verification
- Jest + Supertest for testing

**Mobile:**
- React Native + Expo
- Zustand for state management
- React Navigation
- Axios for API calls

**DevOps:**
- Docker + Docker Compose
- GitLab CI/CD
- MinIO for object storage
- PostgreSQL 15

## 📊 Project Status

**Current Sprint:** Testing & CI/CD ✅  
**Next Sprint:** Listings Feature 🚧  
**Last Updated:** December 17, 2025

## 👥 Team

- Student 1 (shadn2)
- Student 2 (mostofa2)

## 📄 License

DCU CSC1097 Project - 2026

