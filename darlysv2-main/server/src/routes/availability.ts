import { Router } from "express";
import crypto from "crypto";
import { ReservationLock } from "../models/ReservationLock.js";
import { Room } from "../models/Room.js";
import { checkAvailability, getRoomInventory } from "../services/availability.js";
import { parseDateOnly } from "../utils/dates.js";

const router = Router();

router.post("/check", async (req, res) => {
  const { roomId, checkIn, checkOut, sessionId } = req.body;
  if (!roomId || !checkIn || !checkOut) {
    return res.status(400).json({ error: "Missing roomId, checkIn, or checkOut" });
  }
  const ci = parseDateOnly(checkIn);
  const co = parseDateOnly(checkOut);
  if (Number.isNaN(ci.getTime()) || Number.isNaN(co.getTime()) || co <= ci) {
    return res.status(400).json({ available: false, error: "Check-out must be after check-in" });
  }

  const result = await checkAvailability(roomId, checkIn, checkOut, sessionId);
  const inventory = await getRoomInventory(roomId, checkIn, checkOut);

  res.json({ ...result, inventory });
});

router.post("/locks", async (req, res) => {
  const { tenant_id, room_id, check_in, check_out, session_id } = req.body;
  if (!tenant_id || !room_id || !check_in || !check_out || !session_id) {
    return res.status(400).json({ error: "Missing lock fields" });
  }

  const room = await Room.findById(room_id);
  if (!room || room.tenant_id !== tenant_id) {
    return res.status(400).json({ error: "Invalid room" });
  }

  await ReservationLock.deleteMany({ session_id });
  const expires_at = new Date(Date.now() + 15 * 60 * 1000);
  const lock = await ReservationLock.create({
    _id: crypto.randomUUID(),
    tenant_id,
    room_id,
    check_in,
    check_out,
    session_id,
    expires_at,
  });
  res.status(201).json({ id: lock._id, expires_at: lock.expires_at });
});

router.delete("/locks/:sessionId", async (req, res) => {
  await ReservationLock.deleteMany({ session_id: req.params.sessionId });
  res.json({ success: true });
});

export default router;
