# UniXchange - Architecture Overview

## Database Schema

### Core Tables

**users**
- id (uuid, PK)
- email (unique)
- verified (boolean)
- fullName
- profileImageUrl (nullable)
- reputationScore (decimal 3,2)
- timestamps

**listings**
- id (uuid, PK)
- title, description, price
- status (ACTIVE | RESERVED | SOLD | CLOSED)
- images (string array)
- campusLocation (nullable)
- sellerId (FK → users)
- categoryId (FK → categories)
- timestamps

**categories**
- id (uuid, PK)
- name (unique)
- description (nullable)

**chats**
- id (uuid, PK)
- listingId (FK → listings)
- buyerId (FK → users)
- sellerId (FK → users)
- createdAt

**messages**
- id (uuid, PK)
- chatId (FK → chats)
- senderId (FK → users)
- content
- read (boolean)
- createdAt

**reservations**
- id (uuid, PK)
- listingId (FK → listings)
- buyerId (FK → users)
- sellerId (FK → users)
- meetingTime, meetingLocation
- status (PENDING | ACCEPTED | COMPLETED | EXPIRED | CANCELLED)
- expiresAt
- createdAt

**ratings**
- id (uuid, PK)
- reservationId (FK → reservations)
- raterId (FK → users)
- ratedUserId (FK → users)
- score (1-5)
- comment (nullable)
- createdAt

**reports**
- id (uuid, PK)
- reporterId (FK → users)
- reportedUserId (FK → users, nullable)
- listingId (FK → listings, nullable)
- reason
- status (PENDING | REVIEWING | RESOLVED | DISMISSED)
- adminNotes (nullable)
- createdAt

### Key Relationships

- User → Listings (one-to-many, as seller)
- User → Chats (many-to-many, as buyer or seller)
- Listing → Chats (one-to-many)
- Chat → Messages (one-to-many)
- Listing → Reservations (one-to-many)
- User → Ratings (one-to-many, as rater and as rated user)
- Reservation → Ratings (one-to-many)
- User → Reports (many-to-many, as reporter or reported)

---

## API Structure

### Base URL: `/api/v1`

### Authentication Routes (`/auth`)
```
POST   /register         - Register new user with email
POST   /login            - Login with credentials
POST   /verify-email     - Verify email with token
POST   /logout           - Logout current user
POST   /refresh          - Refresh access token
```

### User Routes (`/users`)
```
GET    /me               - Get current user profile
PUT    /me               - Update current user profile
GET    /:id              - Get user profile by ID
GET    /:id/ratings      - Get all ratings for a user
```

### Listing Routes (`/listings`)
```
GET    /                 - List/search all listings (with filters)
POST   /                 - Create new listing
GET    /:id              - Get listing details
PUT    /:id              - Update listing
DELETE /:id              - Delete listing
POST   /:id/images       - Upload images to listing
```

### Chat Routes (`/chats`) - Coming Soon
```
GET    /                 - Get all chats for current user
POST   /                 - Start new chat about a listing
GET    /:id/messages     - Get messages in a chat
WebSocket events for real-time messaging
```

### Reservation Routes (`/reservations`) - Coming Soon
```
POST   /                 - Create reservation for listing
PUT    /:id/accept       - Accept reservation (seller)
PUT    /:id/complete     - Mark reservation completed
DELETE /:id              - Cancel reservation
```

### Rating Routes (`/ratings`) - Coming Soon
```
POST   /                 - Submit rating after exchange
GET    /:userId          - Get ratings for specific user
```

### Report Routes (`/reports`) - Coming Soon
```
POST   /                 - Submit report
GET    /admin/reports    - List all reports (admin only)
PUT    /admin/reports/:id - Update report status (admin only)
```

---

## Design Decisions

**Why separate chats and messages?**
- Chat = conversation thread between buyer/seller about a listing
- Message = individual messages within that chat
- Allows for better querying and real-time updates

**Why separate reservations and ratings?**
- Reservation = intent to meet and exchange
- Rating = feedback after the exchange
- Not all reservations lead to completed exchanges

**Why nullable reportedUserId and listingId in reports?**
- Can report either a user, a listing, or both
- Flexibility for different report types

**Why status enums?**
- Clear state machine for listings, reservations, reports
- Prevents invalid states
- Easy to add new statuses later

**Why reputation score as decimal(3,2)?**
- Allows scores like 4.75 (out of 5)
- Based on average of received ratings
