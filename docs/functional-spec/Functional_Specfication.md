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

#### 2.1.1 Student verification
**Purpose:** admit only active students.  
**User actions:** enter university email, receive a one time code, submit code.  
**System behaviour:** check domain allow list, issue and store OTP in Redis with short expiry, verify code once, create or update user, set verified flag, show Verified badge.  

#### 2.1.2 User profiles
**Purpose:** give basic identity and trust signals.  
**User actions:** view profile, edit avatar and about.  
**System behaviour:** return minimal fields name, avatar url, join date, verification state, reputation.  

#### 2.1.3 Create and manage listings
**Purpose:** publish items for campus pickup.  
**User actions:** create edit pause close listing, upload photos.  
**System behaviour:** generate signed upload urls, validate content type and size, run light text and image checks, index listing for search, set status draft active paused closed.  

#### 2.1.4 Search and discovery
**Purpose:** help buyers find relevant items fast.  
**User actions:** search by keywords and filters category, price range, newest, campus area.  
**System behaviour:** full text search in Postgres with ranking and pagination, cache hot queries, return cards with photo and reputation badge.  

#### 2.1.5 Real time chat and notifications
**Purpose:** enable safe negotiation inside the app.  
**User actions:** open listing chat, send and receive messages.  
**System behaviour:** WebSocket room per listing conversation, delivery and read receipts, typing indicators, push notifications for new messages and reminders.  

#### 2.1.6 Reserve meet ups
**Purpose:** coordinate safe on campus handovers.  
**User actions:** propose time and suggested location, accept or decline, see countdown.  
**System behaviour:** create reservation with expiry timer, send reminders, block new offers while reserved, release on timeout.  

#### 2.1.7 Confirm exchange and rate
**Purpose:** close the loop and update reputation.  
**User actions:** both parties press Confirm exchange, leave a short rating.  
**System behaviour:** close listing when both confirm, handle one sided confirmations with gentle nudges, compute reputation score and update profiles.  

#### 2.1.8 Safety and reporting
**Purpose:** reduce risk and surface bad actors.  
**User actions:** report a listing, message, or user with a short reason and optional photo.  
**System behaviour:** risk score and auto hide when high, queue for review, track actions and outcomes, show safety nudges in chat and reservations.

#### 2.1.9 Admin review dashboard
**Purpose:** resolve reports quickly and consistently.  
**User actions:** filter queue, view context, hide or restore content, warn or suspend user.  
**System behaviour:** enforce role based access, record every decision, export simple metrics.  

#### 2.1.10 Media handling
**Purpose:** keep uploads safe and small.  
**System behaviour:** resize images, strip metadata, validate type and dimension, store via signed urls, generate thumbnails.  

#### 2.1.11 Security and privacy
**Purpose:** protect users and comply with policy.  
**System behaviour:** TLS everywhere, JWT access and refresh tokens, rate limiting and IP throttling, role based access, least privilege keys, data minimisation, clear retention and deletion rules.  

---

### Stretch functions subject to approval

#### 2.1.12 Ticket transfer with signed QR
**Purpose:** safe resale for society events.  
**System behaviour:** issue ticket as short lived signed token, scan once to mark used with an atomic update and an audit event.

#### 2.1.13 AI price hint
**Purpose:** guide fair pricing.  
**System behaviour:** on listing creation suggest a price range with confidence note, never block posting.

#### 2.1.14 Calendar sync
**Purpose:** reduce no shows.  
**System behaviour:** offer Add to calendar for reservations and send reminders.

#### 2.1.15 Society tools
**Purpose:** support event workflows.  
**System behaviour:** attendee export and simple attendance stats for approved society accounts.


### 2.2 User Characteristics and Objectives
Describes the features of the user community, including their expected expertise with software systems and the application domain. Explain the objectives and requirements for the system from the user's perspective. It may include a wish list of desirable characteristics, along with more feasible solutions that are in line with the business objectives.

### 2.3 Operational Scenarios
This section should describe a set of scenarios that illustrate, from the user's perspective, what will be experienced when utilizing the system under various situations.  
In the article “Inquiry-Based Requirements Analysis” (IEEE Software, March 1994), scenarios are defined as follows:  
In the broad sense, a scenario is simply a proposed specific use of the system. More specifically, a scenario is a description of one or more end-to-end transactions involving the required system and its environment. Scenarios can be documented in different ways, depending upon the level of detail needed. The simplest form is a use case, which consists merely of a short description with a number attached. More detailed forms are called scripts.

### 2.4 Constraints
Lists general constraints placed upon the design team, including speed requirements, industry protocols, hardware platforms, and so forth.

## 3. Functional Requirements
This section lists the functional requirements in ranked order. Functional requirements describe the possible effects of a software system, in other words, what the system must accomplish. Other kinds of requirements such as interface requirements, performance requirements, or reliability requirements describe how the system accomplishes its functional requirements.

As an example, each functional requirement could be specified in a format similar to the following:  
Description: a full description of the requirement.  
Criticality: describes how essential this requirement is to the overall system.  
Technical issues: describes any design or implementation issues involved in satisfying this requirement.  
Dependencies with other requirements: describes interactions with other requirements.  
Others as appropriate.

## 4. System Architecture
This section describes a high level overview of the anticipated system architecture showing the distribution of functions across potential system modules. Architectural components that are reused or third party should be highlighted.

## 5. High-Level Design
This section should set out the high level design of the system. It should include one or more system models showing the relationship between system components and the system and its environment. These might be object models, DFD, and similar.

## 6. Preliminary Schedule
This section provides an initial version of the project plan, including the major tasks to be accomplished, their interdependencies, and their tentative start and stop dates. The plan also includes information on hardware, software, and wetware resource requirements. The project plan should be accompanied by one or more PERT or GANTT charts.

## 7. Appendices
Specifies other useful information for understanding the requirements.
