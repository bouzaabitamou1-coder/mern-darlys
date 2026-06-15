import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const transportSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    user_id: { type: String, ref: "User" },
    booking_id: { type: String, ref: "Booking" },
    guest_name: { type: String, required: true },
    guest_email: { type: String, required: true },
    guest_phone: { type: String },
    pickup_address: { type: String, required: true },
    pickup_lat: { type: Number },
    pickup_lng: { type: Number },
    pickup_datetime: { type: Date, required: true },
    distance_km: { type: Number, default: 0 },
    estimated_fee_dh: { type: Number, default: 0 },
    passengers: { type: Number, default: 1 },
    flight_or_train_no: { type: String },
    notes: { type: String },
    status: { type: String, default: "pending" },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

export const TransportBooking = mongoose.model("TransportBooking", transportSchema);
