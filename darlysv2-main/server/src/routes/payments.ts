import { Router, type Request, type Response } from "express";
import express from "express";
import { Booking } from "../models/Booking.js";
import { PaymentEvent } from "../models/PaymentEvent.js";
import { ReservationLock } from "../models/ReservationLock.js";
import { config } from "../config.js";
import { getStripe } from "../services/stripe.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { toApiList } from "../utils/serialize.js";
import crypto from "crypto";

const router = Router();

// Admin route to list payment events
router.get("/", requireAuth, requireAdmin, async (_req, res) => {
  const events = await PaymentEvent.find().sort({ created_at: -1 }).lean();
  res.json(toApiList(events as Record<string, unknown>[]));
});

router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    const stripe = getStripe();
    if (!stripe) return res.status(503).send("Stripe not configured");

    const sig = req.headers["stripe-signature"] as string;
    let event;

    try {
      if (config.stripeWebhookSecret && sig) {
        event = stripe.webhooks.constructEvent(req.body, sig, config.stripeWebhookSecret);
      } else {
        event = JSON.parse(req.body.toString());
        console.warn("No webhook secret — skipping signature verification");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid signature";
      return res.status(400).send(`Webhook Error: ${message}`);
    }

    const obj = event.data.object as Record<string, unknown>;
    const bookingId = (obj.metadata as Record<string, string>)?.booking_id;

    await PaymentEvent.create({
      _id: crypto.randomUUID(),
      stripe_event_id: event.id,
      event_type: event.type,
      payload: obj,
      booking_id: bookingId || null,
    });

    if (event.type === "checkout.session.completed") {
      if (bookingId) {
        await Booking.findByIdAndUpdate(bookingId, {
          status: "confirmed",
          payment_status: "paid",
          payment_intent_id: obj.payment_intent,
          stripe_checkout_session_id: obj.id,
        });
        await ReservationLock.deleteMany({ session_id: bookingId });
      }
    }

    res.json({ received: true });
  },
);

export default router;
