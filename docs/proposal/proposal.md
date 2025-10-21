# School of Computing &mdash; Year 4 Project Proposal Form

> Edit (then commit and push) this document to complete your proposal form.
> Make use of figures / diagrams where appropriate.
>
> Do not rename this file.

## SECTION A

|                     |                   |
|---------------------|-------------------|
|Project Title:       | UniXchange        |
|Student 1 Name:      | Aalif Mostofa     |
|Student 1 ID:        | 22372531          |
|Student 2 Name:      | Nabeel Khader Shad|
|Student 2 ID:        | 22100288          |
|Project Supervisor:  | Darragh O'brien    |

> Ensure that the Supervisor formally agrees to supervise your project; this is only recognised once the
> Supervisor assigns herself/himself via the project Dashboard.
>
> Project proposals without an assigned
> Supervisor will not be accepted for presentation to the Approval Panel.

## SECTION B

> Guidance: This document is expected to be approximately 3 pages in length, but it can exceed this page limit.
> It is also permissible to carry forward content from this proposal to your later documents (e.g. functional
> specification) as appropriate.
>
> Your proposal must include *at least* the following sections.


### Introduction

Students already trade second-hand items and event tickets around campus, but activity is scattered across informal Facebook or WhatsApp groups and public classifieds. Those channels lack student verification, consistent safety cues for in-person exchanges, meaningful reputation, and clear moderation paths. The result is friction (hard to find relevant items), uneven trust (scams or no-shows), and avoidable admin effort for societies when reselling tickets.

__UniXchange__ addresses this by providing a campus-only marketplace for __verified students__.<br>
 The app focuses on: fast discovery of listings, real-time chat between buyer and seller, a reservation flow that nudges users to safe on-campus meet-up points and post-exchange ratings to build reputation within the student community.

### Outline

__Goal:__ A campus-only marketplace for verified students to list items, find them quickly, chat, reserve on-campus meet-ups, confirm exchanges, and rate each other.

The plan is to build a mobile app called __UniXchange__. It will:

- Verify students with a university email or SSO.
- Let sellers post listings with photos, price, and campus pick-up.
- Let buyers search and filter listings and view seller reputation.
- Provide real-time chat between buyer and seller.
- Offer a simple reservation flow with suggested on-campus meet-up spots and an expiry timer.
- Let both parties confirm the exchange and leave a short rating.
- Include a report button everywhere; reports go to a small admin review queue.
- *(If time allows)* add ticket transfer using a single-use signed QR, plus a tiny scanner app.


### Background

The idea for UniXchange came from everyday campus life. We kept seeing classmates buy and sell books, calculators, small electronics and society tickets through scattered Facebook and WhatsApp groups. That worked, but it was messy: posts were buried, there was no easy way to gauge trust, and arranging safe meet-ups on campus took a lot of back-and-forth. Society events added another pain point: last-minute ticket resales and the occasional duplicate at the door.people wanted something student-only, simple, and geared to on-campus handovers. We also looked at existing student buy/sell groups at other universities and noted how much moderation and “meet in public” reminders they relied on. Altogether, those observations shaped the concept of a focused, campus-verified marketplace with quick discovery, built-in meet-up cues, and basic reputation so that trust can grow within the student community.
### Achievements

Functions the system will provide:
- **Student verification:** sign in with university email/SSO; visible “verified” status.
- **Listings:** create/edit/close listings with photos, price, category, campus pick-up.
- **Search & browse:** keyword + filters; show seller reputation on results and profiles.
- **Real-time chat:** listing-scoped threads with delivery/read and safe-meet tips.
- **Reservations:** propose time + suggested on-campus location; auto-expiry + reminders.
- **Confirm & rate:** both parties confirm exchange; 1–5 star rating with short comment.

**Additional features (time-permitting):**
- **Ticket transfer:** single-use signed QR; scanner validates once and marks “used”.
- **Calendar nudge:** add reservation to calendar.
- **AI price hint:** scan the posted item and give an estimate of what the items price range might be.

**Users:**
- **Students (buyers and sellers)** — primary users.
- **Admin reviewer** — handles reports and disputes.

### Justification

Students already trade books, electronics, and tickets on campus, but activity is split across informal groups with little verification, weak safety cues, and no clear dispute path. This creates friction (hard to find items), uneven trust (no-shows, scams), and extra effort for societies during ticket resales.

**Why UniXchange is useful**
- **Reduces friction:** one place to list and find items with campus-relevant filters.
- **Improves trust:** verified student access and post-exchange ratings build local reputation.
- **Safer meet-ups:** reservation flow nudges users to known on-campus locations; reminders reduce no-shows.
- **Accountability:** report → admin review with an audit trail supports fair outcomes.
- **Ethics by design:** minimal personal data; **no payments** this year to keep compliance simple.

**When and where it helps**
- Start/end of semester textbook cycles and routine small electronics trades.
- Society events with last-minute ticket transfers.
- Day-to-day campus handovers that need quick coordination and clear cues.

### Programming language(s)

**Frontend:** TypeScript (used with React Native + Expo)

**Backend:** JavaScript (Node.js + Express) or Python (FastAPI, if chosen)

**Database:** SQL (PostgreSQL dialect)

**Realtime:** WebSocket (via Socket.IO if Node, or FastAPI WebSocket endpoints if Python)

**Testing:** JavaScript/TypeScript (Jest, React Testing Library, Maestro)

**IaC/DevOps:** YAML (for GitLab CI/CD), Terraform (optional)

### Programming tools / Tech stack

| Layer                     | Tool / Framework                                    | Purpose                                                                                 |
| -------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Frontend (Mobile App)**  | React Native (Expo Managed Workflow)                | Cross-platform app for iOS and Android; supports camera, media, and QR scanning easily. |
|                            | Expo Go / EAS Update                                | Rapid iteration & OTA updates for testing.                                              |
| **Backend (API)**          | Node.js + Express *or* FastAPI                      | Handles listings, users, chat, reservations, and ratings.                               |
| **Database**               | PostgreSQL                                          | Stores users, listings, chats, ratings, etc.                                            |
| **Cache / Realtime**       | Redis + Socket.IO (Node)                            | Redis for chat presence and Socket.IO for realtime communication.                       |
| **Media Storage**          | AWS S3-compatible storage                           | Secure upload and retrieval of listing images.                                          |
| **Testing**                | Jest, React Testing Library, Maestro, k6, OWASP ZAP | Covers unit, integration, system, load, and security testing.                           |
| **CI/CD**                  | GitLab                                              | Automated linting, builds, tests, and deploys to staging.                               |
| **Infrastructure / IaC**   | Docker Compose (local), Terraform (optional)        | For consistent dev and deployment environments.                                         |


### Hardware

No dedicated hardware is required beyond standard development machines.

- Each team member will use a laptop/PC with Android Studio Emulator or Expo Go for testing.

- Optional mobile device (Android/iPhone) for real-device testing of camera and QR scanning.

- Server hosting (e.g., AWS, Render, or DigitalOcean) for staging the backend and database.(Optional)

### Learning Challenges

| Challenge                                           | Description                                                                                         |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Learning React Native + Expo**                    | Grasping React Native’s component model, navigation, and Expo’s workflow for mobile features.       |
| **Realtime communication (Socket.IO / WebSockets)** | Building reliable, low-latency chat with message delivery over mobile networks.                     |
| **Redis and chat presence**                         | Managing user presence and scaling realtime connections efficiently.                                |
| **Security and privacy (GDPR)**                     | Applying proper access control, encryption, and data retention practices.                           |
| **Image handling and moderation**                   | Validating and moderating uploaded media (e.g. file type checks, metadata stripping).              |
| **Performance optimization**                        | Keeping chat, search, and API responses fast under campus or low-bandwidth conditions.              |
| **(Optional) QR Ticketing and AI price hint**       | Using JWTs for QR-based access and experimenting with AI models for price or value suggestions.     |


### Breakdown of work

| Role               | Student              | Responsibilities                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Frontend & UX**  | *Student 1 (Nabeel)* | - Build the entire **React Native Expo app**: sign-in, listing creation, search, profile, chat, reservations, and rating.<br>- Integrate real-time chat with Socket.IO.<br>- Implement client-side validation and error handling.<br>- Ensure accessibility (a11y) and responsive layout.<br>- Write unit/E2E tests using Jest, React Testing Library, and Maestro.<br>- Manage UI/UX flow consistency and user experience.          |
| **Backend & Data** | *Student 2*          | - Build **API** using Node.js/Express or FastAPI.<br>- Design database schema (PostgreSQL).<br>- Implement authentication, rate limiting, and authorization middleware.<br>- Handle image uploads, signed URLs, and moderation APIs.<br>- Implement real-time chat and Redis-based presence system.<br>- Write backend tests (Jest/Pytest + Testcontainers).<br>- Set up GitLab CI/CD and deployment (Docker + staging environment). |



### Risk Register
| Description | Likelyhood | Severity | Mitigation |
|-------------|------------|----------|------------|
| Scope creep (too many features; time lost) | Medium | High | Lock MVP (list → search → chat → reserve → confirm → rate); put extras behind feature flags; weekly scope check with supervisor. |
| Expo/React Native module gaps (camera/QR, push) | Medium | Medium | Prove scanner POC in Week 1; prefer Expo-supported libs; if blocked, switch to Expo Prebuild at M2 with a minimal config plugin. |
| GDPR non-compliance (no lawful basis/retention map) | Medium | High | Draft DPIA early; document lawful bases; data-flow map; retention/deletion policy; supervisor sign-off. |
| WebSocket instability on mobile networks | Medium | Medium | Heartbeats + auto-reconnect; message ack/retry; queue unsent msgs; test with k6 and throttled networks. |
| Image upload abuse (malware, huge files, EXIF leaks) | Medium | High | Allow-list types; server-side type sniff; strip metadata; size/dimension caps; AV scan; store via signed URLs; transform to safe formats. |
| Broken access control (IDOR to chats/listings) | Low | High | Per-record ownership checks; RBAC; integration tests for authz; CI policy tests. |
| Data breach / PII exposure | Low | High | Data minimisation (no plaintext emails in app DB); TLS everywhere; secrets in vault; backups encrypted; least privilege; incident plan. |
| Moderation errors (false negatives/positives) | Medium | Medium | Risk scores → “hold for review”; clear rules; audit trail; appeal path; periodic sample reviews. |
| Ticket resale compliance for designated events | Medium | High | Store face value; enforce cap where required; clear notices; audit logs; disable resale for flagged events/venues if uncertain. |
| Clock drift / offline scan issues for QR tickets | Medium | Medium | Short token lifetime; verify “used” flag server-side on first connectivity; NTP sync on scanner; allow grace window. |
| Search quality| Medium | Medium | Start with Postgres FTS; measure latency/relevance; switch to Typesense/Meilisearch if p95 > target. |
| Object storage outage | Low | Medium | Local fallback cache for thumbnails; graceful degradation (hide images but keep text); retry with backoff. |
| Accessibility/UD (contrast, tap size, labels) | Medium | Medium | Follow Universal Design checklist; run automated a11y checks; manual test with screen reader; large tap targets. |



#### Student 1

I’m taking frontend and UX. I’ll build the Expo/React Native app end-to-end: sign-in/verification, create listing with photos, search/filters, listing page, chat, reservations, confirm + rate, profile. I’ll keep it smooth and tested (Jest + RTL, Maestro E2E).

#### Student 2

I’m taking backend and data. I’ll pick the API stack (Node or FastAPI) and ship the endpoints, auth/verification, rate limits, and roles. I’ll design the Postgres schema (listings, chat, reservations, ratings), use Redis for sessions/presence, and run Socket.IO for realtime.

