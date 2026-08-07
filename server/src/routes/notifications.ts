import { Router } from "express";
import { repo } from "../data/repo.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (_req, res) => {
  res.json(await repo.listNotifications());
}));

router.post("/:id/read", (req, res) => {
  res.json({ ok: true, id: req.params.id });
});

export default router;
