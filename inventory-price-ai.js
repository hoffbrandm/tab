/**
 * UK rough price lookup via the same Gemini/Anthropic key as Smart understanding.
 * Never sends gist data — item title and optional note only.
 */

import { AI_MODEL_IDS, priceEstimatesEnabled, readAiSettings } from "./inventory-ai-settings.js";
import { DEFAULT_GEMINI_MODEL } from "./inventory-gemini-models.js";
import {
  AI_TIMEOUT_MS,
  fetchAnthropic,
  fetchGeminiResolving,
  withTimeout,
} from "./inventory-ai.js";
import { parseJsonLoose } from "./inventory-understand-schema.js";
import {
  ESTIMATE_SOURCE_AR,
  estimateNeedsRefresh,
  itemPriceQueryText,
  parsePriceEstimate,
  roundEstimateGbp,
} from "./inventory-price-estimate.js";

export function validatePricePayload(data) {
  if (!data || typeof data !== "object") return null;
  const amount = roundEstimateGbp(data.amount_gbp ?? data.estimate_gbp);
  if (amount == null) return null;
  const low = roundEstimateGbp(data.range_low_gbp ?? data.low_gbp) ?? amount;
  const high = roundEstimateGbp(data.range_high_gbp ?? data.high_gbp) ?? amount;
  return {
    amount_gbp: amount,
    range_low_gbp: Math.min(low, amount),
    range_high_gbp: Math.max(high, amount),
    source_label: ESTIMATE_SOURCE_AR,
    checked_at: new Date().toISOString(),
    user_override: false,
  };
}

export async function lookupUkPriceEstimate(
  item,
  { settings, fetchImpl = fetch, storage, force = false } = {},
) {
  const key = settings?.apiKey?.trim();
  if (!priceEstimatesEnabled(settings)) {
    return { ok: false, code: "no-key", message: "Add an API key under Smart understanding to use the AR bot." };
  }
  if (!force && item?.priceEstimate && !estimateNeedsRefresh(item.priceEstimate)) {
    return { ok: true, estimate: item.priceEstimate, cached: true };
  }
  const userText = itemPriceQueryText(item);
  const context = { items: [], places: [], containers: [] };
  const provider = settings.provider === "anthropic" ? "anthropic" : "gemini";
  try {
    let text;
    if (provider === "gemini") {
      const { text: out } = await withTimeout(fetchGeminiResolving({
        apiKey: key,
        model: settings.geminiModel || DEFAULT_GEMINI_MODEL,
        userText,
        mode: "price",
        context,
        fetchImpl,
        storage,
      }), AI_TIMEOUT_MS);
      text = out;
    } else {
      text = await withTimeout(fetchAnthropic({
        apiKey: key,
        model: AI_MODEL_IDS.anthropic,
        userText,
        mode: "price",
        context,
        fetchImpl,
      }), AI_TIMEOUT_MS);
    }
    const parsed = parseJsonLoose(text);
    const estimate = validatePricePayload(parsed);
    if (!estimate) {
      return { ok: false, code: "bad-response", message: "Could not read a price from the model." };
    }
    return { ok: true, estimate: parsePriceEstimate(estimate), cached: false };
  } catch (error) {
    return { ok: false, code: "error", message: String(error.message || error) };
  }
}
