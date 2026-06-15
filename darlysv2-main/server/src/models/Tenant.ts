import crypto from "crypto";
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const tenantSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    slug: { type: String, required: true, unique: true, lowercase: true },
    name: { type: String, required: true },
    description: { type: String },
    images: { type: [String], default: [] },
    contact_email: { type: String },
    phone: { type: String },
    address: { type: String },
    location_lat: { type: Number },
    location_lng: { type: Number },
    logo_url: { type: String },
    primary_color: { type: String, default: "#1e3a5f" },
    accent_color: { type: String, default: "#c9a84c" },
    font_display: { type: String, default: "Playfair Display" },
    font_body: { type: String, default: "Cormorant Garamond" },
    concierge_name: { type: String, default: "Lys" },
    concierge_persona: { type: String },
    faq: { type: String },
    driver_rate_per_km: { type: Number, default: 10 },
    default_currency: { type: String, default: "EUR" },
    allowed_origins: { type: [String], default: [] },
    allow_cross_recommendations: { type: Boolean, default: false },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

export type TenantDoc = InferSchemaType<typeof tenantSchema> & { _id: string };
export const Tenant = mongoose.model("Tenant", tenantSchema);
