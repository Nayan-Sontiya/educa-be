# UtthanAI — Backend API Server

> **Robust School Management Engine** — Built on Node.js, Express, and MongoDB, supplying unified APIs to the web dashboard and mobile application.

This directory houses the RESTful API Server for the **UtthanAI** platform. It centralizes all application business logic, handles interactions with MongoDB, and coordinates third-party services like OpenAI, Razorpay, Meta API, and Firebase.

---

## 🚀 Key Modules & Integrations

### 1. Authentication & Role-Based Access Control (RBAC)
- **RBAC**: Enforces api routing permissions across roles: `admin` (Platform Super Admin), `school_admin` (School Admin), `teacher`, `counsellor`, `parent`, and `student`.
- **JWT Issuance**: Secure login generates JWT authentication tokens containing user contexts.
- **Student & Parent Credentials**: Automated alphanumeric username generators handle credentials for students and parents, meaning they do not require email accounts.
- **Firebase Phone Verification**: Resolves OTP verification requests on user registrations and updates.

### 2. AI Student Portfolio Analysis (`utils/aiAnalysis.js`)
- **Holistic Analysis**: Gathers academic marks, behavior scales (discipline, respect, attention, etc.), skill development, and wellbeing indicators.
- **OpenAI Integration**: Calls `gpt-4o-mini` to compile weekly scores and output empathetic, constructive, and actionable bullets for parents and teachers.
- **Fallback Engine**: Localized algorithms generate default performance reviews if the OpenAI API is offline or limits are exceeded.

### 3. Razorpay Subscription & Licensing (`utils/razorpayService.js`)
- **Flexible Billing Plans**: Syncs monthly, quarterly, and yearly pricing structures directly from the Razorpay dashboard.
- **Automatic Enforcement**: A custom middleware (`subscriptionAccess.js`) audits active student counts against purchased licenses, gracefully blocking or allowing school admin API writes.
- **Webhooks**: Express handler receives raw JSON requests from Razorpay webhooks to process subscription activations, renewals, charges, and cancellations.

### 4. Notifications & Emails
- **Emails (Resend & SMTP)**: Uses [Resend](https://resend.com/) or Nodemailer SMTP configurations to send rich HTML transactional emails (e.g., signup approvals, invoice confirmations).
- **WhatsApp Cloud API**: Integrates Meta's WhatsApp Cloud API for automated notifications (e.g. attendance updates, critical notice alerts).
- **Firebase Admin SDK**: Performs backend-verified mobile verification and push notifications.

### 5. Automated Background Tasks (Cron Jobs)
- **Teacher Attendance**: Runs daily at specified hours (`cron/markTeachersAbsent.js`) to mark teachers absent if they have not checked in.
- **Subscription Management**: Nightly sweeps (`cron/subscriptionJobs.js`) to update plan expiry timelines, grace periods, and trial states.

---

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Web Framework**: Express.js (v5)
- **Database**: MongoDB with Mongoose ODM (v8)
- **AI Engine**: OpenAI API Node SDK
- **Payment Gateway**: Razorpay Node SDK
- **Email Delivery**: Resend SDK & Nodemailer (SMTP)
- **File Uploads**: Cloudinary Node SDK & Multer (local disk fallback)
- **Verification**: Firebase Admin SDK
- **Logging**: Morgan HTTP logger

---

## 📂 Project Structure

```
educa-be/
├── assets/                 # Platform brand images (logos, stamps)
├── config/                 # Database connector files (db.js)
├── controllers/            # Controller layers handling request inputs and outputs
├── cron/                   # Node-cron schedule task definitions
├── middleware/             # Express middlewares (auth tokens, role checks, Multer uploads)
├── models/                 # Mongoose schema definitions for database entities
├── routes/                 # Express route definitions pointing to controllers
├── scripts/                # Database utilities (migration scripts, seeding data, cleanups)
├── uploads/                # Local storage path for uploaded evidence files
└── utils/                  # Core helpers (AI analyzer, mailers, Razorpay, SMS clients)
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root of the `educa-be` folder based on `.env.example`:

```bash
# Mongo Database Connection & JWT Signature
MONGO_URI=mongodb://localhost:27017/eduverse
JWT_SECRET=your_jwt_signing_secret_here
PORT=5000

# Base URL mapping for file assets
BASE_URL=http://localhost:5000
APP_PUBLIC_URL=http://localhost:3000

# OpenAI API Key (AI Student Portfolio Analysis)
OPENAI_API_KEY=sk-proj-...

# Cloudinary Storage Configuration (Evidence Media upload)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Transactional Email Server Configuration
MAIL_ENABLED=false
# MAIL_TRANSPORT=smtp  # Forces Nodemailer SMTP over Resend
# RESEND_API_KEY=re_xxxxxxxx
# RESEND_FROM="UtthanAI <onboarding@resend.dev>"
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password
MAIL_FROM="UtthanAI <your-email@gmail.com>"

# Razorpay Subscriptions Integration
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=your_razorpay_secret
WEBHOOK_SECRET=your_razorpay_webhook_signing_secret
RAZORPAY_PLAN_MONTHLY_ID=plan_SxENzCjfGpbGus
RAZORPAY_PLAN_QUARTERLY_ID=plan_SxENZseE1OcEEe
RAZORPAY_PLAN_YEARLY_ID=plan_SxEOmKaHzwrWZU

# Meta WhatsApp Cloud API Configurations
WHATSAPP_ACCESS_TOKEN=EAAB...
WHATSAPP_PHONE_NUMBER_ID=your_whatsapp_phone_number_id
WHATSAPP_API_VERSION=v20.0

# Firebase Admin Private Credentials (for Phone OTP authentication)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

---

## 🚀 Setup & Execution

### Prerequisites
- Node.js (v18 or higher)
- MongoDB instance running locally or on MongoDB Atlas

### 1. Install Dependencies
```bash
yarn install
# or
npm install
```

### 2. Database Seeding Commands
The backend provides helper scripts to seed local development environments:
- **Seed Admins**: `npm run seed:admin` (Creates platform administrator accounts)
- **Seed Blogs**: `npm run seed:blogs` (Populates landing page blogs)
- **Seed School Roles**: `npm run seed:dev-school` (Sets up default credentials)
- **Seed Portfolios**: `npm run seed:portfolio` (Populates dummy student portfolio weeks)
- **Wipe Database**: `npm run db:wipe-keep-blogs` (Truncates application data, preserving blog posts)

### 3. Run the API Server
Start in production mode:
```bash
npm start
```

Start in development mode (auto-restarts via nodemon):
```bash
npm run dev
```
The server will bind to [http://localhost:5000](http://localhost:5000). You can hit [http://localhost:5000](http://localhost:5000/) in your browser to verify it is running.
