import { Router } from "express";
import crypto from "crypto";
import { Tenant } from "../models/Tenant.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { toApiDoc, toApiList } from "../utils/serialize.js";

const router = Router();

const publicFields =
  "slug name description images contact_email phone address location_lat location_lng logo_url primary_color accent_color font_display font_body concierge_name driver_rate_per_km default_currency is_active";

router.get("/public/:slug", async (req, res) => {
  const tenant = await Tenant.findOne({ slug: req.params.slug.toLowerCase(), is_active: true })
    .select(publicFields)
    .lean();
  if (!tenant) return res.status(404).json({ error: "Tenant not found" });
  res.json(toApiDoc(tenant as Record<string, unknown>));
});

router.get("/", requireAuth, requireAdmin, async (_req, res) => {
  const tenants = await Tenant.find()
    .select("slug name description images contact_email primary_color accent_color is_active allowed_origins allow_cross_recommendations created_at")
    .sort({ created_at: -1 })
    .lean();
  res.json(toApiList(tenants as Record<string, unknown>[]));
});

router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const body = req.body;
  const tenant = await Tenant.create({
    _id: crypto.randomUUID(),
    slug: String(body.slug).trim().toLowerCase(),
    name: String(body.name).trim(),
    description: body.description || null,
    images: body.images || [],
    contact_email: body.contact_email || null,
    primary_color: body.primary_color || "#1e3a5f",
    accent_color: body.accent_color || "#c9a84c",
    allowed_origins: body.allowed_origins || [],
  });
  res.status(201).json(toApiDoc(tenant.toObject() as Record<string, unknown>));
});

router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  const tenant = await Tenant.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!tenant) return res.status(404).json({ error: "Not found" });
  res.json(toApiDoc(tenant.toObject() as Record<string, unknown>));
});

export default router;
