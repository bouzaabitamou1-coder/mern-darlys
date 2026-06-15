import { Router } from "express";
import crypto from "crypto";
import { ContactMessage } from "../models/ContactMessage.js";
import { requireAuth, requireAdmin, isTenantAdmin, type AuthRequest } from "../middleware/auth.js";
import { toApiDoc, toApiList } from "../utils/serialize.js";

const router = Router();

router.get("/", requireAuth, requireAdmin, async (_req, res) => {
  const messages = await ContactMessage.find().sort({ created_at: -1 }).lean();
  res.json(toApiList(messages as Record<string, unknown>[]));
});

router.post("/", async (req, res) => {
  const body = req.body;
  const msg = await ContactMessage.create({
    _id: crypto.randomUUID(),
    ...body,
  });

  import("../services/notifications.js").then((n) => {
    n.sendTelegramMessage(`✉️ <b>New Contact Message</b>\n\nFrom: ${body.name} (${body.email})\nSubject: ${body.subject || "No subject"}\n\n${body.message}`);
  });

  res.status(201).json(toApiDoc(msg.toObject() as Record<string, unknown>));
});

router.patch("/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const msg = await ContactMessage.findById(req.params.id);
  if (!msg) return res.status(404).json({ error: "Not found" });
  Object.assign(msg, req.body);
  await msg.save();
  res.json(toApiDoc(msg.toObject() as Record<string, unknown>));
});

export default router;
