import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import swaggerUi from "swagger-ui-express";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { requireAuth } from "./middleware/auth.js";
import { openApiSpec } from "./openapi.js";

import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import caseRoutes from "./routes/cases.js";
import hearingRoutes from "./routes/hearings.js";
import orderRoutes from "./routes/orders.js";
import conflictRoutes from "./routes/conflicts.js";
import notificationRoutes from "./routes/notifications.js";
import aiRoutes from "./routes/ai.js";
import adminRoutes from "./routes/admin.js";
import searchRoutes from "./routes/search.js";
import exportRoutes from "./routes/export.js";
import usersRoutes from "./routes/users.js";
import documentRoutes from "./routes/documents.js";
import audioRoutes from "./routes/audio.js";
import analyticsRoutes from "./routes/analytics.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(cors({ origin: config.allowedOrigins, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(apiLimiter);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "nyayaflow-api", time: new Date().toISOString() });
  });

  app.get("/health/deep", async (_req, res) => {
    const { repo } = await import("./data/repo.js");
    try {
      const services = await repo.getSystemHealth();
      const operational = Object.values(services).filter((s) => s.status !== "unavailable").length;
      const degraded = Object.values(services).filter((s) => s.status === "degraded").length;
      const overall = degraded > 0 ? "degraded" : operational === Object.keys(services).length ? "ok" : "degraded";
      res.json({ status: overall, services, checkedAt: new Date().toISOString() });
    } catch {
      res.status(500).json({ status: "error", services: {} });
    }
  });

  // FastAPI-style interactive docs
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.get("/api/docs", (_req, res) => res.json(openApiSpec));

  // Auth endpoints are public; everything else requires a JWT.
  app.use("/api/auth", authRoutes);
  app.use("/api/dashboard", requireAuth, dashboardRoutes);
  app.use("/api/cases", requireAuth, caseRoutes);
  app.use("/api/hearings", requireAuth, hearingRoutes);
  app.use("/api/orders", requireAuth, orderRoutes);
  app.use("/api/conflicts", requireAuth, conflictRoutes);
  app.use("/api/notifications", requireAuth, notificationRoutes);
  app.use("/api/ai", requireAuth, aiRoutes);
  app.use("/api/search", requireAuth, searchRoutes);
  app.use("/api/export", requireAuth, exportRoutes);
  app.use("/api/users", usersRoutes);
  app.use("/api/documents", requireAuth, documentRoutes);
  app.use("/api/audio", requireAuth, audioRoutes);
  app.use("/api/analytics", requireAuth, analyticsRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
