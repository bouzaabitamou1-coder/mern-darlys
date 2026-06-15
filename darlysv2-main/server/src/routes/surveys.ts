import { Router } from "express";
import crypto from "crypto";
import { StaySurvey } from "../models/StaySurvey.js";
import { toApiDoc, toApiList } from "../utils/serialize.js";

const router = Router();

router.get("/", async (_req, res) => {
  const surveys = await StaySurvey.find().sort({ created_at: -1 }).lean();
  res.json(toApiList(surveys as Record<string, unknown>[]));
});

router.post("/", async (req, res) => {
  const body = req.body;
  const survey = await StaySurvey.create({
    _id: crypto.randomUUID(),
    ...body,
  });
  res.status(201).json(toApiDoc(survey.toObject() as Record<string, unknown>));
});

export default router;
