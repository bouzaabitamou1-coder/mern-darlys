import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const lockSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    room_id: { type: String, required: true, ref: "Room" },
    check_in: { type: String, required: true },
    check_out: { type: String, required: true },
    session_id: { type: String, required: true },
    expires_at: { type: Date, required: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } },
);

lockSchema.index({ session_id: 1 });
lockSchema.index({ expires_at: 1 });

export const ReservationLock = mongoose.model("ReservationLock", lockSchema);
