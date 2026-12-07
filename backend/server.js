import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Explicitly resolve .env path
dotenv.config({ path: path.join(__dirname, ".env") });

// Config and Services
import connectDB, { getDbStatus } from "./config/db.js";
import { initNotificationCron } from "./services/notificationService.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

// Middlewares
import notFoundMiddleware from "./middleware/notFoundMiddleware.js";
import errorMiddleware from "./middleware/errorMiddleware.js";

const app = express();

// Establish Database Connection
try {
  const dbOk = await connectDB();
  if (!dbOk) throw new Error("MongoDB connection failed");
  console.log("✅ DB connected");
} catch (e) {
  console.error("❌ Failed to connect to DB:", e.message);
  process.exit(1);
}

// Initialize recurring background cron jobs
initNotificationCron();

// 1. Security HTTP Headers
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// 2. Cross-Origin Resource Sharing (CORS) Configuration
const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://localhost:3000"
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS policy violation: Origin not allowed"), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// 3. Request Body Parsing & Static Uploads
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// 4. Cookie Parsing
app.use(cookieParser());

// 5. HTTP Request Logging
if (process.env.NODE_ENV !== "test") {
  app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
}

// 6. Global API Rate Limiting
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again after 15 minutes."
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/api", globalApiLimiter);

// 7. Base Health & Diagnostic APIs
app.get("/", (req, res) => {
  const db = getDbStatus();
  res.status(200).json({
    success: true,
    message: "TaskFlow AI Backend API is running smoothly",
    database: {
      status: db.isConnected ? "connected" : "disconnected",
      host: db.host,
      error: db.error
    },
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development"
  });
});

app.get("/api/health", (req, res) => {
  const db = getDbStatus();
  res.status(200).json({
    success: true,
    server: "online",
    database: {
      connected: db.isConnected,
      host: db.host,
      error: db.error
    },
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Guard middleware: Check DB readiness on data endpoints
const requireDatabase = (req, res, next) => {
  const db = getDbStatus();
  if (!db.isConnected) {
    const errorDetails = db.error ? ` [Details: ${db.error}]` : "";
    return res.status(503).json({
      success: false,
      message: `Database connection failed${errorDetails}. Please verify your MongoDB Atlas password (URL-encode '@' to '%40') and Network Access (0.0.0.0/0).`,
      details: db.error
    });
  }
  next();
};

// 8. Register Application Module Routes
app.use("/api/auth", requireDatabase, authRoutes);
app.use("/api/users", requireDatabase, userRoutes);
app.use("/api/tasks", requireDatabase, taskRoutes);
app.use("/api/dashboard", requireDatabase, dashboardRoutes);
app.use("/api/ai", requireDatabase, aiRoutes);
app.use("/api/notifications", requireDatabase, notificationRoutes);
app.use("/api/admin", requireDatabase, adminRoutes);

// 9. Error Handling Middlewares
app.use(notFoundMiddleware);
app.use(errorMiddleware);

// 10. Start Server
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  const db = getDbStatus();
  const hasAiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here");
  
  console.log(`\n=================================================`);
  console.log(` 🚀 TaskFlow AI Backend Active on Port ${PORT}`);
  console.log(`-------------------------------------------------`);
  console.log(` Database : ${db.isConnected ? "🟢 Connected" : "🔴 Disconnected"}`);
  console.log(` Gemini AI: ${hasAiKey ? "🟢 Connected" : "🟡 Set in UI / .env"}`);
  console.log(` Server   : http://localhost:${PORT}`);
  console.log(` Client   : ${process.env.CLIENT_URL || "http://localhost:5173"}`);
  console.log(` Diagnostics: http://localhost:${PORT}/api/health`);
  console.log(`=================================================\n`);
});

// Graceful Shutdown Handling
const shutdown = () => {
  console.log("\n[Server] Gracefully shutting down...");
  server.close(() => {
    console.log("[Server] Closed active HTTP connections.");
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

export default app;
