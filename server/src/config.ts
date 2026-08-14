import "dotenv/config";

function str(v: string | undefined, fallback: string): string {
  const s = v?.trim();
  return s && s.length > 0 ? s : fallback;
}

function num(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function bool(v: string | undefined, fallback: boolean): boolean {
  if (v === undefined) return fallback;
  return v.toLowerCase() === "true";
}

export const config = {
  env: str(process.env.NODE_ENV, "development"),
  isDevelopment: str(process.env.NODE_ENV, "development") !== "production",
  isProduction: str(process.env.NODE_ENV, "development") === "production",
  port: num(process.env.PORT, 4000),
  useMock: bool(process.env.USE_MOCK, true),
  allowedOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL ?? "postgresql://nyaya:nyaya@localhost:5432/nyayaflow",

  // -------------------------------------------------------------------------
  // Auth / tokens
  // -------------------------------------------------------------------------
  jwtSecret: process.env.JWT_SECRET ?? "nyayaflow-dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET ?? "nyayaflow-dev-refresh-secret-change-me",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "30d",

  // -------------------------------------------------------------------------
  // OTP
  // -------------------------------------------------------------------------
  otpExpirySec: num(process.env.OTP_EXPIRY, 300),
  otpResendCooldownSec: num(process.env.OTP_RESEND_COOLDOWN, 60),
  otpMaxAttempts: num(process.env.OTP_MAX_ATTEMPTS, 5),

  // -------------------------------------------------------------------------
  // Delivery providers. Secrets are read server-side ONLY and are never sent
  // to the browser. When a provider/key is not configured the OTP is logged to
  // the server console and the API clearly reports that nothing was delivered.
  // -------------------------------------------------------------------------
  emailProvider: str(process.env.EMAIL_PROVIDER, "none"),
  emailApiKey: process.env.EMAIL_API_KEY ?? "",
  emailApiUrl: process.env.EMAIL_API_URL ?? "https://api.resend.com/emails",
  emailFrom: process.env.EMAIL_FROM ?? "NyayaFlow <no-reply@nyayaflow.in>",
  smsProvider: str(process.env.SMS_PROVIDER, "none"),
  smsApiKey: process.env.SMS_API_KEY ?? "",
  smsApiUrl: process.env.SMS_API_URL ?? "",
  smsFrom: process.env.SMS_FROM ?? "NyayaFlow",
  whatsappApiKey: process.env.WHATSAPP_API_KEY ?? "",
  whatsappApiUrl: process.env.WHATSAPP_API_URL ?? "",
  whatsappFrom: process.env.WHATSAPP_FROM ?? "",

  // -------------------------------------------------------------------------
  // Text-to-speech / audio summaries. When TTS_PROVIDER is not configured the
  // platform reports the audio as a deterministic placeholder (channel
  // "console") rather than pretending real speech was synthesised.
  // -------------------------------------------------------------------------
  ttsProvider: str(process.env.TTS_PROVIDER, "none"),
  ttsApiKey: process.env.TTS_API_KEY ?? "",
  ttsVoice: process.env.TTS_VOICE ?? "en-IN-ChitraNeural",

  // -------------------------------------------------------------------------
  // Document storage. "local" stores files on the server filesystem.
  // -------------------------------------------------------------------------
  storageProvider: str(process.env.STORAGE_PROVIDER, "local"),
  storageDir: str(process.env.STORAGE_DIR, "./uploads"),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? 10 * 1024 * 1024),

  // Demo/dev users get this password when running on the mock runtime.
  devDemoPassword: str(process.env.DEV_DEMO_PASSWORD, "nyayaflow123"),
} as const;
