import { Router } from "express";
import { repo } from "../data/repo.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (_req, res) => {
  res.json(await repo.listConflicts());
}));

export default router;
