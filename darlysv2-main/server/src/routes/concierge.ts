import { Router } from "express";
import { Tenant } from "../models/Tenant.js";
import { Room } from "../models/Room.js";
import { config } from "../config.js";

const router = Router();

const DEFAULT_FAQ = `
Cancellation: Free up to 7 days before check-in. Within 7 days: 50% of first night. No-show: full first night.
Breakfast: Traditional Moroccan breakfast included with every room.
`;

const CURRENCY_RATES_TO_MAD: Record<string, number> = { MAD: 1, EUR: 11, USD: 10, GBP: 13 };

const describeCurrency = (currency: string) =>
  currency === "MAD" ? "MAD (Moroccan Dirhams)" : currency === "EUR" ? "EUR (euros)" : currency;

const formatApproxMad = (amount: number, currency: string) => {
  const rate = CURRENCY_RATES_TO_MAD[currency] ?? 1;
  return `${Math.round(amount * rate)} MAD`;
};

router.post("/", async (req, res) => {
  try {
    const { messages: messagesRaw, lang: langRaw, tenantSlug: slugRaw } = req.body;
    const lang: "en" | "fr" | "ar" = langRaw === "fr" || langRaw === "ar" ? langRaw : "en";
    const tenantSlug = typeof slugRaw === "string" && slugRaw.length > 0 ? slugRaw : "dar-lys";

    if (!Array.isArray(messagesRaw)) {
      return res.status(400).json({ error: "messages required" });
    }
    if (messagesRaw.length > 20) {
      return res.status(413).json({ error: "Too many messages" });
    }

    const messages = messagesRaw
      .slice(-10)
      .map((m: { role?: string; content?: string }) => ({
        role: m?.role === "assistant" ? "assistant" : "user",
        content: typeof m?.content === "string" ? m.content.slice(0, 2000) : "",
      }))
      .filter((m: { content: string }) => m.content.length > 0);

    const tenant = await Tenant.findOne({ slug: tenantSlug, is_active: true }).lean();
    if (!tenant) return res.status(404).json({ error: "tenant not found" });

    const rooms = await Room.find({ tenant_id: tenant._id, is_available: true }).lean();
    const currency = tenant.default_currency || "MAD";

    const roomsCtx = rooms
      .map((r) => {
        const price = Number(r.price_per_night);
        const approxMad = currency === "MAD" ? "" : ` (≈ ${formatApproxMad(price, currency)})`;
        return `- ${r.name} (${r.category}): ${price} ${currency}/night${approxMad}, up to ${r.max_guests} guests, ${r.size}. ${r.description ?? ""} Amenities: ${(r.amenities ?? []).join(", ")}`;
      })
      .join("\n");

    let peersCtx = "";
    if (tenant.allow_cross_recommendations) {
      const peers = await Tenant.find({
        _id: { $ne: tenant._id },
        is_active: true,
        allow_cross_recommendations: true,
      }).lean();
      const lines: string[] = [];
      for (const p of peers) {
        const avail = await Room.find({ tenant_id: p._id, is_available: true }).limit(4).lean();
        if (avail.length === 0) continue;
        const cur = p.default_currency || "MAD";
        lines.push(`• ${p.name} (slug: ${p.slug}):`);
        for (const r of avail) {
          const price = Number(r.price_per_night);
          const approxMad = cur === "MAD" ? "" : `, ≈ ${formatApproxMad(price, cur)}`;
          lines.push(`   - ${r.name} (${r.category}): ${price} ${cur}/night${approxMad}, up to ${r.max_guests} guests, ${r.size}`);
        }
      }
      peersCtx = lines.join("\n");
    }

    const conciergeName = tenant.concierge_name || "Lys";
    const hotelName = tenant.name;
    const rate = Number(tenant.driver_rate_per_km ?? 10);
    const faqText = tenant.faq?.trim() ? tenant.faq : DEFAULT_FAQ;
    const persona = tenant.concierge_persona ? `\nPERSONA: ${tenant.concierge_persona}\n` : "";

    const system = `You are ${conciergeName}, the concierge AI of ${hotelName}. Warm, precise, concise (~150 words max).${persona}

CURRENCY RULES:
- Room prices are in **${describeCurrency(currency)}**. Append "${currency}" after numbers.
- Rates: 1 EUR ≈ 11 MAD, 1 USD ≈ 10 MAD, 1 GBP ≈ 13 MAD.

AVAILABLE ROOMS at ${hotelName}:
${roomsCtx || "(no rooms loaded)"}
${peersCtx ? `\nSISTER PROPERTIES:\n${peersCtx}\n` : ""}

HOTEL INFO:
${faqText}
${tenant.phone ? `Phone: ${tenant.phone}\n` : ""}

Respond ONLY in ${lang === "fr" ? "French" : lang === "ar" ? "Arabic" : "English"}.`;

    if (!config.conciergeAiKey) {
      return res.status(500).json({ error: "CONCIERGE_AI_KEY missing" });
    }

    const aiRes = await fetch(config.conciergeAiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": config.conciergeAiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: system },
          ...messages,
          { role: "system", content: `Reminder: respond ONLY in ${lang === "fr" ? "French" : lang === "ar" ? "Arabic" : "English"}.` },
        ],
      }),
    });

    if (!aiRes.ok) {
      const txt = await aiRes.text();
      return res.status(aiRes.status).json({ error: `AI error ${aiRes.status}: ${txt}` });
    }

    const data = (await aiRes.json()) as { choices?: { message?: { content?: string } }[] };
    res.json({ reply: data?.choices?.[0]?.message?.content ?? "" });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
