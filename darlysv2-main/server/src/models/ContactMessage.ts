import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const contactSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String },
    message: { type: String, required: true },
    is_read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } },
);

export const ContactMessage = mongoose.model("ContactMessage", contactSchema);
