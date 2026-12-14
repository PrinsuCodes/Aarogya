# Aarogya — Hospital & Clinical Appointment Platform

A production-grade, multi-role healthcare management and clinical appointment platform built with the **MERN + TypeScript** stack, real-time **Socket.IO** notifications, **Razorpay** payment gateway integration, **AWS S3** media/document storage, **PDFKit** prescription generation, **Docker**, and automated **GitHub Actions CI/CD**.

---

## Live Deployment

| Service | Live URL | Description |
| :--- | :--- | :--- |
| **Frontend Web App** | https://aarogya-frontend-latest.onrender.com | React + Vite SPA served via Nginx reverse proxy |
| **Backend API & WebSockets** | https://aarogya-backend-latest.onrender.com | Node.js + Express + Socket.IO REST & Real-Time Gateway |
| **API Health Check** | https://aarogya-backend-latest.onrender.com/api/health | Live backend readiness probe |

> **Note (Render Free Tier):** Backend services on Render's Free plan spin down after 15 minutes of inactivity. The first request after an idle period may take **30–50 seconds** while the container wakes up and connects to MongoDB Atlas (the frontend Axios client is configured with a 60s timeout to handle cold starts smoothly).

---

## Key Features by Role

### 1. Patient Portal (`PATIENT`)
- **Discovery & Search**: Browse verified doctors by specialty, hospital, availability, and ratings, or explore affiliated hospitals.
- **Appointment Booking & Payments**: Real-time slot locking and booking with **Razorpay Checkout** (Cards/UPI/Netbanking in Test Mode) or pay-at-counter option, plus downloadable HTML consultation receipts.
- **Priority Rescheduling**: Automated **₹0 fee-waiver** priority rescheduling with real-time WebSocket & persistent notifications whenever an assigned doctor goes on approved leave.
- **Profile & Medical Records**: Update personal/medical profile details, upload profile avatars (hosted on AWS S3), download e-prescriptions (PDF), and submit verified doctor reviews.
- **Health Articles**: Read curated clinical articles published by verified doctors.

### 2. Doctor Portal (`DOCTOR`)
- **Onboarding & Verification**: Multi-step credential verification workflow with document uploads.
- **Hospital Affiliations**: Discover hospitals and send join requests, manage active hospital schedules, and configure consultation fees.
- **Schedule & Leave Management**: Define time slots and apply for full-day, partial-day, or multi-day leaves with pre-submission impact checks for booked patients.
- **Consultation Management & E-Prescriptions**: Manage OPD queues (`CONFIRMED`, `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`) and generate downloadable PDF prescriptions.
- **Health Publishing**: Author and publish patient-facing health articles.

### 3. Hospital Admin Portal (`HOSPITAL_ADMIN`)
- **Facility & Verification Management**: Complete hospital admin verification and manage hospital profiles/galleries.
- **Doctor Roster & Join Requests**: Review, approve, or reject doctor affiliation requests.
- **Leave Governance**: Review doctor leave requests; approving leave automatically flags impacted appointments (`RESCHEDULE_REQUIRED`) and triggers real-time patient notifications.
- **Appointment Oversight**: View and manage hospital-wide appointments and consultation details.

### 4. Super Admin Portal (`SUPER_ADMIN`)
- **Platform Governance**: System-wide dashboard KPIs and end-to-end verification approval queues for hospitals, hospital admins, and doctors.

---

## System Architecture

```mermaid
flowchart LR
    User["Browser / Client"] -->|HTTPS :443| FE["Frontend Container\n(Nginx 1.27 Alpine + React SPA)"]
    FE -->|"/api/* & /socket.io/*\n(Reverse Proxy)"| BE["Backend Container\n(Node.js 20 + Express + Socket.IO)"]
    BE -->|Mongoose ODM| Atlas[("MongoDB Atlas\nCloud Cluster")]
    BE -->|"@aws-sdk/client-s3"| S3[("AWS S3\nAvatars & Prescriptions")]
    User -.->|Checkout Modal| RZP["Razorpay Gateway"]
    BE -->|Order & Signature Verify| RZP
```

---

## Tech Stack

### Frontend
- **Core**: React 19, TypeScript, Vite 8
- **Styling & UI**: Tailwind CSS v4, Base UI, Lucide React, Inter (`@fontsource-variable/inter`)
- **State & Networking**: Zustand, Axios (`60s` timeout + JWT interceptor), Socket.IO Client
- **Routing**: React Router v7

### Backend
- **Runtime & Framework**: Node.js 20 LTS, Express 4, TypeScript (`NodeNext`)
- **Database**: MongoDB Atlas with Mongoose 8 (adaptive DNS resolution with local dev fallback)
- **Real-Time & Scheduling**: Socket.IO 4 (JWT-authenticated rooms), `node-cron`
- **Security & Middleware**: Helmet, CORS, `express-rate-limit` (proxy-aware with `trust proxy`), JWT (`jsonwebtoken`), `bcryptjs`, Multer
- **Integrations**: Razorpay SDK (HMAC SHA-256 signature verification), AWS S3 (`@aws-sdk/client-s3`), PDFKit

### DevOps & Deployment
- **Containerization**: Multi-stage Dockerfiles (`node:20-alpine`, `nginx:1.27-alpine`) & Docker Compose
- **CI/CD**: GitHub Actions (`.github/workflows/docker-ci-cd.yml`) building and pushing multi-tagged images (`latest`, `sha-<commit>`) to Docker Hub with GHA layer caching
- **Cloud Hosting**: Render (Docker Web Services) + MongoDB Atlas

---

## Project Structure

```text
Aarogya/
├── .github/
│   └── workflows/
│       └── docker-ci-cd.yml      # GitHub Actions CI/CD pipeline to Docker Hub
├── backend/
│   ├── src/
│   │   ├── config/               # MongoDB Atlas connection (adaptive DNS) & Razorpay config
│   │   ├── constants/            # Shared enums (roles, appointment/leave/payment statuses)
│   │   ├── controllers/          # Business logic for all modules
│   │   ├── middleware/           # Auth, error handler, rate limiters, Multer upload filters
│   │   ├── models/               # Mongoose schemas (User, Patient, Doctor, Hospital, etc.)
│   │   ├── routes/               # Express route definitions mounted under /api/*
│   │   ├── scripts/              # Database seeders (Super Admin, Hospitals)
│   │   ├── services/             # Socket.IO, Cron jobs, Doctor Leave, PDF prescriptions
│   │   ├── utils/                # ApiError, ApiResponse, JWT helpers, S3 utility
│   │   └── server.ts             # Express + HTTP + Socket.IO entry point
│   ├── Dockerfile                # Multi-stage Node 20 Alpine production image
│   ├── .dockerignore
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── assets/               # Static images & branding assets
│   │   ├── components/           # Role-based UI components (landing, patient, doctor, admins)
│   │   ├── pages/                # Route pages for all 4 portals + auth + landing
│   │   ├── services/             # Axios API client, domain services & Socket.IO service
│   │   ├── store/                # Zustand auth & app state stores
│   │   └── utils/                # Razorpay script loader & UI helpers
│   ├── Dockerfile                # Multi-stage Vite build -> Nginx 1.27 Alpine runtime
│   ├── nginx.conf                # SPA routing fallback + dynamic /api & /socket.io proxy
│   ├── .dockerignore
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml            # Local full-stack orchestration connected to MongoDB Atlas
├── .env.example                  # Root Docker Compose environment template
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** `v20+` and `npm`
- **MongoDB Atlas** cluster connection string
- **AWS S3** bucket & IAM credentials (for avatars, verification docs, and PDFs)
- **Razorpay** API Test/Live credentials

### 1. Clone the Repository
```bash
git clone https://github.com/Ravi024tiwari/Aarogya.git
cd Aarogya
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your credentials:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/aarogya
CLIENT_URL=http://localhost:5173
JWT_SECRET=<your_jwt_secret>

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<your_aws_access_key>
AWS_SECRET_ACCESS_KEY=<your_aws_secret_key>
AWS_S3_BUCKET_NAME=<your_s3_bucket_name>

RAZORPAY_KEY_ID=<your_razorpay_key_id>
RAZORPAY_KEY_SECRET=<your_razorpay_key_secret>
```

Start the backend server in watch mode:
```bash
npm run dev
```

*(Optional)* Seed initial Super Admin or sample hospitals:
```bash
npm run admin
npm run seed:hospitals
```

### 3. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
cp .env.example .env
```

Update `frontend/.env` for local Vite dev:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=<your_razorpay_key_id>
```

Start the frontend dev server:
```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Running with Docker Compose

You can build and run both services locally inside production-grade containers while storing all data in your **MongoDB Atlas Cloud Cluster**:

1. Ensure [`backend/.env`](backend/.env) is configured with your MongoDB Atlas, AWS S3, JWT, and Razorpay credentials.
2. Build and launch the containers from the project root:

```bash
# Build local images (uses pull_policy: build)
docker-compose build

# Start frontend (port 80) and backend (port 5000) in detached mode
docker-compose up -d

# Follow live logs
docker-compose logs -f
```

3. Access the containerized app:
   - **Web Application**: `http://localhost`
   - **Backend Health Check**: `http://localhost:5000/api/health`

To stop the containers:
```bash
docker-compose down
```

---

## CI/CD & Cloud Deployment (GitHub Actions + Render)

### Automated Docker Hub Pipeline
Pushes to `main` touching `backend/**`, `frontend/**`, `docker-compose.yml`, or `.github/workflows/**` trigger [`.github/workflows/docker-ci-cd.yml`](.github/workflows/docker-ci-cd.yml), which builds both images in parallel and pushes them to Docker Hub.

Configure the following **GitHub Repository Secrets** (`Settings ➔ Secrets and variables ➔ Actions`):
- `DOCKERHUB_USERNAME` — Your Docker Hub username
- `DOCKERHUB_TOKEN` — Docker Hub Personal Access Token (`Read & Write`)
- `VITE_RAZORPAY_KEY_ID` *(optional)* — Public Razorpay key baked into the frontend bundle

### Deploying on Render
1. **Backend Web Service (`aarogya-backend-latest`)**:
   - **Source**: Existing Image ➔ `docker.io/<your-username>/aarogya-backend:latest`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_ENV=production`, `PORT=5000`, `CLIENT_URL=https://aarogya-frontend-latest.onrender.com`, `MONGODB_URI`, `JWT_SECRET`, `AWS_*`, `RAZORPAY_*`
2. **Frontend Web Service (`aarogya-frontend-latest`)**:
   - **Source**: Existing Image ➔ `docker.io/<your-username>/aarogya-frontend:latest`
   - **Environment Variable**: `VITE_API_BASE_URL=https://aarogya-backend-latest.onrender.com/api`
   - At container startup, Nginx dynamically resolves the upstream backend URL and proxies `/api/*` and `/socket.io/*` seamlessly with SSL SNI enabled.

---

## API Overview

All backend routes are mounted under `/api`:

| Prefix | Responsibility |
| :--- | :--- |
| `/api/health` | Service health and uptime check |
| `/api/auth` | Registration, login, token & session management |
| `/api/profile` | Patient, doctor, and hospital-admin profile updates |
| `/api/users` | User avatar & account utilities |
| `/api/patients` | Patient dashboard, medical records & prescriptions |
| `/api/doctors` / `/api/doctor` | Doctor discovery, schedules, slots & leave requests |
| `/api/hospitals` | Public hospital search & details |
| `/api/appointments` | Slot locking, Razorpay booking, verification & rescheduling |
| `/api/reviews` | Patient ratings & verified appointment reviews |
| `/api/hospital-admin` | Hospital onboarding, doctor join approvals & leave approvals |
| `/api/admin` | Super Admin platform verification & management |
| `/api/notifications` | Real-time & persistent user notifications |
| `/api/articles` | Clinical health articles |
| `/api/upload` | AWS S3 file upload endpoints |

---

## License

This project is developed for the **Aarogya** healthcare platform.
