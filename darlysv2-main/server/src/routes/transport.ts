import { Router } from "express";
import crypto from "crypto";
import { TransportBooking } from "../models/TransportBooking.js";
import { requireAuth, requireAdmin, isTenantAdmin, optionalAuth, type AuthRequest } from "../middleware/auth.js";
import { toApiDoc, toApiList } from "../utils/serialize.js";

const router = Router();

router.get("/", requireAuth, requireAdmin, async (_req, res) => {
  const items = await TransportBooking.find().sort({ created_at: -1 }).lean();
  res.json(toApiList(items as Record<string, unknown>[]));
});

router.post("/", optionalAuth, async (req: AuthRequest, res) => {
  const body = req.body;
  const item = await TransportBooking.create({
    _id: crypto.randomUUID(),
    ...body,
    user_id: req.user?._id ?? body.user_id ?? null,
  });

  import("../services/notifications.js").then((n) => {
    n.sendTelegramMessage(`🚗 <b>New Transport Request</b>\n\nName: ${body.guest_name}\nAddress: ${body.pickup_address}\nDate: ${body.pickup_datetime}\nPassengers: ${body.passengers}`);
  });

  res.status(201).json(toApiDoc(item.toObject() as Record<string, unknown>));
});

router.patch("/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const item = await TransportBooking.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Not found" });
  Object.assign(item, req.body);
  await item.save();
  res.json(toApiDoc(item.toObject() as Record<string, unknown>));
});

router.delete("/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const item = await TransportBooking.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Not found" });
  await item.deleteOne();
  res.json({ success: true });
});

export default router;
