import { Router } from "express";
import { repo } from "../data/repo.js";
import { HttpError } from "../middleware/error.js";
import { ah } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", ah(async (_req, res) => {
  res.json(await repo.listCases());
}));

router.get("/:id", ah(async (req, res) => {
  const found = await repo.getCase(String(req.params.id));
  if (!found) throw new HttpError(404, "Case not found");
  res.json(found);
}));

export default router;
