import { Router } from "express";
import { Room } from "../models/Room.js";
import { requireAuth, requireAdmin, isTenantAdmin, type AuthRequest } from "../middleware/auth.js";
import { toApiDoc, toApiList } from "../utils/serialize.js";
import { getUnavailableRanges } from "../services/availability.js";

const router = Router();

router.get("/", async (req, res) => {
  const filter: Record<string, unknown> = {};
  if (req.query.tenant_id) filter.tenant_id = req.query.tenant_id;
  if (req.query.is_available === "true") filter.is_available = true;
  const rooms = await Room.find(filter).sort({ price_per_night: -1 }).lean();
  res.json(toApiList(rooms as Record<string, unknown>[]));
});

router.get("/:idOrSlug", async (req, res) => {
  const param = req.params.idOrSlug;
  const isUuid = /^[0-9a-f-]{36}$/i.test(param);
  const room = isUuid
    ? await Room.findById(param).lean()
    : await Room.findOne({ slug: param }).lean();
  if (!room) return res.status(404).json({ error: "Room not found" });
  res.json(toApiDoc(room as Record<string, unknown>));
});

router.get("/:id/unavailable-ranges", async (req, res) => {
  const ranges = await getUnavailableRanges(req.params.id);
  res.json(ranges);
});

router.patch("/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ error: "Not found" });
  Object.assign(room, req.body);
  await room.save();
  res.json(toApiDoc(room.toObject() as Record<string, unknown>));
});

export default router;
