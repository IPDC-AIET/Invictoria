# Event & Competition Management Platform — Complete Project Specification

## 1. Project Overview

This document outlines the complete functional and technical specification for an **Event & Competition Management Platform**. The platform streamlines college fests, hackathons, and multi-round competitions by combining user authentication, strict 2-member team formation with leader approval, Stripe payments, role-based volunteer management, privacy-enforced live scoreboards, automated event timing, digital certificates, notifications, and an AI chatbot.

---

## 2. User Roles & Access Control (RBAC)

Every person who creates an account starts as a base **`USER`**. From there, the system enforces clear role transitions to prevent conflicts of interest.

### 2.1 Role Lifecycle
1. **`USER` (Default on Signup):** Can browse events, view public announcements, view public rankings, ask the AI chatbot, and choose to register for an event.
2. **`PARTICIPANT` (Self-Transition):** Automatically assigned when a `USER` completes event registration (either by creating a new team or being accepted into an existing team).
3. **`VOLUNTEER` / Admin (Super Admin Promotion):** Any remaining `USER` who has **not** registered as a participant can be promoted by the `SUPER_ADMIN` to a `VOLUNTEER`.
   * *Conflict-of-Interest Rule:* A `PARTICIPANT` cannot be promoted to `VOLUNTEER`, and a `VOLUNTEER` cannot register as a `PARTICIPANT`.
4. **`SUPER_ADMIN` (Platform Owner):** Pre-seeded master account with unrestricted control over users, volunteers, events, payments, overrides, and platform settings.

### 2.2 Permissions Matrix

| Feature / Module | `USER` | `PARTICIPANT` | `VOLUNTEER` (Admin) | `SUPER_ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| **Login / Signup & Profile** | Yes | Yes | Yes | Yes |
| **Event Registration & Team Setup** | Yes | View Only | No | View / Manage All |
| **Stripe Registration Payment** | Yes | View Receipt | View Status | View Revenue / Refunds |
| **View Public Rankings (Leaderboard)** | Yes | Yes | Yes | Yes |
| **View Exact Scores** | No | **Own Team Only** | Yes (All Teams) | Yes (All Teams) |
| **Update Assigned Team Details** | No | No | Yes | Yes |
| **Update Other Teams' Details & Rankings** | No | No | Yes (Audit Logged) | Yes |
| **Manage Competitions & Rounds** | View Only | View Only | Update Round Status/Scores | Full CRUD |
| **Promote Users to Volunteers** | No | No | No | Yes |
| **Download Digital Certificates** | No | Own Certificate | No | Manage Templates / Issue |
| **Notifications & Announcements** | Receive / Read | Receive / Read | Post Event Updates | Broadcast Global Updates |
| **AI Chatbot** | Yes | Yes | Yes | Yes + Manage Knowledge Base |

---

## 3. Detailed Feature Specifications

### 3.1 Authentication & Security
* **Login & Registration:** Email/USN and password authentication using securely hashed passwords (`bcrypt` or `Argon2`).
* **Session Management:** JWT (Access + Refresh tokens) or secure `HttpOnly` cookies containing the user's `id` and `role`.
* **Route Protection:** Backend middleware must verify authentication and role permissions on every API endpoint. Frontend route guards should only be used for UX, never as the sole security layer.

### 3.2 Event Registration & 2-Member Team Workflow
* **Registration Form Fields:**
  * `Full Name` (Required)
  * `USN` (University Seat Number — Required, Unique)
  * `Department` (Required, e.g., CSE, ISE, ECE, AIML)
  * `Contact Number` (Required, 10-digit validated)
  * `Team Name` (Required)
* **Strict Team Size Limit:** Maximum **2 members** per team (`Team Leader` + `Member 2`).
* **Create vs. Join Team Logic:**
  1. As the user types a `Team Name`, the system checks if that team already exists for the event.
  2. **Case A — Team Name Does Not Exist:**
     * The user sees a **"Create Team & Register"** button.
     * Upon submission, the team is created with the user as `Team Leader` (1/2 slots filled).
  3. **Case B — Team Name Exists & Has 1 Member (1/2):**
     * The UI dynamically switches to a **"Request to Join Team"** button.
     * Clicking it creates a `PENDING` join request and immediately sends a notification to the `Team Leader`.
     * **Team Leader Action:**
       * **Accept:** The requester is added as `Member 2`, the team status becomes `FULL` (2/2), the requester's role updates to `PARTICIPANT`, and any other pending join requests for that team are automatically rejected.
       * **Reject:** The requester receives a rejection notification and is free to create a new team or request to join another team.
  4. **Case C — Team Name Exists & Has 2 Members (2/2):**
     * Display `"This team is already full"` and disable the join button.

### 3.3 Payment Gateway (Stripe)
* **Integration Method:** Stripe Checkout Sessions (handles cards, UPI, wallets, and PCI compliance securely).
* **Payment Flow:**
  1. Registration record is initialized with `payment_status = PENDING`.
  2. User is redirected to the Stripe Checkout page.
  3. **Webhook Verification (Critical):** Backend listens for the Stripe `checkout.session.completed` webhook event. Only after verifying the Stripe webhook signature does the backend mark `payment_status = PAID` and finalize the registration.
  4. Receipts and payment history are accessible in the Participant Dashboard; revenue summaries are visible in the Super Admin Dashboard.
* *Configuration Choice:* Configure whether the **Team Leader pays once for the whole team** or **each participant pays individually** before their spot is confirmed.

### 3.4 Competition, Round Management & Automated Event Timing
* **Hierarchy:** `Event` $\rightarrow$ `Rounds` (e.g., Round 1: Quiz, Round 2: Coding, Round 3: Finals).
* **Automated Timing ("Done" Status):**
  * Each event and round stores explicit `start_time` and `end_time` timestamps (in UTC, rendered in local time).
  * **Before `start_time`:** Event status is `UPCOMING` / `OPEN`. Registration and team modifications are allowed.
  * **At or After `start_time`:** The system automatically evaluates `current_time >= start_time` and displays the event/option as **`Done`** (or `Started / Locked`). Registration buttons and team join options are automatically disabled.
  * *Enforcement:* Validate `current_time < start_time` on the backend as well so users cannot submit registrations via direct API calls after an event has started.

### 3.5 Live Scoreboard & Privacy Enforcement
* **Core Privacy Rule:**
  * **Rankings** (`Rank #1`, `Rank #2`, etc. with Team Name) are **public** and visible to everyone.
  * **Exact Scores** (points per round, total score, judge remarks) are **private** and visible **only to the members of that specific team**, along with `VOLUNTEER`s and the `SUPER_ADMIN`.
* **Backend Data Filtering (Mandatory):**
  * Never send all teams' scores to the frontend and hide them with CSS/JavaScript (users can inspect network responses in DevTools).
  * The API endpoint `GET /api/scoreboard` inspects the requesting user's token:
    * For `USER` or unauthenticated viewers: Strip the `score` field from all team objects.
    * For `PARTICIPANT`: Attach the `score` and round breakdown **only** to the object matching the participant's `team_id`; set `score: null` (or omit it) for all other teams.
    * For `VOLUNTEER` and `SUPER_ADMIN`: Return full score and ranking data for all teams.
* **Real-Time Updates:** Use WebSockets (Socket.io) or short polling so rank changes reflect immediately on the scoreboard.

### 3.6 Volunteer (Admin) Dashboard & Audit Logging
* **Team Assignment:** `SUPER_ADMIN` assigns specific teams to each `VOLUNTEER` for coordination, attendance, and detail verification.
* **Cross-Team Management:** As required, volunteers can update details for their assigned teams **and** modify details/rankings of other teams during the competition.
* **Audit Trail (Safeguard):** Every update made by a volunteer automatically records `updated_by` (Volunteer ID), `previous_value`, `new_value`, and `timestamp` in an `audit_logs` table so the `SUPER_ADMIN` can review or revert changes if disputes arise.

### 3.7 Announcements & Unified Notification System
* **Global & Event Announcements:** `SUPER_ADMIN` can broadcast platform-wide announcements; `VOLUNTEER`s can post event-specific updates (tagged as `Info`, `Urgent`, or `Schedule Change`).
* **Notification Bell (For Everyone):** Every logged-in user has a notification inbox showing:
  * Platform/event announcements (broadcast to all users).
  * Team join requests (sent to Team Leaders).
  * Join request accepted/rejected alerts (sent to Requesters).
  * Role promotion alerts (sent when promoted to Volunteer).
  * Score/rank update alerts and certificate availability alerts.

### 3.8 Participant Digital Certificates
* **Automated Generation:** Once an event is marked completed, participants can download their personalized PDF certificate directly from their dashboard.
* **Dynamic Fields:** Participant Name, USN, Department, Team Name, Event Title, Achievement/Rank (e.g., *Winner*, *Runner-Up*, or *Participant*), Issue Date, and a unique `verification_code`.
* **Verification:** Include a QR code on the PDF pointing to a public `/verify/:verification_code` page to prove authenticity.

### 3.9 AI Chatbot Assistant
* **Availability:** Accessible as a floating chat widget across the platform for all users.
* **Capabilities:** Answers questions about event schedules, whether an event is `Done` or open, 2-member team rules, registration steps, venue details, and general FAQs.
* **Architecture:** Connect an LLM API (e.g., Gemini API) with a lightweight Retrieval-Augmented Generation (RAG) or dynamic system prompt that injects live data from the `events_rounds` and `announcements` tables so answers are always accurate and up to date.

---

## 4. Database Schema Design (Relational / PostgreSQL)

### `users`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` / `SERIAL` | Primary Key |
| `name` | `VARCHAR(100)` | Not Null |
| `usn` | `VARCHAR(20)` | Unique, Not Null |
| `department` | `VARCHAR(50)` | Not Null |
| `contact_number` | `VARCHAR(15)` | Not Null |
| `email` | `VARCHAR(120)` | Unique, Not Null |
| `password_hash` | `TEXT` | Not Null |
| `role` | `ENUM` | `'USER'`, `'PARTICIPANT'`, `'VOLUNTEER'`, `'SUPER_ADMIN'` (Default: `'USER'`) |
| `created_at` | `TIMESTAMP` | Default `NOW()` |

### `events`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `title` | `VARCHAR(150)` | Not Null |
| `description` | `TEXT` | Event rules & overview |
| `registration_fee` | `INTEGER` | Stored in smallest currency unit (e.g., paise/cents) |
| `start_time` | `TIMESTAMP` | Controls automatic `'DONE'` flip |
| `end_time` | `TIMESTAMP` | Event end timestamp |
| `is_completed` | `BOOLEAN` | Enables certificate generation when `TRUE` |

### `teams`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `event_id` | `UUID` | Foreign Key $\rightarrow$ `events.id` |
| `team_name` | `VARCHAR(100)` | Unique per `event_id` |
| `leader_id` | `UUID` | Foreign Key $\rightarrow$ `users.id` (Not Null) |
| `member_2_id` | `UUID` | Foreign Key $\rightarrow$ `users.id` (Nullable; enforces max 2 members) |
| `assigned_volunteer_id` | `UUID` | Foreign Key $\rightarrow$ `users.id` (Nullable) |
| `payment_status` | `ENUM` | `'PENDING'`, `'PAID'`, `'FAILED'` |
| `stripe_session_id` | `VARCHAR(255)` | Nullable |

### `team_join_requests`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `team_id` | `UUID` | Foreign Key $\rightarrow$ `teams.id` |
| `requester_id` | `UUID` | Foreign Key $\rightarrow$ `users.id` |
| `status` | `ENUM` | `'PENDING'`, `'ACCEPTED'`, `'REJECTED'` |
| `created_at` | `TIMESTAMP` | Default `NOW()` |

### `rounds`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `event_id` | `UUID` | Foreign Key $\rightarrow$ `events.id` |
| `round_number` | `INTEGER` | e.g., 1, 2, 3 |
| `title` | `VARCHAR(100)` | e.g., "Qualifier", "Finals" |
| `start_time` | `TIMESTAMP` | Auto-locks round when started |
| `end_time` | `TIMESTAMP` | Round end time |

### `scores`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `team_id` | `UUID` | Foreign Key $\rightarrow$ `teams.id` |
| `round_id` | `UUID` | Foreign Key $\rightarrow$ `rounds.id` |
| `points` | `NUMERIC(10,2)` | Private to team, volunteers, and super admin |
| `rank` | `INTEGER` | Publicly visible ranking |
| `updated_by` | `UUID` | Foreign Key $\rightarrow$ `users.id` (Volunteer/Super Admin) |
| `updated_at` | `TIMESTAMP` | Default `NOW()` |

### `notifications`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `user_id` | `UUID` | Nullable (`NULL` = Global Announcement for everyone) |
| `title` | `VARCHAR(150)` | Not Null |
| `message` | `TEXT` | Not Null |
| `type` | `ENUM` | `'ANNOUNCEMENT'`, `'JOIN_REQUEST'`, `'SCORE_UPDATE'`, `'SYSTEM'` |
| `is_read` | `BOOLEAN` | Default `FALSE` |
| `created_at` | `TIMESTAMP` | Default `NOW()` |

### `certificates`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `user_id` | `UUID` | Foreign Key $\rightarrow$ `users.id` |
| `event_id` | `UUID` | Foreign Key $\rightarrow$ `events.id` |
| `verification_code` | `VARCHAR(64)` | Unique hash for QR verification |
| `achievement_label` | `VARCHAR(50)` | e.g., `"1st Place"`, `"Participant"` |
| `issued_at` | `TIMESTAMP` | Default `NOW()` |

### `audit_logs`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key |
| `actor_id` | `UUID` | Foreign Key $\rightarrow$ `users.id` |
| `action` | `VARCHAR(100)` | e.g., `"UPDATE_RANK"`, `"UPDATE_TEAM_DETAILS"` |
| `target_team_id` | `UUID` | Foreign Key $\rightarrow$ `teams.id` |
| `changes_json` | `JSONB` | Stores `{ before, after }` |
| `created_at` | `TIMESTAMP` | Default `NOW()` |

---

## 5. Core REST API Endpoints

### Authentication
* `POST /api/auth/signup` — Register a new `USER` account.
* `POST /api/auth/login` — Authenticate and issue JWT/session.
* `GET /api/auth/me` — Fetch current logged-in user profile and role.

### Teams & Registration
* `GET /api/teams/check?eventId=...&name=...` — Check if a team name exists and return slot count (`0/2`, `1/2`, or `2/2`).
* `POST /api/teams/create` — Create a new team (sets user as Leader & `PARTICIPANT`).
* `POST /api/teams/:teamId/join-request` — Send a request to join a 1/2 team.
* `PATCH /api/teams/join-requests/:requestId` — Leader accepts or rejects a join request.

### Payments (Stripe)
* `POST /api/payments/create-checkout-session` — Generate Stripe Checkout URL.
* `POST /api/payments/webhook` — Stripe webhook handler to confirm payment.

### Events, Rounds & Scoreboard
* `GET /api/events` — List all events with computed status (`OPEN` vs. `DONE` based on `start_time`).
* `POST /api/events` — Create event/rounds (`SUPER_ADMIN`).
* `GET /api/scoreboard/:eventId` — Returns public rankings + role-filtered private scores.
* `PATCH /api/scores/:teamId` — Update team details, points, or rankings (`VOLUNTEER` / `SUPER_ADMIN`, writes to `audit_logs`).

### Admin & Super Admin Management
* `GET /api/admin/eligible-volunteers` — List non-participating `USER`s (`SUPER_ADMIN`).
* `PATCH /api/admin/promote/:userId` — Promote `USER` to `VOLUNTEER` (`SUPER_ADMIN`).
* `PATCH /api/admin/assign-team` — Assign a team to a `VOLUNTEER` (`SUPER_ADMIN`).
* `GET /api/admin/audit-logs` — View all volunteer edits (`SUPER_ADMIN`).

### Notifications, Certificates & Chatbot
* `GET /api/notifications` — Fetch global announcements + user-specific notifications.
* `POST /api/announcements` — Broadcast new announcement (`VOLUNTEER` / `SUPER_ADMIN`).
* `GET /api/certificates/my` — Download participant's PDF certificate.
* `GET /api/certificates/verify/:code` — Public certificate verification endpoint.
* `POST /api/chatbot/ask` — Send user query to AI assistant with live event context.

---

## 6. Recommended Tech Stack

* **Frontend:** React (Vite) or Next.js + Tailwind CSS + Lucide Icons
* **Backend:** Node.js (Express or NestJS) *or* Python (FastAPI)
* **Database & ORM:** PostgreSQL with Prisma (Node.js) or SQLAlchemy (Python)
* **Payments:** Stripe Checkout + Stripe CLI (for local webhook testing)
* **Real-Time:** Socket.io (for live scoreboard & instant notifications)
* **PDF Certificates:** Puppeteer (HTML-to-PDF) or PDFKit + `qrcode` library
* **AI Chatbot:** Google Gemini API (using live DB context + FAQ prompt)

---

## 7. Phased Development Roadmap

1. **Phase 1 — Auth, Roles & Database Setup**
   * Set up PostgreSQL schema, Auth APIs, RBAC middleware, and basic dashboards for User, Volunteer, and Super Admin.
   * Implement Super Admin's ability to promote non-participating users to Volunteers.
2. **Phase 2 — Registration, 2-Member Teams & Automated Timing**
   * Build the registration form (Name, USN, Dept, Contact, Team Name) with live team lookup.
   * Implement the Join Request $\rightarrow$ Leader Accept/Reject workflow with database row locking.
   * Add automated `start_time` checks that flip events to **`Done`**.
3. **Phase 3 — Stripe Payments & Notifications**
   * Integrate Stripe Checkout and webhook verification.
   * Build the unified Notification Bell and Announcement broadcasting system.
4. **Phase 4 — Rounds, Volunteer Controls & Privacy-Enforced Scoreboard**
   * Build the Competition/Round manager and Volunteer scoring panel with audit logging.
   * Build the live Scoreboard enforcing **public rankings / private scores** at the API level.
5. **Phase 5 — Certificates & AI Chatbot**
   * Build the dynamic PDF certificate generator and `/verify/:code` page.
   * Integrate the AI Chatbot fed with live event schedules and FAQs.

---

## 8. Critical Edge Cases & Security Checklist

* **Race Condition on 2nd Team Slot:** If a Team Leader clicks "Accept" on two pending join requests simultaneously, use a **database transaction** (`SELECT ... FOR UPDATE`) to ensure `member_2_id` is only filled once and all remaining requests are auto-rejected.
* **Score Privacy Leak Prevention:** Always strip other teams' `points` in the backend controller before serializing JSON—never rely on frontend conditional rendering alone.
* **Time Manipulation:** Always compare `start_time` against **server time**, not the user's browser clock, when determining if an event is `Done`.
* **Stripe Webhook Spoofing:** Always verify the `stripe-signature` header using your webhook secret before marking any team as `PAID`.
* **Volunteer Conflict of Interest:** Enforce a backend check preventing any `PARTICIPANT` from being promoted to `VOLUNTEER` and vice versa.