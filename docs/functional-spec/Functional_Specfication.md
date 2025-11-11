# Functional Specification Contents

## 0. Table of contents
A table of contents with page numbers indicated for all sections and headings should be included.

## 1. Introduction

### 1.1 Overview
UniXchange is a campus only marketplace for verified students. It addresses a simple need that current informal channels do not meet. Students already buy and sell books, electronics and society tickets, but activity is scattered, trust is uneven and arranging safe meet ups takes effort. UniXchange puts everything in one place with student verification, clear safety cues and light moderation so trading is faster, safer and easier.

At a high level the app lets a verified student create a listing with photos and a price, search and filter items, chat in real time with another student, reserve a meet up on campus and confirm the exchange with a short rating. An always visible report option supports quick escalation to an admin reviewer when something looks wrong. Payments are out of scope for this year so the project can focus on core engineering tasks such as real time messaging, search quality, reliability and basic dispute handling.

### 1.2 Business Context
UniXchange is designed for university marketplaces and can be adapted to other campuses following approval. In deployment, it would coordinate with the Students’ Union and Clubs & Societies for outreach, University IT and the DPO for SSO/GDPR, and Campus Security for safe meet-up guidance. Year one deliberately excludes payments and keeps data minimal. In future (subject to approval), we could add clearly labelled promotions, society tools like attendance exports, Stripe Connect for in-app payments, and a white-label version for other universities.

### 1.3 Glossary
Define any technical terms used in this document. Only include those with which the reader may not be familiar.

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
This section should describe a set of scenarios that illustrate, from the user's perspective, what will be experienced when utilizing the system under various situations.  
In the article “Inquiry-Based Requirements Analysis” (IEEE Software, March 1994), scenarios are defined as follows:  
In the broad sense, a scenario is simply a proposed specific use of the system. More specifically, a scenario is a description of one or more end-to-end transactions involving the required system and its environment. Scenarios can be documented in different ways, depending upon the level of detail needed. The simplest form is a use case, which consists merely of a short description with a number attached. More detailed forms are called scripts.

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
This section lists the functional requirements in ranked order. Functional requirements describe the possible effects of a software system, in other words, what the system must accomplish. Other kinds of requirements such as interface requirements, performance requirements, or reliability requirements describe how the system accomplishes its functional requirements.

As an example, each functional requirement could be specified in a format similar to the following:  
Description: a full description of the requirement.  
Criticality: describes how essential this requirement is to the overall system.  
Technical issues: describes any design or implementation issues involved in satisfying this requirement.  
Dependencies with other requirements: describes interactions with other requirements.  
Others as appropriate.

## 4. System Architecture

<a id="fig-4-1"></a>
<p align="center">
  <img src="./res/System_Arch.png" alt="UniXchange - System Architecture" />
  <em>Figure 4.1 — UniXchange system architecture.</em>
</p>

<br>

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

#### 7.1 - PlandUML Code

#### 7.1.1 - PlantUML code for [UseCase Diagram ](#fig-2-4-1)
<p align="center">
  <img src="./res/UseCase_Diagram_Code.png" alt="UseCase Diagram PlantUML code" />
</p>

<br>

#### 7.1.2 - PlantUML code for [System Architecture Diagram](#fig-4-1)
<p align="center">
  <img src="./res/System_Arch_Code.png" alt="System Architecture Diagram PlantUML code" />
</p>

<br>

#### 7.1.3 - PlantUML code for [Sequence Diagram For Real Time Messaging](#fig-41)
<p align="center">
  <img src="./res/Sequence_Diagram_code1.png" alt="Sequence Diagram" />
</p>

<br>

#### 7.1.4 - PlantUML code for [Sequence Diagram For Sign + OTP](#fig-41)
<p align="center">
  <img src="./res/Sequence_Diagram_code2.png" alt="Sequence Diagram" />
</p>

<br>

#### 7.1.4 - PlantUML code for [ Sequence Diagram Reserving Meeting](#fig-41)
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