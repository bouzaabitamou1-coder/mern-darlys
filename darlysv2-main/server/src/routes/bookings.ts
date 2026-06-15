import { Router } from "express";
import crypto from "crypto";
import { Booking } from "../models/Booking.js";
import { Room } from "../models/Room.js";
import { ReservationLock } from "../models/ReservationLock.js";
import { requireAuth, requireAdmin, isTenantAdmin, optionalAuth, type AuthRequest } from "../middleware/auth.js";
import { toApiDoc, toApiList } from "../utils/serialize.js";
import { rangesConflict } from "../services/availability.js";
import { computeBookingTotal } from "../services/pricing.js";
import { getStripe } from "../services/stripe.js";
import { config } from "../config.js";
import { nightsBetween } from "../utils/dates.js";

const router = Router();

async function enrichBooking(booking: Record<string, unknown>) {
  const room = await Room.findById(booking.room_id as string).select("name price_per_night group_discount_threshold group_discount_percent").lean();
  return {
    ...booking,
    rooms: room ? { name: room.name } : null,
  };
}

router.get("/", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log("Getting bookings...");
    const bookings = await Booking.find().sort({ created_at: -1 }).lean();
    const enriched = await Promise.all(bookings.map((b) => enrichBooking(b as Record<string, unknown>)));
    console.log("Returning", enriched.length, "bookings");
    res.json(toApiList(enriched));
  } catch (err: any) {
    console.error("Get bookings error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).lean();
    if (!booking) return res.status(404).json({ error: "Not found" });
    const enriched = await enrichBooking(booking as Record<string, unknown>);
    res.json(toApiDoc(enriched));
  } catch (err: any) {
    console.error("Get booking error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.post("/", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body;
    const id = body.id || crypto.randomUUID();
    const conflicts = await rangesConflict(body.room_id, body.check_in, body.check_out).exec();
    if (conflicts.length > 0) {
      return res.status(409).json({ error: "Room not available for selected dates" });
    }

    const booking = await Booking.create({
      _id: id,
      ...body,
      user_id: req.user?._id ?? body.user_id ?? null,
    });

    // Get room name for Telegram notification
    const room = await Room.findById(body.room_id).select("name").lean();
    const roomName = room?.name || body.room_id;

    import("../services/notifications.js").then((n) => {
      let msg = `🛎️ <b>New Booking Request</b>\n\n`;
      msg += `<b>Guest:</b> ${body.guest_name}\n`;
      msg += `<b>Email:</b> ${body.guest_email}\n`;
      if (body.guest_phone) msg += `<b>Phone:</b> ${body.guest_phone}\n`;
      msg += `<b>Room:</b> ${roomName}\n`;
      msg += `<b>Dates:</b> ${body.check_in} to ${body.check_out}\n`;
      msg += `<b>Guests:</b> ${body.num_guests} adults`;
      if (body.num_children > 0) msg += ` + ${body.num_children} children`;
      msg += `\n<b>Total:</b> $${body.total_price.toFixed(2)}\n`;
      if (body.special_requests) msg += `\n<b>Special Requests:</b>\n${body.special_requests}`;
      msg += `\n\nPlease check the admin dashboard for details.`;
      n.sendTelegramMessage(msg);
    });

    res.status(201).json(toApiDoc(booking.toObject() as Record<string, unknown>));
  } catch (err: any) {
    console.error("Create booking error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.patch("/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log("Updating booking", req.params.id, "with", req.body);
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Not found" });
    Object.assign(booking, req.body);
    await booking.save();
    console.log("Booking updated");
    res.json(toApiDoc(booking.toObject() as Record<string, unknown>));
  } catch (err: any) {
    console.error("Update booking error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.delete("/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    console.log("Deleting booking", req.params.id);
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Not found" });
    await booking.deleteOne();
    console.log("Booking deleted");
    res.json({ success: true });
  } catch (err: any) {
    console.error("Delete booking error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.post("/checkout", async (req, res) => {
  try {
    const { bookingId, roomName, nights, guestEmail, guestName, guestPhone, roomId, checkIn, checkOut } = req.body;
    if (!bookingId || !guestEmail) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.payment_status === "paid") {
      return res.status(409).json({ error: "Booking already paid" });
    }

    const serverTotal = await computeBookingTotal(
      booking.room_id,
      booking.check_in,
      booking.check_out,
      booking.num_guests,
    );
    booking.total_price = serverTotal;
    await booking.save();

    if (roomId && checkIn && checkOut) {
      const conflicts = await rangesConflict(roomId, checkIn, checkOut, bookingId).exec();
      if (conflicts.length > 0) {
        return res.status(409).json({ error: "Room is not available for the selected dates" });
      }
      await ReservationLock.deleteMany({ session_id: bookingId });
      await ReservationLock.create({
        _id: crypto.randomUUID(),
        tenant_id: booking.tenant_id,
        room_id: roomId,
        check_in: checkIn,
        check_out: checkOut,
        session_id: bookingId,
        expires_at: new Date(Date.now() + 15 * 60 * 1000),
      });
    }

    const stripe = getStripe();
    if (!stripe) {
      return res.status(503).json({ error: "Stripe not configured" });
    }

    const customers = await stripe.customers.list({ email: guestEmail, limit: 1 });
    const customerId = customers.data[0]?.id;
    const computedNights = nights ?? nightsBetween(booking.check_in, booking.check_out);
    const origin = req.headers.origin || config.clientUrl;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : guestEmail,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${roomName} - ${computedNights} night${computedNights > 1 ? "s" : ""}`,
              description: "Booking at Dar Lys, Fès",
            },
            unit_amount: Math.round(serverTotal * 100),
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${origin}/booking-confirmation?id=${bookingId}`,
      cancel_url: `${origin}/booking${roomId ? `?room=${roomId}` : ""}`,
      metadata: { booking_id: bookingId },
    });

    booking.stripe_checkout_session_id = session.id;
    booking.payment_intent_id = (session.payment_intent as string) || undefined;
    await booking.save();

    res.json({ url: session.url });
  } catch (err: any) {
    console.error("Checkout error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

router.post("/:id/refund", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.payment_status !== "paid") {
      return res.status(400).json({ error: "Booking is not paid" });
    }

    const stripe = getStripe();
    if (!stripe || !booking.payment_intent_id) {
      return res.status(503).json({ error: "Stripe not configured or no payment intent" });
    }

    const refund = await stripe.refunds.create({
      payment_intent: booking.payment_intent_id,
      amount: Math.round(booking.total_price * 100),
      reason: req.body.reason || "requested_by_customer",
    });

    booking.payment_status = "refunded";
    booking.status = "cancelled";
    await booking.save();

    res.json({ refundId: refund.id, amount: booking.total_price });
  } catch (err: any) {
    console.error("Refund error:", err);
    console.error(err.stack);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

export default router;
