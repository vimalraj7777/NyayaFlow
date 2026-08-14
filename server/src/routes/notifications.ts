import { Router } from "express";
import { z } from "zod";
import { repo } from "../data/repo.js";
import { HttpError } from "../middleware/error.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (req, res) => {
  const notifications = await repo.listNotifications();
  const mine = notifications.filter((n) => n.userId == null || n.userId === req.user?.sub);
  res.json(mine.map(({ userId: _uid, ...rest }) => rest));
}));

const markReadSchema = z.object({
  read: z.boolean().optional(),
});

router.post("/:id/read", ah(async (req, res) => {
  const body = markReadSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid payload");
  }
  const updated = await repo.markNotificationRead(String(req.params.id), req.user?.sub);
  if (!updated) throw new HttpError(404, "Notification not found");
  res.json({ ok: true, id: req.params.id, read: body.data.read !== false });
}));

router.post("/read-all", ah(async (_req, res) => {
  await repo.markAllNotificationsRead();
  res.json({ ok: true });
}));

const createSchema = z.object({
  type: z.enum(["HEARING", "ORDER", "CONFLICT", "REMINDER", "SYSTEM", "TRANSLATION"]),
  title: z.string().min(2).max(200),
  description: z.string().min(2).max(1000),
  href: z.string().max(500).optional(),
});

router.post("/", ah(async (req, res) => {
  const body = createSchema.safeParse(req.body);
  if (!body.success) throw new HttpError(400, "Invalid notification payload");
  const created = await repo.createNotification({
    userId: req.user?.sub,
    type: body.data.type,
    title: body.data.title,
    description: body.data.description,
    href: body.data.href,
  });
  res.status(201).json({ ...created, userId: undefined });
}));

export default router;
