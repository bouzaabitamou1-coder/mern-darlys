import mongoose, { Schema } from "mongoose";
import crypto from "crypto";

const roomSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    category: { type: String, enum: ["Standard", "Deluxe", "Suite"], required: true },
    price_per_night: { type: Number, required: true },
    size: { type: String, required: true },
    max_guests: { type: Number, default: 2 },
    description: { type: String },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] },
    is_available: { type: Boolean, default: true },
    inventory_count: { type: Number, default: 1 },
    group_discount_threshold: { type: Number, default: 5 },
    group_discount_percent: { type: Number, default: 10 },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

roomSchema.index({ tenant_id: 1, slug: 1 }, { unique: true });

export const Room = mongoose.model("Room", roomSchema);
