import { Router } from "express";
import { repo } from "../data/repo.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (req, res) => {
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  res.json(await repo.listHearings(date));
}));

export default router;
