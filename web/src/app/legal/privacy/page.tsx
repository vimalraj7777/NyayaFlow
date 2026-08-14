import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-1 text-sm text-muted-foreground">Last updated: August 2026</p>
      </div>
      <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">1. What we collect</h2>
          <p>
            We process case metadata, cause lists, hearing schedules, order summaries and authorised user identity details
            necessary to operate the platform. Audio and language preferences are used only to personalise your experience.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">2. How we use it</h2>
          <p>
            Data is used to schedule hearings, generate and translate order summaries, deliver notifications (SMS, WhatsApp,
            email, voice) and produce administrative reports. We never sell personal data.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">3. AI processing</h2>
          <p>
            AI models process order text and hearing transcripts to draft summaries. Outputs are confidence-scored and
            human-verified before publication. Processing is logged in an immutable, hash-chained audit trail.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">4. Retention & security</h2>
          <p>
            Records are retained in line with the court's record-keeping rules. Access is protected by two-factor
            authentication, role-based permissions and encrypted transport. Audit logs are append-only.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">5. Your rights</h2>
          <p>
            You may request access to, or correction of, your personal data by contacting the court technology cell.
            Registry decisions on data requests follow applicable rules and procedures.
          </p>
        </section>
      </div>
      <p className="text-sm">
        Contact the data protection officer at{" "}
        <Link href="/auth/login" className="text-brand-electric underline-offset-4 hover:underline">privacy@nyayaflow.in</Link>.
      </p>
    </div>
  );
}
