import crypto from "crypto";
import mongoose, { Schema, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    display_name: { type: String },
    phone: { type: String },
    roles: {
      type: [String],
      enum: ["admin", "receptionist", "manager", "editor"],
      default: [],
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

export const User = mongoose.model("User", userSchema);
export type UserDoc = InferSchemaType<typeof userSchema>;
