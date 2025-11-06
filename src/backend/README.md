# Backend

Node.js API for UniXchange - handles authentication, listings, chat, reservations, ratings.

## Setup

Install dependencies:
```bash
npm install
```

Copy env file and update if needed:
```bash
cp .env.example .env
```

Make sure Docker is running with PostgreSQL, Redis, and MinIO:
```bash
cd ../
docker-compose up -d
```

Run database migrations:
```bash
npx prisma migrate dev
```

## What's here

```
backend/
├── src/               
│   ├── config/        # database, env setup
│   ├── controllers/   # request handlers (empty for now)
│   ├── routes/        # API endpoints (auth, users, listings)
│   ├── services/      # business logic (empty for now)
│   ├── middleware/    # auth, validation (empty for now)
│   ├── models/        # additional models (empty for now)
│   ├── utils/         # helper functions (empty for now)
│   ├── validators/    # request validation (empty for now)
│   ├── websocket/     # socket.io for chat (empty for now)
│   └── generated/     # Prisma client (auto-generated)
├── prisma/
│   ├── schema.prisma  # database schema
│   └── migrations/    # database migrations
└── tests/             # Jest tests
```

## Running it

```bash
npm run dev          # development with hot reload
npm run build        # compile TypeScript to dist/
npm start            # run compiled code
npm test             # run tests
npm run test:watch   # run tests in watch mode
npm run test:coverage # run tests with coverage report
```

## Database stuff

```bash
npx prisma migrate dev --name migration_name  # create & run migration
npx prisma studio                              # open database GUI at localhost:5555
npx prisma generate                            # regenerate Prisma client after schema changes
```

## Tech Stack

- **Express** - web framework
- **Prisma** - database ORM
- **PostgreSQL** - main database (port 5433)
- **Redis** - caching & presence (port 6380)
- **MinIO** - S3-compatible image storage (ports 9000/9001)
- **TypeScript** - type safety
- **Jest + Supertest** - testing
- **Socket.IO** - realtime chat (coming soon)

## API Routes

Currently all routes return 501 (not implemented):
- `GET /health` - health check (works)
- `POST /api/v1/auth/register` - register user
- `POST /api/v1/auth/login` - login
- `GET /api/v1/users/me` - get current user
- `GET /api/v1/listings` - list all listings
- `POST /api/v1/listings` - create listing

See route files in `src/routes/` for full list.
