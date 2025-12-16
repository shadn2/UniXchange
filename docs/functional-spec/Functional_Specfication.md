# Functional Specification Contents

## 0. Table of contents
1. [Introduction](#1-introduction)  
   1.1 [Overview](#11-overview)  
   1.2 [Business Context](#12-business-context)  
   1.3 [Glossary](#13-glossary)  

2. [General Description](#2-general-description)  
   2.1 [Product or System Functions](#21-product-or-system-functions)  
      2.1.1 [Student verification](#211-student-verification)  
      2.1.2 [User profiles](#212-user-profiles)  
      2.1.3 [Create and manage listings](#213-create-and-manage-listings)  
      2.1.4 [Search and discovery](#214-search-and-discovery)  
      2.1.5 [Real time chat and notifications](#215-real-time-chat-and-notifications)  
      2.1.6 [Reserve meet ups](#216-reserve-meet-ups)  
      2.1.7 [Confirm exchange and rate](#217-confirm-exchange-and-rate)  
      2.1.8 [Safety and reporting](#218-safety-and-reporting)  
      2.1.9 [Admin review dashboard](#219-admin-review-dashboard)  
      2.1.10 [Media handling](#2110-media-handling)  
      2.1.11 [Security and privacy](#2111-security-and-privacy)  

3. [Functional Requirements](#3-functional-requirements)  
   3.1 [Authentication and Student Verification](#31-authentication-and-student-verification)  
   3.2 [Profiles and Identity](#32-profiles-and-identity)  
   3.3 [Listings and Media Handling](#33-listings-and-media-handling)  
   3.4 [Search and Discovery](#34-search-and-discovery)  
   3.5 [Real-Time Chat and Notifications](#35-real-time-chat-and-notifications)  
   3.6 [Reservations and Meet‑ups](#36-reservations-and-meet-ups)  
   3.7 [Exchange Confirmation and Ratings](#37-exchange-confirmation-and-ratings)  
   3.8 [Safety, Reporting and Moderation](#38-safety-reporting-and-moderation)  
   3.9 [Admin Review Dashboard](#39-admin-review-dashboard)  
   3.10 [Security and Privacy](#3-10-security-and-privacy)  
   3.11 [Stretch Features](#3-11-stretch-features)  

4. [System Architecture](#4-system-architecture)  

5. [High-Level Design](#5-high-level-design)  
   5.1 [Sequence Diagram — Real Time Messaging](#51-sequence-diagram-for-real-time-messaging)  
   5.2 [Sequence Diagram — Sign + OTP](#52-sequence-diagram-for-sign--otp)  
   5.3 [Sequence Diagram — Reserving Meeting](#53-sequence-diagram-reserving-meeting)  

6. [Preliminary Schedule](#6-preliminary-schedule)  
   6.1 [Semester 1](#61-semester-1)  
   6.2 [Semester 2](#62-semester-2)  
   6.3 [Project Tasks](#63-project-tasks)  

7. [Appendices](#7-appendices)  
   7.1 [PlantUML Code](#71-plantuml-code)  
      7.1.1 [PlantUML code for UseCase Diagram (Fig 2.4.1)](#711-plantuml-code-for-usecase-diagram-fig-241)  
      7.1.2 [PlantUML code for System Architecture Diagram (Fig 4.1)](#712-plantuml-code-for-system-architecture-diagram-fig-41)  
      7.1.3 [PlantUML code for Sequence Diagram — Real Time Messaging (Fig 5.1)](#713-plantuml-code-for-sequence-diagram-fig-51)  
      7.1.4 [PlantUML code for Sequence Diagram — Sign + OTP (Fig 5.2)](#714-plantuml-code-for-sequence-diagram-fig-52)  
      7.1.5 [PlantUML code for Sequence Diagram — Reserving Meeting (Fig 5.3)](#715-plantuml-code-for-sequence-diagram-fig-53)  
   7.2 [Wireframe Drafts](#72-wireframe-drafts)  
   7.3 [Stretch Goals](#73-stretch-goals)  

---

## 1. Introduction

### 1.1 Overview
UniXchange is a campus only marketplace for verified students. It addresses a simple need that current informal channels do not meet. Students already buy and sell books, electronics and society tickets, but activity is scattered, trust is uneven and arranging safe meet ups takes effort. UniXchange puts everything in one place with student verification, clear safety cues and light moderation so trading is faster, safer and easier.

At a high level the app lets a verified student create a listing with photos and a price, search and filter items, chat in real time with another student, reserve a meet up on campus and confirm the exchange with a short rating. An always visible report option supports quick escalation to an admin reviewer when something looks wrong. Payments are out of scope for this year so the project can focus on core engineering tasks such as real time messaging, search quality, reliability and basic dispute handling.

### 1.2 Business Context
UniXchange is designed for university marketplaces and can be adapted to other campuses following approval. In deployment, it would coordinate with the Students’ Union and Clubs & Societies for outreach, University IT and the DPO for SSO/GDPR, and Campus Security for safe meet-up guidance. Year one deliberately excludes payments and keeps data minimal. In future (subject to approval), we could add clearly labelled promotions, society tools like attendance exports, Stripe Connect for in-app payments, and a white-label version for other universities.

### 1.3 Glossary
| Term | Definition |
|------|------------|
| UniXchange | The proposed campus-only marketplace application for verified students. |
| Listing | An item offered for sale or swap on UniXchange, including title, photos, description, price and campus pickup details. |
| Reservation | A time-bound agreement between buyer and seller to meet at a specific campus location to exchange an item. |
| OTP (One-Time Password) | A short numeric code sent to a student’s university email and used once to verify their account. |
| JWT (JSON Web Token) | A signed token used to represent an authenticated session between the mobile app and backend API. |
| Redis | An in-memory data store used for short-lived data such as OTPs, sessions, presence, and rate limits. |
| WebSocket | A persistent, bi-directional network connection used to deliver real-time chat messages and presence updates. |
| Socket.IO | A library built on top of WebSockets (and fallbacks) used to implement the chat gateway. |
| S3-compatible object storage | External storage for listing photos, accessed via signed upload and download URLs. |
| Admin reviewer | A staff member or trusted student who accesses the admin UI to review reports and act on problematic content. |
| Report | A user-submitted flag about a listing, message or user that may breach policy or feel unsafe. |
| Reputation score | A numeric summary on a profile derived from ratings and completed exchanges. |
| RBAC (Role-Based Access Control) | A security model where permissions are granted to roles such as “student” and “admin reviewer”. |
| Rate limiting | A mechanism to restrict how often certain actions (e.g. OTP requests, login attempts) can be performed in a time window. |
| Background worker | A separate process that handles asynchronous tasks such as reminders, media processing and ticket scans. |
| Deep link | A special URL that opens the UniXchange app directly to a specific screen (e.g. a ticket transfer). |
| QR token | A signed, encoded token represented as a QR code for optional ticket transfer and one-time scan. |
| PII (Personally Identifiable Information) | Any data that could identify a person, such as email address or profile details. |

## 2. General Description

### 2.1 Product or System Functions
UniXchange provides the following core functions to enable a safe, campus-only marketplace:
#### 2.1.1 Student verification

|                     |                   |
|---------------------|-------------------|
|Purpose              | admit only active students.         |
|User actions         | enter university email, receive a one time code, submit   code        |
|System behaviour         | check domain allow list, issue and store OTP in Redis with short expiry, verify code once, create or update user, set verified flag, show Verified badge.  |      

<br>

#### 2.1.2 User profiles

|                     |                   |
|---------------------|-------------------|
|Purpose              | give basic identity and trust signals. |
|User actions         | view profile; edit avatar and about. |
|System behaviour     | return minimal fields: name, avatar_url, join_date, verification_state, reputation_score. |

<br>

#### 2.1.3 Create and manage listings

|                     |                   |
|---------------------|-------------------|
|Purpose              | publish items for campus pickup. |
|User actions         | create, edit, pause, close listing; upload photos. |
|System behaviour     | generate signed upload URLs; validate content type & size; run light text/image checks; index listing for search; set status (draft/active/paused/closed). |

<br>

#### 2.1.4 Search and discovery

|                     |                   |
|---------------------|-------------------|
|Purpose              | help buyers find relevant items fast. |
|User actions         | search by keywords; apply filters (category, price range, newest, campus area). |
|System behaviour     | full-text search (Postgres) with ranking & pagination; cache hot queries; return cards with photo + reputation badge. |

<br>

#### 2.1.5 Real time chat and notifications

|                     |                   |
|---------------------|-------------------|
|Purpose              | enable safe negotiation inside the app. |
|User actions         | open listing chat; send/receive messages; read receipts. |
|System behaviour     | WebSocket room per listing; delivery & read receipts; typing indicators; push notifications for new messages & reminders. |

<br>

#### 2.1.6 Reserve meet ups

|                     |                   |
|---------------------|-------------------|
|Purpose              | coordinate safe on‑campus handovers. |
|User actions         | propose time & suggested location; accept/decline; view countdown. |
|System behaviour     | create reservation with expiry timer; send reminders; block new offers while reserved; release on timeout. |

<br>

#### 2.1.7 Confirm exchange and rate

|                     |                   |
|---------------------|-------------------|
|Purpose              | close the loop and update reputation. |
|User actions         | both parties press Confirm exchange; leave a short rating/comment. |
|System behaviour     | close listing when both confirm; nudge one‑sided confirmations; compute & update reputation score on profiles. |

<br>

#### 2.1.8 Safety and reporting

|                     |                   |
|---------------------|-------------------|
|Purpose              | reduce risk and surface bad actors. |
|User actions         | report a listing, message, or user (reason + optional photo). |
|System behaviour     | calculate risk score; auto-hide/hold high‑risk items; queue for admin review; log actions & outcomes; show safety nudges. |

<br>

#### 2.1.9 Admin review dashboard

|                     |                   |
|---------------------|-------------------|
|Purpose              | resolve reports quickly and consistently. |
|User actions         | filter queue; view context; hide/restore content; warn/suspend user. |
|System behaviour     | enforce role‑based access; record every decision (audit trail); export basic moderation metrics. |

<br>

#### 2.1.10 Media handling

|                     |                   |
|---------------------|-------------------|
|Purpose              | keep uploads safe and small. |
|User actions         | upload images for listings. |
|System behaviour     | signed upload URLs; server-side resize & thumbnail generation; strip metadata; validate type & dimensions; store securely. |

<br>

#### 2.1.11 Security and privacy

|                     |                   |
|---------------------|-------------------|
|Purpose              | protect users and comply with policy. |
|User actions         | (implicit) authenticate, request resources. |
|System behaviour     | TLS everywhere; JWT access & refresh tokens; rate limiting & IP throttling; role‑based access; least‑privilege keys; data minimisation; retention & deletion rules. |

---

### Stretch functions subject to approval

#### 2.1.12 Ticket transfer with signed QR

|                     |                   |
|---------------------|-------------------|
|Purpose              | safe resale for society events. |
|System behaviour     | issue ticket as short‑lived signed token; scanner validates once and atomically marks used; record audit event. |

<br>

#### 2.1.13 AI price hint

|                     |                   |
|---------------------|-------------------|
|Purpose              | guide fair pricing. |
|System behaviour     | on listing creation suggest a price range with confidence note; never block posting; log suggestions for review. |

<br>

#### 2.1.14 Calendar sync

|                     |                   |
|---------------------|-------------------|
|Purpose              | reduce no‑shows. |
|System behaviour     | offer "Add to calendar" for reservations; send reminders via push/email. |

<br>

#### 2.1.15 Society tools

|                     |                   |
|---------------------|-------------------|
|Purpose              | support event workflows for approved society accounts. |
|System behaviour     | attendee export; simple attendance stats and CSV download; role‑restricted access. |

<br>

## 2.2 User Characteristics and Objectives
#### 2.2.1 Primary Users
- **Students (buyers and sellers)**  
  - **Expertise:** Everyday mobile app users; no special technical skills expected.  
  - **Objectives:**
    - Find items fast with clear prices and photos
    - Trust the other person via visible verification and ratings
    - Arrange safe meet-ups with minimal back-and-forth
    - Keep messages and personal info private
  - **Key requirements:**
    - Simple sign-in with university email
    - Quick listing flow
    - Search with useful filters
    - Real-time chat and alerts
    - Reservation with suggested campus locations
    - Visible reputation and easy report button

#### 2.2.2 Secondary Users
- **Admin reviewer (small moderation team)**  
  - **Expertise:** Staff or trusted students familiar with campus policies.  
  - **Objectives:** Act on reports quickly and fairly.  
  - **Key requirements:** Review queue with context and actions (hide, warn, suspend, restore), audit trail, low data exposure.

#### 2.2.3 Accessibility and Devices
- Works on common student phones.  
- Readable text, large tap targets, supports screen readers.  
- Low data usage and graceful behaviour on weak networks.

#### 2.2.4 Privacy and Trust Expectations
- Minimum personal data; verified badge without exposing emails publicly.  
- Clear retention and deletion rules.  
- Visible safety tips during chat and reservations.

#### 2.2.5 Wish List (future, subject to approval)
- In-app payments with Stripe Connect and dispute handling  
- Price suggestions when creating a listing  
- Ticket QR transfer and simple scanning tool  
- Calendar reminders for reservations  
- Featured spaces for campus-relevant services

---

#### (Future / Stretch Stakeholders – not in Year One scope)
- **Society officers and event reps**  
  - **Objective:** Manage last-minute ticket swaps and buyer lists with less admin.  
  - **Needed later:** Verified-student-only access for society accounts, clear society listing categories, optional attendee exports.

## 2.3 Operational Scenarios
The following scenarios illustrate typical end-to-end usage of UniXchange from the user’s point of view.

#### Scenario S1 – First-time student signs up and browses

1. A new student downloads UniXchange and opens the app.
2. They enter their university email address on the sign-in screen.
3. The system validates that the email domain is allowed and sends an OTP.
4. The student enters the OTP, is marked as verified and sees the home feed.
5. They scroll through recent listings, tap into an item, view photos and the seller’s reputation.
6. They close the app; their verified session is preserved for the next launch.

#### Scenario S2 – Seller posts a textbook and responds to interest

1. A verified student opens the app and navigates to “Create listing”.
2. They add photos of a textbook, set a price, category and short description, and choose a campus pickup area.
3. The system validates the fields, uploads and processes images, and sets the listing to **Active**.
4. Another student searches for the textbook and finds the listing in the results.
5. The buyer taps “Chat with seller” and sends a question.
6. The seller receives a push notification, opens the chat, and replies in real time.

#### Scenario S3 – Buyer arranges and completes an on-campus meet-up

1. In the chat thread, the buyer taps “Reserve meet-up” and proposes a time and campus location.
2. The seller receives the reservation request card, reviews it and accepts.
3. The system marks the listing as **Reserved**, sets an expiry time and shows a countdown to both users.
4. On the day of the meet-up, UniXchange sends a reminder notification.
5. After meeting and exchanging the item, both buyer and seller tap “Confirm exchange”.
6. The system closes the listing, records the completed exchange and prompts both parties to leave a rating.

#### Scenario S4 – Student reports a problematic listing

1. A student browsing listings sees an item that appears to be counterfeit or against campus policy.
2. They tap the “Report” button on the listing and select a reason (e.g. “Prohibited item”) with an optional comment.
3. The system records the report, calculates a risk score and temporarily hides the listing if the score is high.
4. The report appears in the admin review queue with relevant context (listing, user history, chat, previous reports).
5. The student later receives a notification if action was taken (e.g. listing removed).

#### Scenario S5 – Admin reviewer handles a report

1. An admin reviewer signs into the admin web UI.
2. They open the review queue, filter by “High risk” and pick the newly reported listing.
3. The reviewer examines the listing details, attached report information, and the seller’s history and reputation.
4. The reviewer decides the listing breaches policy, chooses “Remove listing and warn user”, and enters a short note.
5. The system hides the listing, sends a warning message to the seller, updates the audit trail and decrements their reputation if applicable.
6. Basic moderation statistics (e.g. number of removals per week) are updated for later export.

## 2.4 Constraints

#### 2.4.1 Project Tasks
<a id="fig-2-4-1"></a>
<p align="center"> 
  <img src="./res/UseCase_Diagram.png" alt="UniXchange UseCase Diagram" />
  <em>Figure 2.4.1 — UniXchange UseCase Diagram</em>
</p>

<br>

#### 2.4.2 Use Cases

| Field | Details |
|---|---|
|USE CASE|Verify Student|
|ACTOR|Student|
|GOAL|Get verified status to use the app|
|PRE-CONDITIONS|App installed; internet; student has a university email|
|BASIC FLOW|1) Enter university email<br>2) System checks domain<br>3) System sends OTP<br>4) User enters code<br>5) System verifies and marks profile verified|
|EXTENSIONS / VARIATIONS|Sign in with campus SSO instead of OTP|
|EXCEPTIONS / ERRORS|Invalid domain; wrong or expired code; email service down; SSO failure|
|ALTERNATIVE FLOW|Resend code and retry|

<br>

| Field | Details |
|---|---|
|USE CASE|Create, Edit, Close Listing|
|ACTOR|Student (Seller)|
|GOAL|Publish an item with photos and price and manage it|
|PRE-CONDITIONS|Verified student; internet; signed in|
|BASIC FLOW|1) Open create listing<br>2) Enter title, price, category, description<br>3) Add photos<br>4) Pick campus pickup<br>5) Submit — listing goes live; seller can edit or close later|
|EXTENSIONS / VARIATIONS|Draft save; duplicate from past listing|
|EXCEPTIONS / ERRORS|Invalid fields; image type/size blocked; storage error; network error|
|ALTERNATIVE FLOW|Cancel and discard draft|

<br>

| Field | Details |
|---|---|
|USE CASE|Search and Browse|
|ACTOR|Student (Buyer)|
|GOAL|Find relevant items quickly|
|PRE-CONDITIONS|Verified student; signed in|
|BASIC FLOW|1) Enter keyword<br>2) Apply filters<br>3) View results with seller reputation<br>4) Open a listing|
|EXTENSIONS / VARIATIONS|Sort by price or recency; saved searches|
|EXCEPTIONS / ERRORS|Empty or invalid query; backend unavailable|
|ALTERNATIVE FLOW|Browse by category without a search term|

<br>

| Field | Details |
|---|---|
|USE CASE|Chat about Listing|
|ACTOR|Student (Buyer and Seller)|
|GOAL|Discuss details and agree next steps|
|PRE-CONDITIONS|Verified students; listing exists|
|BASIC FLOW|1) Buyer taps chat on a listing<br>2) System creates thread for that listing<br>3) Users exchange messages<br>4) Read and delivered states show|
|EXTENSIONS / VARIATIONS|Send photo in chat; quick reply prompts|
|EXCEPTIONS / ERRORS|Listing closed; user blocked; network drop; message queue delay|
|ALTERNATIVE FLOW|Return to listing and pick another seller or item|

<br>

| Field | Details |
|---|---|
|USE CASE|Reserve Meet Up|
|ACTOR|Student (Buyer and Seller)|
|GOAL|Agree a time and campus location|
|PRE-CONDITIONS|Active chat; listing open|
|BASIC FLOW|1) Buyer proposes time & suggested campus spot<br>2) Seller accepts or counter-offers<br>3) System sets reservation with expiry and reminders|
|EXTENSIONS / VARIATIONS|Add to calendar; edit reservation|
|EXCEPTIONS / ERRORS|Time clash; location invalid; reservation expired|
|ALTERNATIVE FLOW|Cancel reservation and continue chat|

<br>

| Field | Details |
|---|---|
|USE CASE|Confirm Exchange and Rate|
|ACTOR|Student (Buyer and Seller)|
|GOAL|Close the deal and update reputation|
|PRE-CONDITIONS|Reservation exists; meet up completed|
|BASIC FLOW|1) Both press Confirm exchange<br>2) System closes listing<br>3) Each leaves a star rating + short comment<br>4) Reputation updates|
|EXTENSIONS / VARIATIONS|Edit rating within a short window|
|EXCEPTIONS / ERRORS|Only one party confirms; rating out of window; abuse detected and held|
|ALTERNATIVE FLOW|Mark no-show; reopen listing|

<br>

| Field | Details |
|---|---|
|USE CASE|Report User or Listing|
|ACTOR|Student|
|GOAL|Flag problematic content or behaviour|
|PRE-CONDITIONS|Signed in|
|BASIC FLOW|1) Tap Report<br>2) Pick reason and add notes or photo<br>3) Submit<br>4) System queues case for admin and may hide content if high risk|
|EXTENSIONS / VARIATIONS|Report from chat or profile|
|EXCEPTIONS / ERRORS|Repeated reports throttled; upload failure|
|ALTERNATIVE FLOW|Cancel report|

<br>

| Field | Details |
|---|---|
|USE CASE|Review Queue and Take Action|
|ACTOR|Admin Reviewer|
|GOAL|Resolve reports fairly and keep the platform safe|
|PRE-CONDITIONS|Admin account; active reports|
|BASIC FLOW|1) Open review queue<br>2) Inspect listing/user history & evidence<br>3) Approve / remove / warn / ban<br>4) Log action to audit trail<br>5) Notify involved users|
|EXTENSIONS / VARIATIONS|Escalate to supervisor; temporary holds|
|EXCEPTIONS / ERRORS|Missing evidence; concurrent update conflict|
|ALTERNATIVE FLOW|Dismiss report as not a breach|

<br>


## 3. Functional Requirements

Functional requirements are grouped by feature area. Criticality uses the following scale:

- **Must** – essential for a usable Year One system.
- **Should** – important but possible to defer if needed.
- **Could** – stretch or nice-to-have functionality.

Within each group, requirements are roughly ordered by priority.

### 3.1 Authentication and Student Verification

**FR-1 – Student email sign-in with OTP**  
- **Description:** The system shall allow a student to sign in by entering a university email address and a one-time numeric code sent to that address.  
- **Criticality:** Must  
- **Technical issues:** Integration with email/OTP provider; secure random code generation; user-friendly error messages if email fails.  
- **Dependencies:** Redis for OTP storage; Email/OTP provider; Use case *Verify Student*.

**FR-2 – Domain allow-list enforcement**  
- **Description:** The system shall accept only email domains from a configurable allow list (e.g. `@mail.dcu.ie`) for new sign-ups.  
- **Criticality:** Must  
- **Technical issues:** Central configuration of allowed domains; handling of future multi-campus deployments.  
- **Dependencies:** FR-1; Admin configuration.

**FR-3 – OTP expiry and one-time use**  
- **Description:** The system shall store each OTP with a short time-to-live (e.g. 10 minutes) and invalidate it immediately after a successful verification attempt.  
- **Criticality:** Must  
- **Technical issues:** Redis key expiry; race conditions if codes are tried in parallel.  
- **Dependencies:** FR-1; Redis.

**FR-4 – Session management with JWT**  
- **Description:** The system shall issue short-lived access tokens and longer-lived refresh tokens using JWT, and verify them on every authenticated API request.  
- **Criticality:** Must  
- **Technical issues:** Secure signing keys; token rotation; storage on device; logout handling.  
- **Dependencies:** FR-1; Security configuration.

### 3.2 Profiles and Identity

**FR-5 – Minimal profile view**  
- **Description:** The system shall provide a profile screen showing at minimum: display name, avatar, join date, verification badge, basic stats and reputation score.  
- **Criticality:** Must  
- **Technical issues:** Computing stats efficiently (e.g. completed deals, rating average).  
- **Dependencies:** PostgreSQL user records; FR-16.

**FR-6 – Edit profile**  
- **Description:** A verified student shall be able to update their avatar and a short “about” text from within the app.  
- **Criticality:** Should  
- **Technical issues:** Client-side validation; image upload for avatars; moderation of inappropriate content.  
- **Dependencies:** Object storage; Redis/image checks (if used).

### 3.3 Listings and Media Handling

**FR-7 – Create, edit and close listing**  
- **Description:** A verified student shall be able to create a listing with title, price, category, description and campus pickup area, and later edit or close it.  
- **Criticality:** Must  
- **Technical issues:** Validation of required fields and prices; consistent status transitions.  
- **Dependencies:** FR-4; PostgreSQL listings table.

**FR-8 – Listing lifecycle and visibility**  
- **Description:** The system shall support listing statuses *Draft*, *Active*, *Paused*, *Reserved* and *Closed*, and shall ensure only *Active* (and optionally *Reserved*) listings appear in search.  
- **Criticality:** Must  
- **Technical issues:** Business rules around when status changes are allowed; avoiding race conditions with reservations.  
- **Dependencies:** FR-7; FR-13.

**FR-9 – Listing photo upload**  
- **Description:** The system shall allow sellers to upload multiple photos per listing via signed URLs, validating file type, size and dimensions.  
- **Criticality:** Must  
- **Technical issues:** Generating signed URLs; client-side progress; upload failures and retries.  
- **Dependencies:** Object storage; Background worker for image processing.

**FR-10 – Media processing and storage**  
- **Description:** The system shall resize uploaded images, generate thumbnails, strip EXIF metadata and store media securely in object storage.  
- **Criticality:** Should  
- **Technical issues:** Asynchronous processing; storage costs; keeping URLs stable after re-processing.  
- **Dependencies:** FR-9; Background worker.

### 3.4 Search and Discovery

**FR-11 – Keyword search with filters**  
- **Description:** Students shall be able to search listings by keyword and filter results by category, price range, campus area and sort order (e.g. newest, price).  
- **Criticality:** Must  
- **Technical issues:** Full-text search configuration in PostgreSQL; handling of empty queries.  
- **Dependencies:** FR-7; PostgreSQL indexes.

**FR-12 – Pagination and ranking**  
- **Description:** The system shall paginate search results and apply a ranking strategy (e.g. text relevance, recency, basic popularity) to ensure relevant items appear first.  
- **Criticality:** Should  
- **Technical issues:** Efficient SQL queries; performance under load; cache invalidation.  
- **Dependencies:** FR-11.

### 3.5 Real-Time Chat and Notifications

**FR-13 – Start chat from listing**  
- **Description:** A buyer shall be able to start a chat about a listing, creating (or reusing) a thread between the buyer and seller for that listing.  
- **Criticality:** Must  
- **Technical issues:** Idempotent thread creation; handling closed listings or blocked users.  
- **Dependencies:** FR-4; FR-7; WebSocket gateway.

**FR-14 – Real-time messaging with delivery states**  
- **Description:** The system shall deliver messages over WebSockets with sent, delivered and read states, and shall queue messages for later delivery when a participant is temporarily offline.  
- **Criticality:** Must  
- **Technical issues:** Connection handling; message ordering; offline storage; presence tracking.  
- **Dependencies:** Redis; PostgreSQL messages table; FR-13.

**FR-15 – Push notifications**  
- **Description:** The system shall send push notifications for new chat messages, reservation events and important admin actions (e.g. listing removed).  
- **Criticality:** Should  
- **Technical issues:** Integration with Expo push service; device token management; respecting notification preferences.  
- **Dependencies:** FR-13; External push provider.

### 3.6 Reservations and Meet-ups

**FR-16 – Create and manage reservation**  
- **Description:** From a chat, a buyer shall be able to propose a reservation with time and campus location; the seller may accept or counter-offer, after which the listing is marked *Reserved* until completion or expiry.  
- **Criticality:** Must  
- **Technical issues:** Time-zone handling; prevention of double-booking; automatic expiry timers.  
- **Dependencies:** FR-13; FR-8; Redis timers; PostgreSQL reservations table.

**FR-17 – Reservation reminders and countdown**  
- **Description:** The system shall show a countdown to the meet-up time and send reminder notifications (e.g. 24 hours and 1 hour before) to both parties.  
- **Criticality:** Should  
- **Technical issues:** Scheduled jobs in background worker; users changing time or cancelling.  
- **Dependencies:** FR-16; Background worker; Push notifications.

### 3.7 Exchange Confirmation and Ratings

**FR-18 – Confirm exchange and close listing**  
- **Description:** After the scheduled meet-up, each party shall be able to tap “Confirm exchange”; when both have confirmed, the listing is closed and marked as completed.  
- **Criticality:** Must  
- **Technical issues:** Handling one-sided confirmations and timeouts; preventing duplicate confirmations.  
- **Dependencies:** FR-16; FR-8.

**FR-19 – Ratings and reputation**  
- **Description:** After an exchange, each party shall be prompted to leave a star rating and short comment, which will be incorporated into the user’s reputation score.  
- **Criticality:** Should  
- **Technical issues:** Simple but robust scoring model; abuse monitoring; optional short edit window.  
- **Dependencies:** FR-18; FR-5.

### 3.8 Safety, Reporting and Moderation

**FR-20 – Report content or user**  
- **Description:** Any signed-in student shall be able to report a listing, message or user by choosing a reason and optionally attaching notes or a photo.  
- **Criticality:** Must  
- **Technical issues:** Normalising reason categories; multiple reports on the same object; storage of evidence.  
- **Dependencies:** PostgreSQL reports table; Use case *Report User or Listing*.

**FR-21 – Risk scoring and auto-hide**  
- **Description:** The system shall assign a risk score to new reports and may automatically hide or hold high-risk listings or messages until reviewed.  
- **Criticality:** Should  
- **Technical issues:** Simple rule-based scoring; avoiding over-blocking; auditability.  
- **Dependencies:** FR-20; Admin tools.

**FR-22 – Abuse throttling and safety nudges**  
- **Description:** The system shall rate-limit repeated reporting and show safety tips in contexts such as first chat or setting a meet-up.  
- **Criticality:** Could  
- **Technical issues:** Redis rate limits; UX copy and placement; avoiding notification fatigue.  
- **Dependencies:** Redis; UI flows in chat and reservations.

### 3.9 Admin Review Dashboard

**FR-23 – Review queue with context**  
- **Description:** Admin reviewers shall have a web UI that lists open reports, supports filtering and sorting, and shows relevant context (listing, chat snippets, user history).  
- **Criticality:** Must  
- **Technical issues:** Secure admin authentication; efficient loading of related data.  
- **Dependencies:** FR-20; FR-21; RBAC.

**FR-24 – Admin actions and audit trail**  
- **Description:** From the review UI, admins shall be able to hide or restore content, warn or suspend users, and record a reason for each action, which is written to an audit log.  
- **Criticality:** Must  
- **Technical issues:** Concurrency (multiple admins acting at once); reversible actions; partial rollbacks.  
- **Dependencies:** FR-23; PostgreSQL audit tables.

**FR-25 – Moderation metrics export**  
- **Description:** The system shall provide basic moderation statistics (e.g. number of reports, removals, suspensions over time) and allow export to CSV or similar.  
- **Criticality:** Could  
- **Technical issues:** Aggregation queries; data anonymisation where needed.  
- **Dependencies:** FR-24.

### 3.10 Security and Privacy

**FR-26 – Role-based access control**  
- **Description:** The system shall enforce role-based access, ensuring that only admin reviewers can access moderation tools and that students can access only their own private data.  
- **Criticality:** Must  
- **Technical issues:** Per-record ACLs; secure role assignment; testing of access rules.  
- **Dependencies:** FR-4; All admin features.

**FR-27 – Rate limiting on sensitive endpoints**  
- **Description:** The system shall apply rate limits to sensitive operations such as OTP requests, login attempts, reporting and chat sends to reduce abuse and accidental overload.  
- **Criticality:** Must  
- **Technical issues:** Redis counters; clear error responses when limits are hit.  
- **Dependencies:** FR-1; FR-13; Redis.

**FR-28 – Data minimisation and retention**  
- **Description:** The system shall store only data required for the service and implement retention/deletion rules (e.g. account deletion, expired reservations, old logs) in line with campus/GDPR guidance.  
- **Criticality:** Should  
- **Technical issues:** Background data cleanup jobs; careful handling of soft vs hard deletes.  
- **Dependencies:** Background worker; database schema.

### 3.11 Stretch Features (Subject to Approval)

These requirements are **Could** level and only delivered if time and approvals permit.

**FR-29 – Ticket transfer with signed QR**  
- **Description:** For approved society tickets, the system shall support issuing a signed QR token that can be transferred once to another verified student and scanned once at the event door.  
- **Criticality:** Could (Stretch)  
- **Technical issues:** Signing and verification of tokens; one-time use enforcement; scanner UI.  
- **Dependencies:** Ticket data model; Background worker; External scanner app.

**FR-30 – AI price hint**  
- **Description:** When creating a listing, the system may suggest a non-binding price range based on similar items, clearly labelled as a hint only.  
- **Criticality:** Could (Stretch)  
- **Technical issues:** Simple model or rules; logging suggestions for later review; avoiding bias.  
- **Dependencies:** FR-7; Analytics or model service.

**FR-31 – Calendar reminder integration**  
- **Description:** For reservations, the app shall optionally offer “Add to calendar” and include date, time and location in the generated event.  
- **Criticality:** Could (Stretch)  
- **Technical issues:** Platform-specific calendar APIs; time-zone handling.  
- **Dependencies:** FR-16.


## 4. System Architecture

<a id="fig-4-1"></a>
<p align="center">
  <img src="./res/System_Arch.png" alt="UniXchange - System Architecture" />
  <em>Figure 4.1 — UniXchange system architecture.</em>
</p>

<br>
The UniXchange architecture follows a client–server model with a small number of clearly defined components:

- **Clients:** A React Native mobile app (for students) and a lightweight admin web UI consume a JSON/REST API for core operations such as authentication, listings, search, reservations and reports. The mobile app also connects to a WebSocket endpoint for chat and presence.
- **API service:** A Node.js/Express or FastAPI backend exposes REST endpoints, applies authentication and access control, and performs CRUD operations against PostgreSQL and Redis.
- **Chat gateway:** A Socket.IO component within the API service manages WebSocket connections, rooms per thread/listing, delivery acknowledgements and presence updates.
- **Background worker:** A separate worker process handles asynchronous tasks such as media processing, reminder scheduling, email/OTP sending and (optionally) ticket scan processing.
- **Data stores:** PostgreSQL stores durable data (users, listings, chats, reservations, ratings, tickets). Redis holds short-lived data such as OTPs, sessions, presence and rate-limit counters. An S3-compatible object store holds listing images and avatars via signed URLs.
- **External services:** The system integrates with an email/OTP provider, Expo push notifications and, subject to approval, optional university SSO and a ticket scanner app. Security concerns (TLS, JWT, RBAC, rate limiting and audit trail) are applied consistently across components.

## 5. High-Level Design
#### 5.1 Sequence Diagram For Real Time Messaging
<p align="center">
  <img src="./res/Sequence_Diagram_1.png" alt="Sequence Diagram" />
  <em>Figure 5.1 — Sequence Diagram For Real Time Messaging </em>
</p>

<br>

#### 5.2 Sequence Diagram For Sign + OTP
<p align="center">
  <img src="./res/Sequence_Diagram_2.png" alt="Sequence Diagram" />
  <em>Figure 5.2 — Sequence Diagram For Sign + OTP </em>
</p>

<br>

#### 5.3 Sequence Diagram Reserving Meeting
<p align="center">
  <img src="./res/Sequence_Diagram_3.png" alt="Sequence Diagram" />
  <em>Figure 5.3 —  Sequence Diagram Reserving Meeting </em>
</p>

<br>

## 6. Preliminary Schedule
The project is planned over two semesters. Semester 1 focuses on ideation, supervision, requirements and core marketplace foundations (verification, proposal, functional specification, architectural design, initial listings, media handling and search). Semester 2 delivers the interactive features (real-time chat, reservations, ratings, reporting and admin tools), followed by security hardening, testing, performance tuning, documentation, submission and expo preparation. Figures 6.1–6.3 show the detailed Gantt charts and task breakdown.

#### 6.1 Semester 1
<p align="center">
  <img src="./res/Gantt_Chart_Semester_1.jpg" alt="UniXchange Gantt Chart Semester 1" />
  <em>Figure 6.1 — UniXchange Gantt Chart Semester 1.</em>
</p>

<br>

#### 6.2 Semester 2
<p align="center">
  <img src="./res/Gantt_Chart_Semester2.jpg" alt="UniXchange Gantt Chart Semester 2" />
  <em>Figure 6.2 — UniXchange Gantt Chart Semester 2.</em>
</p>

<br>

#### 6.3 Project Tasks
<p align="center">
  <img src="./res/Gantt_Chart_Full_Details.png" alt="UniXchange tasks details" />
  <em>Figure 6.3 — UniXchange Tasks Details.</em>
</p>


## 7. Appendices

#### 7.1 PlantUML Code

##### 7.1.1 PlantUML code for UseCase Diagram (Fig 2.4.1)
<p align="center">
  <img src="./res/UseCase_Diagram_Code.png" alt="UseCase Diagram PlantUML code" />
</p>

##### 7.1.2 PlantUML code for System Architecture Diagram (Fig 4.1)
<p align="center">
  <img src="./res/System_Arch_Code.png" alt="System Architecture Diagram PlantUML code" />
</p>

##### 7.1.3 PlantUML code for Sequence Diagram — Real Time Messaging (Fig 5.1)
<p align="center">
  <img src="./res/Sequence_Diagram_code1.png" alt="Sequence Diagram" />
</p>

##### 7.1.4 PlantUML code for Sequence Diagram — Sign + OTP (Fig 5.2)
<p align="center">
  <img src="./res/Sequence_Diagram_code2.png" alt="Sequence Diagram" />
</p>

##### 7.1.5 PlantUML code for Sequence Diagram — Reserving Meeting (Fig 5.3)
<p align="center">
  <img src="./res/Sequence_Diagram_code3.png" alt="Sequence Diagram" />
</p>

<br>

#### 7.2 - Wireframe Drafts

#### 7.2.1 - Account + Verification
<p align="center">
  <img src="./res/Wireframe1.png" alt="App Wireframe" />
</p>

<br>

#### 7.2.2 - The Buyer Contacts A Seller
<p align="center">
  <img src="./res/Wireframe2.png" alt="App Wireframe" />
</p>

<br>

#### 7.2.3 - A Seller Creates A Listing
<p align="center">
  <img src="./res/Wireframe3.png" alt="App Wireframe" />
</p>

<br>

#### 7.2.4 - App Wireframe Workflow
<p align="center">
  <img src="./res/Wireframe_pathway.png" alt="App Wireframe Workflow" />
</p>

<br>

#### 7.3 - Strech Goals

#### 7.3.1 - Sequence Diagram - QR Code Transfer
<p align="center">
  <img src="./res/Stretch_Goal_Sequence.png" alt="Sequence Diagram" />
</p>

<br>