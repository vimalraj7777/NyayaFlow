import { config } from "../config.js";
import { stashDevOtp } from "./otp.js";

export type DeliveryChannel = "EMAIL" | "SMS";

export interface DeliveryResult {
  delivered: boolean;
  channel: DeliveryChannel | "CONSOLE";
  provider: string;
}

/**
 * Deliver an OTP to the recipient's registered contact.
 *
 * Security rules enforced here:
 *  - The OTP is never returned to the caller (no echo in any response).
 *  - Secrets (EMAIL_API_KEY, SMS_API_KEY, WHATSAPP_API_KEY, ...) are read from
 *    the server environment only and never sent to the browser.
 *  - When a provider/key is NOT configured we do NOT pretend a message was
 *    sent. The OTP is written to the server console and the API clearly
 *    reports `delivered: false` with `channel: "CONSOLE"`.
 */
export async function deliverOtp(input: {
  referenceId: string;
  channel: DeliveryChannel;
  recipient: string;
  otp: string;
  purpose?: string;
}): Promise<DeliveryResult> {
  if (input.channel === "EMAIL") return deliverEmail(input);
  return deliverSms(input);
}

async function deliverEmail(input: { referenceId: string; recipient: string; otp: string; purpose?: string }): Promise<DeliveryResult> {
  const provider = config.emailProvider;

  if (provider === "resend" && config.emailApiKey) {
    try {
      const res = await fetch(config.emailApiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.emailApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: config.emailFrom,
          to: [input.recipient],
          subject: "Your NyayaFlow verification code",
          html: `<p>Your NyayaFlow verification code is:</p><p style="font-size:28px;letter-spacing:4px;font-weight:700">${input.otp}</p><p>It expires in ${config.otpExpirySec} seconds.</p>`,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        console.warn(`[nyayaflow] Email delivery failed (${res.status}): ${body}`);
        return consoleFallback(input);
      }
      return { delivered: true, channel: "EMAIL", provider: "resend" };
    } catch (err) {
      console.warn("[nyayaflow] Email delivery error:", err instanceof Error ? err.message : String(err));
      return consoleFallback(input);
    }
  }

  if (provider === "http" && config.emailApiUrl && config.emailApiKey) {
    try {
      const res = await fetch(config.emailApiUrl, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.emailApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ to: input.recipient, subject: "Your NyayaFlow verification code", text: `Your NyayaFlow verification code is ${input.otp}. It expires in ${config.otpExpirySec} seconds.` }),
      });
      if (!res.ok) return consoleFallback(input);
      return { delivered: true, channel: "EMAIL", provider: "http" };
    } catch (err) {
      console.warn("[nyayaflow] Email delivery error:", err instanceof Error ? err.message : String(err));
      return consoleFallback(input);
    }
  }

  return consoleFallback(input);
}

async function deliverSms(input: { referenceId: string; recipient: string; otp: string; purpose?: string }): Promise<DeliveryResult> {
  const provider = config.smsProvider;
  const message = `Your NyayaFlow verification code is ${input.otp}. It expires in ${config.otpExpirySec} seconds.`;

  if (provider === "http" && config.smsApiUrl && config.smsApiKey) {
    try {
      const res = await fetch(config.smsApiUrl, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.smsApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ to: input.recipient, from: config.smsFrom, text: message }),
      });
      if (!res.ok) return consoleFallback(input);
      return { delivered: true, channel: "SMS", provider: "http" };
    } catch (err) {
      console.warn("[nyayaflow] SMS delivery error:", err instanceof Error ? err.message : String(err));
      return consoleFallback(input);
    }
  }

  if (provider === "twilio") {
    console.warn("[nyayaflow] SMS provider 'twilio' is not wired up yet — add SMS_ACCOUNT_SID/SMS_API_KEY handling before enabling.");
    return consoleFallback(input);
  }

  return consoleFallback(input);
}

function consoleFallback(input: { referenceId: string; recipient: string; otp: string }): DeliveryResult {
  stashDevOtp(input.referenceId, input.otp);
  if (!config.isDevelopment) {
    console.warn("[nyayaflow] No delivery provider configured — OTP NOT delivered. Configure EMAIL_PROVIDER/SMS_PROVIDER in production.");
  }
  return { delivered: false, channel: "CONSOLE", provider: "console" };
}
