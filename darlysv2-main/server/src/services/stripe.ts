import Stripe from "stripe";
import { config } from "../config.js";

let stripe: Stripe | null = null;

export function getStripe() {
  if (!config.stripeSecretKey) return null;
  if (!stripe) stripe = new Stripe(config.stripeSecretKey);
  return stripe;
}
