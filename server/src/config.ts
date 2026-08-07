import "dotenv/config";

export const config = {
  env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  useMock: process.env.USE_MOCK !== "false",
  jwtSecret: process.env.JWT_SECRET ?? "nyayaflow-dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  allowedOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000").split(",").map((o) => o.trim()),
  databaseUrl: process.env.DATABASE_URL ?? "postgresql://nyaya:nyaya@localhost:5432/nyayaflow",
} as const;
