import { Booking } from "../models/Booking.js";
import { ReservationLock } from "../models/ReservationLock.js";
import { Room } from "../models/Room.js";
import { rangesOverlap } from "../utils/dates.js";

export async function cleanupExpiredLocks() {
  await ReservationLock.deleteMany({ expires_at: { $lt: new Date() } });
}

export async function checkAvailability(
  roomId: string,
  checkIn: string,
  checkOut: string,
  sessionId?: string,
) {
  await cleanupExpiredLocks();

  const bookingConflicts = await Booking.find({
    room_id: roomId,
    status: { $in: ["pending", "confirmed"] },
    check_in: { $lt: checkOut },
    check_out: { $gt: checkIn },
  }).select("_id");

  const lockConflicts = await ReservationLock.find({
    room_id: roomId,
    expires_at: { $gt: new Date() },
    check_in: { $lt: checkOut },
    check_out: { $gt: checkIn },
  }).select("session_id expires_at");

  const activeForeignLocks = lockConflicts.filter((l) => l.session_id !== sessionId);
  const hasBookingConflict = bookingConflicts.length > 0;
  const hasLockConflict = activeForeignLocks.length > 0;
  const available = !hasBookingConflict && !hasLockConflict;

  let lockExpiresAt: string | null = null;
  if (hasLockConflict) {
    const soonest = [...activeForeignLocks].map((l) => l.expires_at).sort((a, b) => a.getTime() - b.getTime())[0];
    lockExpiresAt = soonest?.toISOString() ?? null;
  }

  return {
    available,
    reason: available ? null : hasBookingConflict ? "booked" : "held",
    lockExpiresAt,
  };
}

export async function getRoomInventory(roomId: string, checkIn: string, checkOut: string) {
  const room = await Room.findById(roomId);
  if (!room) return 0;
  const booked = await Booking.countDocuments({
    room_id: roomId,
    status: { $in: ["pending", "confirmed"] },
    check_in: { $lt: checkOut },
    check_out: { $gt: checkIn },
  });
  return Math.max(0, room.inventory_count - booked);
}

export async function getUnavailableRanges(roomId: string) {
  await cleanupExpiredLocks();
  const today = new Date().toISOString().slice(0, 10);

  const bookings = await Booking.find({
    room_id: roomId,
    status: { $in: ["pending", "confirmed"] },
    check_out: { $gte: today },
  }).select("check_in check_out");

  const locks = await ReservationLock.find({
    room_id: roomId,
    expires_at: { $gt: new Date() },
  }).select("check_in check_out");

  return [
    ...bookings.map((b) => ({ check_in: b.check_in, check_out: b.check_out })),
    ...locks.map((l) => ({ check_in: l.check_in, check_out: l.check_out })),
  ];
}

export function rangesConflict(
  roomId: string,
  checkIn: string,
  checkOut: string,
  excludeBookingId?: string,
) {
  return Booking.find({
    room_id: roomId,
    status: { $in: ["pending", "confirmed"] },
    check_in: { $lt: checkOut },
    check_out: { $gt: checkIn },
    ...(excludeBookingId ? { _id: { $ne: excludeBookingId } } : {}),
  });
}
