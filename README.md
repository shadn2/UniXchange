# UniXchange

[![Pipeline Status](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/badges/main/pipeline.svg)](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/pipelines)
[![Coverage](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/badges/main/coverage.svg)](https://gitlab.computing.dcu.ie/2026-csc1097-shadn2-mostofa2/-/graphs/main/charts)

> A peer-to-peer marketplace platform for university students to buy, sell, and exchange items within their campus community.

## Features

### Implemented
- **User Authentication** - Complete registration, login, OTP verification, and JWT refresh tokens
- **User Profiles** - Profile viewing and updating with bio and personality traits
- **Listing Marketplace** - Full CRUD operations for item listings with search, filtering, and pagination
- **Real-time Messaging** - Chat system with conversations, unread counts, and message management
- **Mobile Application** - React Native + Expo with full feature parity to backend API
- **Automated Testing** - 73 comprehensive tests covering all endpoints and integration scenarios
- **CI/CD Pipeline** - Automated linting, testing with coverage reporting, building, and security scans

### Planned
- **Image Uploads** - Profile pictures and listing images with cloud storage
- **Push Notifications** - Real-time alerts for messages and listing updates
- **Ratings & Reviews** - User reputation and trust system

## Project Structure

```
src/
├── backend/          # Node.js + Express + TypeScript + Prisma
│   ├── src/          # Application source code
│   ├── tests/        # Jest test suites (73 tests)
│   └── prisma/       # Database schema and migrations
└── mobile/           # React Native + Expo
    └── src/          # Screens, navigation, and API client
```

## Testing & Quality Assurance

**Test Coverage:** 73 tests passing
- 49.74% statement coverage
- 22.22% branch coverage
- 41.48% function coverage

**Test Organization:**
- `health.test.ts` - Health check endpoints
- `auth.test.ts` - Authentication and authorization (12 tests)
- `user.test.ts` - User profile management (9 tests)
- `listing.test.ts` - Listing CRUD and filtering (16 tests)
- `message.test.ts` - Messaging system (14 tests)
- `integration.test.ts` - API response structures (20 tests)

**CI/CD Pipeline:**
- Automated TypeScript linting
- Comprehensive test suite with PostgreSQL service
- Build verification for production deployment
- Security audits (npm audit)
- Coverage reporting with artifacts

See [Testing Guide](./TESTING_GUIDE.md) and [CI/CD Documentation](./docs/CI_CD.md) for details.

## Documentation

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
- React Native + Expo
- Zustand for state management
- React Navigation for routing
- Axios for API communication
- React Native Paper for UI components

**DevOps:**
- Docker + Docker Compose for local development
- GitLab CI/CD for automation
- PostgreSQL for data persistence

## Quick Start

```bash
# Clone repository
git clone https://gitlab.computing.dcu.ie/shadn2/2026-csc1097-shadn2-mostofa2.git
cd 2026-csc1097-shadn2-mostofa2

# Start backend with Docker
cd src/backend
docker-compose up -d
npm install
npm run dev

# Start mobile app
cd src/mobile
npm install
npm start
```

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions.

## Project Status

**Current Phase:** Complete feature implementation with comprehensive testing
**Last Updated:** December 2024

## Team

- Shad Ahmed (shadn2)
- Mostofa Hossain (mostofa2)

## License

DCU CSC1097 Project - 2024/2025 Academic Year

