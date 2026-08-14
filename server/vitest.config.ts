import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      USE_MOCK: "true",
      JWT_SECRET: "test-jwt-secret-that-is-at-least-32-chars-long",
      JWT_REFRESH_SECRET: "test-refresh-secret-that-is-at-least-32-chars",
      OTP_EXPIRY: "30",
      OTP_RESEND_COOLDOWN: "5",
      OTP_MAX_ATTEMPTS: "5",
      DEV_DEMO_PASSWORD: "nyayaflow123",
      CORS_ORIGINS: "http://localhost:3000",
    },
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
