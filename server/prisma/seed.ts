// NyayaFlow database seed.
//
// Pushes the deterministic demo dataset (users, courts, judges, courtrooms,
// cases, hearings, orders, translations, notifications, audit) into the
// DATABASE_URL. Run against Supabase Postgres:
//
//   npx prisma db push      # create schema (first time)
//   npm run prisma:seed     # load the demo dataset
//
// Users are created with a real bcrypt hash of "nyayaflow123" so the auth
// flow verifies passwords end-to-end once the app runs against the database.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { COURTROOMS, JUDGES, generateSeedData } from "../src/data/seed.js";
import { config } from "../src/config.js";

const prisma = new PrismaClient();

const COURTS = [
  { id: "sc", name: "Supreme Court of India", shortName: "Supreme Court", city: "New Delhi", state: "Delhi", type: "SC" },
  { id: "hc_delhi", name: "High Court of Delhi", shortName: "Delhi HC", city: "New Delhi", state: "Delhi", type: "HC" },
  { id: "hc_bombay", name: "High Court of Bombay", shortName: "Bombay HC", city: "Mumbai", state: "Maharashtra", type: "HC" },
  { id: "hc_karnataka", name: "High Court of Karnataka", shortName: "Karnataka HC", city: "Bengaluru", state: "Karnataka", type: "HC" },
  { id: "dc_central", name: "District Court, Central Delhi", shortName: "DC Central", city: "New Delhi", state: "Delhi", type: "DISTRICT" },
];

async function main() {
  const data = generateSeedData();
  const passwordHash = bcrypt.hashSync(config.devDemoPassword, 10);
  console.log(`[seed] ${data.cases.length} cases, ${data.orders.length} orders, ${data.users.length} users`);

  for (const court of COURTS) {
    const judges = JUDGES.filter((j) => j.courtId === court.id).length;
    await prisma.court.upsert({
      where: { id: court.id },
      update: { name: court.name, shortName: court.shortName, city: court.city, state: court.state, type: court.type, judges },
      create: { ...court, judges, pendingCases: 0, disposalRate: 0, utilization: 0 },
    });
  }
  console.log(`[seed] courts: ${COURTS.length}`);

  for (const judge of JUDGES) {
    await prisma.judge.upsert({
      where: { id: judge.id },
      update: { name: judge.name, honorific: judge.honorific, courtId: judge.courtId, specialization: judge.specialization, experienceYears: judge.experienceYears },
      create: { ...judge, pendingCases: 0, avgDisposalDays: 0, workloadIndex: 0, casesToday: 0 },
    });
  }
  console.log(`[seed] judges: ${JUDGES.length}`);

  for (const room of COURTROOMS) {
    await prisma.courtroom.upsert({
      where: { id: room.id },
      update: { name: room.name, courtId: room.courtId, floor: room.floor, capacity: room.capacity },
      create: { ...room, equipment: [], isAvailable: true },
    });
  }
  console.log(`[seed] courtrooms: ${COURTROOMS.length}`);

  for (const user of data.users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name, role: user.role, title: user.title, courtId: user.courtId, phone: user.phone ?? null, twoFactorEnabled: user.twoFactorEnabled, status: user.status },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        title: user.title,
        courtId: user.courtId,
        phone: user.phone ?? null,
        twoFactorEnabled: user.twoFactorEnabled,
        status: user.status,
        lastActiveAt: new Date(user.lastActiveAt),
        createdAt: new Date(user.createdAt),
      },
    });
  }
  console.log(`[seed] users: ${data.users.length}`);

  for (const c of data.cases) {
    await prisma.case.upsert({
      where: { caseNumber: c.caseNumber },
      update: { title: c.title, type: c.type, status: c.status, priority: c.priority, judgeId: c.judgeId, courtId: c.courtId },
      create: {
        id: c.id,
        caseNumber: c.caseNumber,
        title: c.title,
        type: c.type,
        status: c.status,
        priority: c.priority,
        judgeId: c.judgeId,
        lawyerIds: c.lawyerIds,
        courtId: c.courtId,
        petitioner: c.parties.petitioner,
        respondent: c.parties.respondent,
        filedAt: new Date(c.filedAt),
        nextHearing: c.nextHearing ? new Date(c.nextHearing) : null,
        lastHearingAt: c.lastHearingAt ? new Date(c.lastHearingAt) : null,
        riskScore: c.riskScore,
        summary: c.summary ?? null,
      },
    });
  }
  console.log(`[seed] cases: ${data.cases.length}`);

  for (const h of data.hearings) {
    await prisma.hearing.upsert({
      where: { id: h.id },
      update: { status: h.status, conflict: h.conflict ?? false },
      create: {
        id: h.id,
        caseId: h.caseId,
        caseNumber: h.caseNumber,
        title: h.title,
        judgeId: h.judgeId,
        courtroom: h.courtroom,
        date: new Date(h.date),
        time: h.time,
        durationMins: h.durationMins,
        type: h.type,
        priority: h.priority,
        status: h.status,
        involvedParties: h.involvedParties,
        conflict: h.conflict ?? false,
      },
    });
  }
  console.log(`[seed] hearings: ${data.hearings.length}`);

  for (const o of data.orders) {
    await prisma.order.upsert({
      where: { id: o.id },
      update: { status: o.status, aiSummary: o.aiSummary },
      create: {
        id: o.id,
        caseId: o.caseId,
        caseNumber: o.caseNumber,
        caseTitle: o.caseTitle,
        judgeId: o.judgeId,
        judgeName: o.judgeName,
        date: new Date(o.date),
        type: o.type,
        originalText: o.originalText,
        aiSummary: o.aiSummary,
        keyFindings: o.keyFindings,
        directions: o.directions,
        nextHearing: o.nextHearing ? new Date(o.nextHearing) : null,
        riskLevel: o.risk.level,
        riskReason: o.risk.reason,
        status: o.status,
      },
    });
  }
  console.log(`[seed] orders: ${data.orders.length}`);

  for (const [i, t] of data.translations.entries()) {
    const order = data.orders[i % data.orders.length];
    await prisma.translation.upsert({
      where: { id: `${order.id}-${t.languageCode}` },
      update: { status: t.status, confidence: t.confidence, title: t.title, body: t.body },
      create: {
        id: `${order.id}-${t.languageCode}`,
        orderId: order.id,
        language: t.language,
        languageCode: t.languageCode,
        title: t.title,
        body: t.body,
        status: t.status,
        confidence: t.confidence,
      },
    });
  }
  console.log(`[seed] translations: ${data.translations.length}`);

  for (const n of data.notifications) {
    await prisma.notification.upsert({
      where: { id: n.id },
      update: { read: n.read },
      create: { id: n.id, type: n.type, title: n.title, description: n.description, href: n.href, read: n.read, createdAt: new Date(n.time) },
    });
  }
  console.log(`[seed] notifications: ${data.notifications.length}`);

  for (const a of data.audit) {
    await prisma.auditEntry.upsert({
      where: { id: a.id },
      update: { action: a.action, resource: a.resource, severity: a.severity, status: a.status },
      create: {
        id: a.id,
        actor: a.actor,
        actorRole: a.actorRole,
        action: a.action,
        resource: a.resource,
        ip: a.ip,
        severity: a.severity,
        status: a.status,
        timestamp: new Date(a.timestamp),
      },
    });
  }
  console.log(`[seed] audit entries: ${data.audit.length}`);

  console.log(`[seed] done. Demo password for all users: $($config.devDemoPassword)`);
}

main()
  .catch((err) => {
    console.error("[seed] failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
