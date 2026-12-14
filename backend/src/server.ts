import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response } from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db.js";
import { initSocket } from "./services/socket.service.js";
import authRouter from "./routes/auth.routes.js";
import adminRouter from "./routes/admin.routes.js";
import hospitalRouter from "./routes/hospital.routes.js";
import profileRouter from "./routes/profile.routes.js";
import userRouter from "./routes/user.routes.js";
import appointmentRouter from "./routes/appointment.routes.js";
import patientRouter from "./routes/patient.routes.js";
import reviewRouter from "./routes/review.routes.js";
import doctorRouter from "./routes/doctor.routes.js";
import hospitalAdminRouter from "./routes/hospitalAdmin.routes.js";
import uploadRouter from "./routes/upload.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import articleRouter from "./routes/article.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { globalRateLimiter } from "./middleware/rateLimiter.middleware.js";
import { initCronJobs } from "./services/cron.service.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Trust first reverse proxy (Render / Nginx) so express-rate-limit reads real client IPs from X-Forwarded-For
app.set("trust proxy", 1);

// 1. CORS FIRST: Guarantees every response (including 429 errors & preflight OPTIONS) has proper CORS headers
const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true;

  const normalizedOrigin = origin.trim().replace(/\/+$/, "");
  if (configuredOrigins.includes(normalizedOrigin)) return true;

  // In development, or whenever running locally / in Docker:
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalizedOrigin)) return true;

  if (process.env.NODE_ENV === "development") return true;

  return false;
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        console.warn(`[CORS Blocked] Origin: ${origin}`);
        callback(new Error(`Not allowed by CORS: ${origin}`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
  })
);

// 2. Helmet with crossOriginResourcePolicy allowing frontend asset access
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// 3. Global rate limiter (after CORS so any 429 response still has Access-Control-Allow-Origin)
app.use(globalRateLimiter);
app.use(morgan("dev"));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());

//health check 
app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    message: "Aarogya API is active and running",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/hospitals", hospitalRouter);
app.use("/api/profile", profileRouter);
app.use("/api/users", userRouter);
app.use("/api/appointments", appointmentRouter);
app.use("/api/patients", patientRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/doctors", doctorRouter);
app.use("/api/doctor", doctorRouter);
app.use("/api/hospital-admin", hospitalAdminRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/articles", articleRouter);

app.use(errorHandler);

// Start Server and connect to MongoDB
const startServer = async () => {
  try {
    await connectDB();

    // Start background cron workers
    initCronJobs();

    const httpServer = http.createServer(app);
    initSocket(httpServer);

    httpServer.listen(PORT, () => {
      console.log(`Server is listening on PORT :${PORT} with WebSockets enabled`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
