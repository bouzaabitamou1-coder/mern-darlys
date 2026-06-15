import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const paymentEventSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, ref: "Tenant" },
    booking_id: { type: String, ref: "Booking" },
    stripe_event_id: { type: String, required: true, unique: true },
    event_type: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } },
);

export const PaymentEvent = mongoose.model("PaymentEvent", paymentEventSchema);
