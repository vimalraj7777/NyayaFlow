import { Router } from "express";
import { repo } from "../data/repo.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (_req, res) => {
  res.json(await repo.getAnalytics());
}));

router.get("/courts", ah(async (_req, res) => {
  res.json(await repo.getCourtUtilization());
}));

router.get("/judges", ah(async (_req, res) => {
  res.json(await repo.getJudgeWorkload());
}));

export default router;
