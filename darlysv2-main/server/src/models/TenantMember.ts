import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const tenantMemberSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    user_id: { type: String, required: true, ref: "User" },
    role: { type: String, enum: ["owner", "admin", "staff"], required: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } },
);

tenantMemberSchema.index({ tenant_id: 1, user_id: 1 }, { unique: true });

export const TenantMember = mongoose.model("TenantMember", tenantMemberSchema);
