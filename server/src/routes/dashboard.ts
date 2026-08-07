import { Router } from "express";
import { repo } from "../data/repo.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/metrics", ah(async (_req, res) => {
  res.json(await repo.getDashboard());
}));

export default router;
