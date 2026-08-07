import { Router } from "express";
import { repo } from "../data/repo.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.use(requireAuth);
router.use(requireRoles("SUPER_ADMIN", "ADMIN"));

router.get("/users", ah(async (_req, res) => {
  const users = await repo.listUsersPublic();
  res.json(users.map(({ passwordHash: _ph, ...rest }) => rest));
}));

router.get("/audit", ah(async (_req, res) => {
  res.json(await repo.listAudit());
}));

router.post("/users", ah(async (req, res) => {
  const { name, email, role, title, courtId } = req.body ?? {};
  if (typeof name !== "string" || typeof email !== "string" || typeof role !== "string") {
    res.status(400).json({ error: "name, email and role are required" });
    return;
  }
  const user = await repo.createUser({ name, email, role: role as never, title, courtId });
  res.status(201).json({ ...user, passwordHash: undefined });
}));

export default router;
