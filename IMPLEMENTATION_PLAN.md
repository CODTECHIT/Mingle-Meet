# Mingle — Production Backend & Infrastructure Implementation Plan

> **Architecture Goal:** Production-grade, horizontally scalable, ACID-safe backend and real-time platform supporting 1,000s of concurrent users with **zero demo data**, **zero hardcoded workflows**, **zero local file storage**, and **100% S3 private media storage** (completely invisible to end users).

---

## Active Environments & Endpoints

| Component | Current URL / Identifier | Notes |
| :--- | :--- | :--- |
| **Frontend (User App)** | `https://mingle-meet-ruby.vercel.app/` | Active HTTPS origin & payment/email callback base |
| **Frontend (Admin Console)** | `https://mingle-meet-ruby.vercel.app/admin` | Active Admin HTTPS origin & staff login callback |
| **Backend Server (AWS EC2)** | `16.112.140.28` (`ap-south-2`, `t3.small`, Ubuntu 26.04) | Nginx + SSL + PM2 Cluster + Node.js + Express + Socket.IO |
| **Media Bucket (AWS S3)** | `mingle-codtech-mediauploads` (`ap-south-2`) | Private bucket (`Block all public access` ON, CORS enabled for `mingle-meet-ruby.vercel.app`) |
| **Custom Domain** | *Pending* | Controlled via `FRONTEND_URL` & `CORS_ORIGINS` env vars for instant domain swap later |

---

## Non-Negotiable Production Rules

1. **Zero Demo Fallbacks & Hardcoded Data:**
   - Remove `src/data/profiles.json`, `src/data/seedActivity.json`, `buildInitialState()`, `loginAsDemo()`, `approveVerificationForDemo()`, and hardcoded admin/staff passwords from runtime code.
   - Only static platform configuration (Subscription Plans, Gift Catalog, Commission Rules, Legal Docs) is seeded idempotently into PostgreSQL via `prisma/seed.ts`.
2. **100% S3 Media Storage (No Local Storage):**
   - Every image, video, voice note, banner, avatar, and 18+ KYC document/selfie uploads directly from browser → S3 using backend-issued **Pre-Signed `PUT` URLs** and is read via **Pre-Signed `GET` URLs** (or CloudFront signed URLs once activated).
   - Never store base64 images or local file paths in PostgreSQL or `localStorage`.
3. **No S3/AWS Wording in UI:**
   - Frontend upload states only display neutral user-friendly text (e.g., *"Uploading photo..."*, *"Saving profile..."*, *"Submitting verification..."*).
4. **HTTPS Callback & CORS Discipline:**
   - Backend CORS, cookie `SameSite`/`Secure`, password-reset links, and payment/webhook callbacks use `https://mingle-meet-ruby.vercel.app` until the custom domain is provided.

---

## Phase 1: Backend Foundation, Database Schema & S3 Media Service

### Deliverables
- Scaffold `server/` (Node.js 22 + TypeScript + Express + Helmet + CORS + Rate Limiter + Zod).
- Configure **PostgreSQL + Prisma ORM** schema (`server/prisma/schema.prisma`) covering all domain models:
  - **Auth & Users:** `User`, `StaffAdmin`, `RefreshToken`, `OtpCode`
  - **Profiles & KYC:** `FemaleProfile`, `Verification` (`pending | verified | reverification | rejected`, `reviewReason`), `MediaAsset`
  - **Social & Real-Time:** `Follow`, `Like`, `Conversation`, `Message`, `LiveSession`, `LiveComment`, `GroupRoom`, `CallRecord`
  - **Finances (ACID):** `Wallet`, `Transaction`, `Payout`, `Plan`, `Subscription`, `CoinPack`, `Gift`, `CommissionRule`
  - **Operations & Safety:** `Booking`, `Availability`, `Report`, `Block`, `SupportTicket`, `Banner`, `Notification`, `LegalDoc`, `AuditLog`
- Implement **S3 Media Service** (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`):
  - `POST /api/v1/media/upload-url` — validates MIME type & max size, returns 60s Pre-Signed `PUT` URL + `objectKey`.
  - `POST /api/v1/media/confirm` — verifies object exists in S3 (`HeadObject`) and registers `MediaAsset`.
  - `GET /api/v1/media/view-url?key=...` — enforces RBAC (e.g., `kyc/*` restricted to owner or Admin with `female_approvals` permission) and returns short-lived Pre-Signed `GET` URL.
- Implement **Auth & RBAC**:
  - `POST /api/v1/auth/register` (Male & Female onboarding, age 18+ validation, KYC S3 keys)
  - `POST /api/v1/auth/login` (User + Admin + Staff login with `bcrypt` + JWT Access Token + HttpOnly Refresh Cookie)
  - `POST /api/v1/auth/refresh` & `POST /api/v1/auth/logout`
  - `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/verify-otp`, `POST /api/v1/auth/reset-password` (real 6-digit OTP via AWS SES / SMTP + Redis TTL)

---

## Phase 2: Core App APIs, Finances & Real-Time Engine

### Deliverables
- **Discovery & Profiles:**
  - `GET /api/v1/creators` (pagination, search, city, online/live/busy/offline status, distance opt-in)
  - `GET /api/v1/creators/:id`, `PATCH /api/v1/creators/me`, `POST /api/v1/creators/me/status` (`online` / `offline`)
  - `POST /api/v1/creators/:id/follow`, `POST /api/v1/creators/:id/like`, `POST /api/v1/creators/:id/rate`
- **Subscriptions, Coin Packs & Virtual Gifts (ACID Transactions):**
  - `GET /api/v1/plans`, `POST /api/v1/payments/checkout` (Razorpay/Cashfree order creation with callback `https://mingle-meet-ruby.vercel.app/`)
  - `POST /api/v1/payments/webhook` (HMAC signature verification → activates `Subscription` or credits `Wallet.coinsBalance`)
  - `POST /api/v1/gifts/send` (atomic DB transaction: debit male `coinsBalance`, credit female `earningsInrBalance` minus `CommissionRule`, insert `Transaction` logs)
- **Bookings & Meet-Up Profiles:**
  - `GET /api/v1/bookings`, `POST /api/v1/bookings`, `PATCH /api/v1/bookings/:id/status` (`confirmed | completed | cancelled`)
  - `PUT /api/v1/availability` (creator availability, dates, location, rates)
- **Withdrawals & Creator Earnings:**
  - `GET /api/v1/wallet`, `POST /api/v1/payouts/request` (atomic debit + `processing` payout creation)
- **Real-Time Socket.IO + Redis Adapter:**
  - Real-time **Chats** (`chat:send`, `chat:read`, typing indicators)
  - **Voice/Video Calls & Random Connect** (server verifies active subscription + creator `online` status, sets creator `busy` on call start, restores `online`/`offline` on end)
  - **Live Streaming & Group Rooms** (viewer count, live comments auto-scroll, in-stream gifting)
- **Safety & Support:**
  - `POST /api/v1/reports`, `POST /api/v1/blocks`, `DELETE /api/v1/blocks/:targetId`
  - `GET /api/v1/support/tickets`, `POST /api/v1/support/tickets`

---

## Phase 3: Admin Console APIs & RBAC Enforcement

### Deliverables
- **Role-Based Access Control (RBAC):**
  - Super Admin + Staff (`Operations`, `Finance`, `Moderation`, `Support`) enforced server-side against `StaffAdmin.allowedSections[]`.
- **Admin Endpoints (`/api/v1/admin/*`):**
  - `GET /api/v1/admin/dashboard` (real SQL aggregations by timeframe: `Today`, `Yesterday`, `This Week`, `This Month`, `This Year`, `All Time`)
  - `GET/PATCH/DELETE /api/v1/admin/users` (Male Customers + coin adjustments logged in `AuditLog`)
  - `GET/PATCH/DELETE /api/v1/admin/creators`
  - `GET /api/v1/admin/approvals` & `PATCH /api/v1/admin/approvals/:creatorId` (`verified | rejected | reverification` + `reviewReason` + email/notification trigger)
  - `GET/POST/PATCH/DELETE /api/v1/admin/plans`, `/gifts`, `/coin-packs`, `/banners`, `/announcements`, `/legal`, `/staff`, `/group-rooms`
  - `GET/PATCH /api/v1/admin/payouts/:id` (`Approve & Pay` / `Reject & Refund` inside atomic DB transaction)
  - `GET/PATCH /api/v1/admin/reports/:id`, `/support/:id`, `/bookings/:id`, `/commission-rules`
  - `GET /api/v1/admin/exports/:dataset` (server-generated CSV downloads + `AuditLog` tracking)

---

## Phase 4: Frontend Production Migration (Zero Demo / Zero LocalStorage)

### Deliverables
- Create `src/services/apiClient.ts` and `src/services/mediaUpload.ts` (Pre-Signed S3 upload helper with neutral UI progress states).
- Replace `MingleRepository` (`localStorage` + JSON seeds) in `src/context/AppContext.tsx` and `src/admin/AdminApp.tsx` with live API calls and Socket.IO subscriptions.
- Remove `src/data/profiles.json`, `src/data/seedActivity.json`, `loginAsDemo`, `approveVerificationForDemo`, and all hardcoded credentials/OTP previews.
- Update Vercel environment variables (`VITE_API_BASE_URL`, `VITE_SOCKET_URL`) on `https://mingle-meet-ruby.vercel.app`.

---

## Phase 5: AWS EC2 Deployment, Nginx, SSL & Load Verification

### Deliverables
- **EC2 Provisioning (`16.112.140.28`):**
  - Install Node.js 22 LTS, PostgreSQL 16, Redis 7, Nginx, PM2, and Certbot.
  - Configure `/var/www/mingle-api/.env` (`chmod 600`) with PostgreSQL, Redis, JWT secrets, AWS S3 keys, SES/SMTP, and `CORS_ORIGINS=https://mingle-meet-ruby.vercel.app`.
  - Configure `ecosystem.config.cjs` (PM2 2-instance cluster) + Nginx reverse proxy (`client_max_body_size 15M`, WebSocket `Upgrade` headers, rate limiting).
  - Run `npx prisma migrate deploy` and `npx prisma db seed` (config tables only).
- **Security & Domain Cutover:**
  - Restrict EC2 Security Group SSH (`22`) to admin IP once deployed.
  - When custom domain is purchased, add DNS `A` record → `16.112.140.28`, issue Let's Encrypt SSL (`certbot --nginx`), and update `FRONTEND_URL` / `CORS_ORIGINS` / S3 CORS.
- **Verification Checklist:**
  - Male & Female signup + 18+ KYC upload to S3 (no S3 text shown in UI).
  - Admin login, KYC Approve / Reject / Re-verification with reason visible to creator.
  - Subscription purchase, gift transfer, wallet update, withdrawal approval/refund.
  - Real-time chat, voice/video call busy status, live stream comments, and Forgot Password email OTP.
