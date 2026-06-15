import { Room } from "../models/Room.js";
import { nightsBetween } from "../utils/dates.js";

export async function computeBookingTotal(
  roomId: string,
  checkIn: string,
  checkOut: string,
  numGuests: number,
) {
  const room = await Room.findById(roomId);
  if (!room) throw new Error("Room not found");
  const nights = nightsBetween(checkIn, checkOut);
  let total = room.price_per_night * nights;
  if (
    room.group_discount_threshold &&
    numGuests >= room.group_discount_threshold &&
    room.group_discount_percent
  ) {
    total *= 1 - room.group_discount_percent / 100;
  }
  return Math.round(total * 100) / 100;
}
