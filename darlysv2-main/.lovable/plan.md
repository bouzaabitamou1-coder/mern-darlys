## Problem

The concierge AI says the cheapest room is "150 MAD", which is wrong. The Standard Room is actually **€150 / night** (≈ 1,635 MAD).

The data is inconsistent:
- `rooms.price_per_night` is stored as a **EUR-denominated** number (e.g. 150, 230, 350, 500 for Dar Lys). The public `/rooms` page treats it as EUR and converts via the `CurrencyContext` (1 EUR ≈ 10.9 MAD).
- But every row in `tenants.default_currency` is set to **`MAD`**, and the concierge-ai edge function uses that field to label prices ("150 MAD/night") in the AI's system prompt.

So the AI is reading "150" and slapping the wrong currency on it.

## Fix

Make the stored price's currency match what the AI tells guests. Stored prices are EUR, so:

1. **Update `tenants.default_currency` to `EUR`** for all 20 tenants. The concierge prompt already uses `${currency}` for every price reference and for the budget-conversion rules, so changing this single field is enough — the AI will then say "150 EUR/night", and the EUR→MAD/USD/GBP conversion hints in the prompt remain correct.
2. **No code change required** in `concierge-ai/index.ts` — the prompt is already currency-agnostic via `${currency}`. The conversion rates table inside the system prompt (1 EUR ≈ 11 MAD, etc.) already assumes the base is EUR, which now matches.
3. **No frontend change required** — `CurrencyContext` already assumes EUR base, and the room cards on `/rooms` already display the correct €150 / DH 1,635 / $162 depending on the switcher.

## Verification

After the data update, ask the concierge "what's your cheapest room?" — it should answer "Standard Room — 150 EUR/night" (and convert if the guest gave a budget in another currency).

## Out of scope

- No schema changes, no edge-function code changes, no UI changes.
- If you later want prices natively stored in MAD instead, that would be a separate migration (multiply every `price_per_night` by ~10.9 and flip `CurrencyContext`'s base). Let me know if you'd prefer that direction instead.
