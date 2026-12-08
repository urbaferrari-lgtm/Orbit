import "./loadEnv.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import cron from "node-cron";
import { authRoutes, candidateRoutes, jobRoutes, recruiterRoutes, aiRoutesExport, resumeRoutesExport, emailRoutes, followupRoutes, analyticsRoutes, settingsRoutes } from "./routes.js";
import { errorHandler } from "./middleware.js";
import { FollowUp } from "./models.js";
import matchingRoutes from "./matching.js";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

app.get("/api/health", (req, res) => res.json({
  success: true,
  database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  groqConfigured: Boolean(process.env.GROQ_API_KEY),
  smtpConfigured: Boolean(
    process.env.EMAIL_USER
    && process.env.CLIENT_ID
    && process.env.CLIENT_SECRET
    && process.env.REFRESH_TOKEN
  ),
  gmailOAuthConfigured: Boolean(
    process.env.CLIENT_ID
    && process.env.CLIENT_SECRET
    && process.env.REFRESH_TOKEN
  )
}));

app.use("/api/auth", authRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/recruiters", recruiterRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/ai", aiRoutesExport);
app.use("/api/resume", resumeRoutesExport);
app.use("/api/emails", emailRoutes);
app.use("/api/followups", followupRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/settings", settingsRoutes);
app.use(errorHandler);

async function start() {
  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri);
      console.log("MongoDB connected");
    } catch (error) {
      console.warn(`MongoDB unavailable: ${error.message}`);
    }
  } else {
    console.warn("MONGODB_URI is not configured");
  }
  cron.schedule("0 9 * * *", async () => {
    await FollowUp.updateMany({ scheduledAt: { $lte: new Date() }, status: "Scheduled" }, { status: "Needs review" });
  });
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => console.log(`Orbit backend listening on http://localhost:${port}`));
}

start();
