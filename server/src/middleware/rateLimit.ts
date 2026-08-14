import rateLimit from "express-rate-limit";
import { config } from "../config.js";

const skipInTests = { skip: () => config.env === "test" };

export const authLimiter = rateLimit({
  ...skipInTests,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many auth attempts. Try again in 15 minutes." },
});

export const apiLimiter = rateLimit({
  ...skipInTests,
  windowMs: 60 * 1000,
  limit: 240,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Rate limit exceeded" },
});
