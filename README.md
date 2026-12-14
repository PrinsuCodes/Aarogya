# Aarogya

**Hospital discovery, clinical appointment booking, and OPD management — built for patients, doctors, and hospital teams.**

Aarogya brings the full lifecycle of a clinic visit into one place. Patients can find verified doctors, lock a slot, pay online or at the counter, and download their prescriptions afterward. Doctors can manage their hospital affiliations, daily OPD queues, and leave requests. Hospital admins and platform moderators keep rosters, facilities, and schedules running smoothly — with real-time updates whenever plans change.

---

## Quick Navigation

- [Live App](#live-app)
- [How Different People Use Aarogya](#how-different-people-use-aarogya)
- [How It Works Under the Hood](#how-it-works-under-the-hood)
- [Tech Stack](#tech-stack)
- [Repository Layout](#repository-layout)
- [Running Locally (Node.js)](#running-locally-nodejs)
- [Running with Docker Compose](#running-with-docker-compose)
- [CI/CD & Cloud Deployment](#cicd--cloud-deployment)
- [API Routes at a Glance](#api-routes-at-a-glance)

---

## Live App

If you want to explore the deployed app right away:

- **Web App:** https://aarogya-frontend-latest.onrender.com
- **API & WebSockets:** https://aarogya-backend-latest.onrender.com
- **Health Probe:** https://aarogya-backend-latest.onrender.com/api/health

> **Heads up on cold starts:** The backend runs on Render's Free plan, which puts the server to sleep after 15 minutes of inactivity. If you haven't opened it in a while, the very first request may take **30–50 seconds** to wake up and reconnect to MongoDB Atlas. The frontend is configured with a 60-second request timeout so it waits patiently instead of failing immediately.

---

## How Different People Use Aarogya

Rather than treating every user the same, Aarogya gives each role its own workspace:

### 1. Patients (`PATIENT`)
- **Find the right care:** Search verified doctors by specialty, hospital affiliation, ratings, and open time slots, or browse partner hospitals directly.
- **Book without double-booking:** Slots are locked during booking so two people don't grab the same appointment. Pay online via **Razorpay** (Cards, UPI, or Netbanking in Test Mode) or choose pay-at-counter, and download an HTML consultation receipt anytime.
- **No headaches when a doctor is away:** If your doctor goes on approved leave, Aarogya notifies you in real time via WebSockets and gives you **₹0 fee-waiver priority rescheduling**.
- **Keep records in one spot:** Manage your medical profile, upload a profile photo (stored in AWS S3), download **PDF e-prescriptions** after visits, leave verified reviews, and read health articles written by verified doctors.

### 2. Doctors (`DOCTOR`)
- **One-time verification:** Submit credentials and verification documents through a guided onboarding flow.
- **Work across hospitals:** Request to join hospitals, set your consultation fees, and maintain schedules per facility.
- **Leave requests with impact visibility:** Before submitting full-day, partial-day, or multi-day leave, see which booked appointments will be affected.
- **Run the OPD & write prescriptions:** Move patients smoothly through consultation stages (`CONFIRMED` → `CHECKED_IN` → `IN_PROGRESS` → `COMPLETED`), generate downloadable PDF prescriptions, and publish health articles for patients.

### 3. Hospital Admins (`HOSPITAL_ADMIN`)
- **Manage your facility:** Complete hospital verification and keep facility profiles and photo galleries up to date.
- **Approve your medical roster:** Review incoming affiliation requests from doctors and manage active hospital staff.
- **Handle leave cleanly:** Review doctor leave requests; approving a leave automatically flags impacted appointments (`RESCHEDULE_REQUIRED`) and alerts affected patients immediately.
- **Track appointments:** Keep an eye on hospital-wide bookings and consultation progress.

### 4. Super Admins (`SUPER_ADMIN`)
- **Platform trust & oversight:** Monitor platform-wide KPIs and review verification queues for hospitals, hospital admins, and doctors before they go live.

---

## How It Works Under the Hood

In production, the React app is served by an Nginx container that also acts as a reverse proxy for `/api/*` and `/socket.io/*` traffic heading to the Node/Express backend.

```mermaid
flowchart LR
    User["Browser"] -->|HTTPS| FE["Frontend (Nginx + React SPA)"]
    FE -->|"/api/* & /socket.io/*"| BE["Backend (Node.js + Express + Socket.IO)"]
    BE -->|Mongoose| Atlas[("MongoDB Atlas")]
    BE -->|S3 SDK| S3[("AWS S3 (Avatars, Docs & PDFs)")]
    User -.->|Checkout| RZP["Razorpay"]
    BE -->|Orders & Verification| RZP
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Base UI, Lucide Icons, React Router v7, Zustand, Axios, and Socket.IO Client.
- **Backend:** Node.js 20, Express 4, TypeScript (`NodeNext`), Mongoose 8 (MongoDB Atlas with adaptive DNS fallback), Socket.IO 4, and `node-cron`.
- **Security & Integrations:** Helmet, CORS, proxy-aware `express-rate-limit`, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Razorpay SDK (HMAC SHA-256 verification), AWS S3 (`@aws-sdk/client-s3`), and PDFKit.
- **Containers & Hosting:** Multi-stage Dockerfiles (`node:20-alpine` and `nginx:1.27-alpine`), Docker Compose, GitHub Actions, and Render.

---

## Repository Layout

```text
Aarogya/
├── .github/workflows/   # Docker CI/CD workflow for GitHub Actions
├── backend/             # Express + TypeScript API, Socket.IO, cron jobs & models
│   └── src/
│       ├── config/      # Database & Razorpay configuration
│       ├── constants/   # Shared roles and status enums
│       ├── controllers/ # Route handlers for every portal & feature
│       ├── middleware/  # Auth guards, error handler, rate limits & uploads
│       ├── models/      # Mongoose schemas
│       ├── routes/      # REST route definitions mounted under /api/*
│       ├── scripts/     # Seeders for Super Admin and sample hospitals
│       ├── services/    # Socket.IO, cron jobs, leave workflows & PDF generation
│       └── utils/       # API response/error helpers, JWT & S3 utilities
├── frontend/            # React + TypeScript SPA & Nginx production config
│   └── src/
│       ├── assets/      # Images and branding assets
│       ├── components/  # Role-specific UI components
│       ├── pages/       # Portal pages, auth flows & landing page
│       ├── services/    # API clients and Socket.IO wrapper
│       ├── store/       # Zustand state stores
│       └── utils/       # Razorpay loader & UI helpers
├── docker-compose.yml   # Run frontend + backend containers together locally
└── .env.example         # Root environment template for Docker Compose
```

---

## Running Locally (Node.js)

### What You'll Need
- **Node.js v20+** and `npm`
- A **MongoDB Atlas** connection string
- An **AWS S3** bucket and IAM credentials (for avatars, verification uploads, and PDFs)
- **Razorpay** API credentials (Test Mode works out of the box)

### Step 1: Clone the Repo

```bash
git clone https://github.com/PrinsuCodes/Aarogya.git
cd Aarogya
```

### Step 2: Set Up and Start the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `backend/.env` and fill in your credentials:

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

> **Tip:** If your local network or ISP has trouble resolving `mongodb+srv://` SRV records, you can uncomment `CUSTOM_DNS_SERVERS=8.8.8.8,1.1.1.1` in `backend/.env`.

Start the API server in development mode:

```bash
npm run dev
```

*(Optional)* Seed a Super Admin account and sample hospitals if you're starting with an empty database:

```bash
npm run admin
npm run seed:hospitals
```

### Step 3: Set Up and Start the Frontend

In a separate terminal from the project root:

```bash
cd frontend
npm install
cp .env.example .env
```

Update `frontend/.env` to point to your local backend:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=<your_razorpay_key_id>
```

Start Vite:

```bash
npm run dev
```

Visit **`http://localhost:5173`** in your browser.

---

## Running with Docker Compose

Prefer running everything inside production-style containers instead of two separate dev servers?

1. Make sure [`backend/.env`](backend/.env) is filled out with your MongoDB Atlas, AWS S3, JWT, and Razorpay keys.
2. From the project root, build and start both services:

```bash
docker-compose build
docker-compose up -d
```

Once running:
- **App:** `http://localhost`
- **API Health Check:** `http://localhost:5000/api/health`

Useful commands while developing with Docker:

```bash
# Watch container logs
docker-compose logs -f

# Stop and remove containers
docker-compose down
```

---

## CI/CD & Cloud Deployment

### GitHub Actions → Docker Hub
The workflow in [`.github/workflows/docker-ci-cd.yml`](.github/workflows/docker-ci-cd.yml) builds both the backend and frontend Docker images in parallel and pushes them to Docker Hub (`latest`, branch/tag refs, and `sha-<commit>`).

*(Note: Automatic `push`/`pull_request` triggers in that workflow are currently commented out so builds don't fire unexpectedly until deployment is active — uncomment the `on:` block when you're ready to enable automated runs.)*

Required **GitHub Repository Secrets** (`Settings → Secrets and variables → Actions`):
- `DOCKERHUB_USERNAME` — Your Docker Hub username
- `DOCKERHUB_TOKEN` — Docker Hub Personal Access Token (`Read & Write`)
- `VITE_RAZORPAY_KEY_ID` *(optional)* — Public Razorpay key baked into the frontend build

### Deploying on Render
1. **Backend Web Service (`aarogya-backend-latest`)**
   - **Image:** `docker.io/<your-username>/aarogya-backend:latest`
   - **Health Check Path:** `/api/health`
   - **Env Vars:** `NODE_ENV=production`, `PORT=5000`, `CLIENT_URL=https://aarogya-frontend-latest.onrender.com`, `MONGODB_URI`, `JWT_SECRET`, `AWS_*`, `RAZORPAY_*`
2. **Frontend Web Service (`aarogya-frontend-latest`)**
   - **Image:** `docker.io/<your-username>/aarogya-frontend:latest`
   - **Env Var:** `VITE_API_BASE_URL=https://aarogya-backend-latest.onrender.com/api`
   - On startup, Nginx resolves the upstream API URL and proxies `/api/*` and `/socket.io/*` automatically.

---

## API Routes at a Glance

All backend endpoints are mounted under `/api`:

| Prefix | What It Handles |
| :--- | :--- |
| `/api/health` | Service health check |
| `/api/auth` | Registration, login, and session/token handling |
| `/api/profile` | Profile updates for patients, doctors, and hospital admins |
| `/api/users` | Account utilities and avatar updates |
| `/api/patients` | Patient dashboard, medical records, and prescriptions |
| `/api/doctors` / `/api/doctor` | Doctor discovery, schedules, available slots, and leave requests |
| `/api/hospitals` | Public hospital search and hospital details |
| `/api/appointments` | Slot locking, Razorpay booking, verification, and rescheduling |
| `/api/reviews` | Ratings and verified patient reviews |
| `/api/hospital-admin` | Hospital onboarding, doctor join approvals, and leave approvals |
| `/api/admin` | Super Admin verification queues and platform management |
| `/api/notifications` | Real-time and persistent notifications |
| `/api/articles` | Clinical health articles |
| `/api/upload` | AWS S3 file upload endpoints |

---

## License

Built for the **Aarogya** healthcare platform.
