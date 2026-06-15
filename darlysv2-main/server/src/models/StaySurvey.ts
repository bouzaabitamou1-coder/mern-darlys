import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

const surveySchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    tenant_id: { type: String, required: true, ref: "Tenant" },
    booking_id: { type: String, ref: "Booking" },
    guest_name: { type: String },
    guest_email: { type: String, required: true },
    overall_rating: { type: Number, required: true, min: 1, max: 5 },
    cleanliness: { type: Number, min: 1, max: 5 },
    service: { type: Number, min: 1, max: 5 },
    comfort: { type: Number, min: 1, max: 5 },
    food: { type: Number, min: 1, max: 5 },
    would_recommend: { type: Boolean },
    comments: { type: String },
    photo_url: { type: String },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } },
);

export const StaySurvey = mongoose.model("StaySurvey", surveySchema);
