import { Router } from "express";
import { PaymentEvent } from "../models/PaymentEvent.js";
import { OperaSyncLog } from "../models/OperaSyncLog.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { toApiList } from "../utils/serialize.js";

const router = Router();

router.get("/payment-events", requireAuth, requireAdmin, async (_req, res) => {
  const events = await PaymentEvent.find().sort({ created_at: -1 }).limit(50).lean();
  res.json(toApiList(events as Record<string, unknown>[]));
});

router.get("/opera-sync-log", requireAuth, requireAdmin, async (_req, res) => {
  const logs = await OperaSyncLog.find().sort({ created_at: -1 }).limit(50).lean();
  res.json(toApiList(logs as Record<string, unknown>[]));
});

export default router;
