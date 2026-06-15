import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const operaSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, ref: "Tenant" },
    booking_id: { type: String, ref: "Booking" },
    action: { type: String, required: true },
    request_payload: { type: Schema.Types.Mixed },
    response_payload: { type: Schema.Types.Mixed },
    status: { type: String, default: "pending" },
    error_message: { type: String },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } },
);

export const OperaSyncLog = mongoose.model("OperaSyncLog", operaSchema);
