import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const bookingSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    room_id: { type: String, required: true, ref: "Room" },
    user_id: { type: String, ref: "User" },
    guest_name: { type: String, required: true },
    guest_email: { type: String, required: true },
    guest_phone: { type: String },
    family_name: { type: String },
    id_document: { type: String },
    check_in: { type: String, required: true },
    check_out: { type: String, required: true },
    num_guests: { type: Number, default: 1 },
    special_requests: { type: String },
    total_price: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "confirmed", "cancelled", "completed"],
      default: "pending",
    },
    payment_status: {
      type: String,
      enum: ["unpaid", "paid", "refunded"],
      default: "unpaid",
    },
    payment_intent_id: { type: String },
    stripe_checkout_session_id: { type: String },
    opera_confirmation_number: { type: String },
    add_ons: { type: [String], default: [] },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

bookingSchema.index({ room_id: 1, check_in: 1, check_out: 1, status: 1 });

export const Booking = mongoose.model("Booking", bookingSchema);
