/**
 * Vision call for inventory photo scan — uses Smart understanding key only (localStorage).
 */

import { AI_MODEL_IDS, photoScanEnabled, readAiSettings } from "./inventory-ai-settings.js";
import { DEFAULT_GEMINI_MODEL } from "./inventory-gemini-models.js";
import { AI_TIMEOUT_MS, withTimeout } from "./inventory-ai.js";
import { parseJsonLoose, systemPrompt } from "./inventory-understand-schema.js";
import { validatePhotoScanPayload } from "./inventory-photo-scan.js";

const SCAN_TIMEOUT_MS = 25_000;

async function fetchGeminiVision({ apiKey, model, mime, dataBase64, fetchImpl = fetch }) {
  const modelId = model || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const system = systemPrompt("photo-scan", { items: [], places: [], containers: [] });
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{
        role: "user",
        parts: [
          { text: system },
          { inlineData: { mimeType: mime, data: dataBase64 } },
        ],
      }],
      generationConfig: {
        temperature: 0.15,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
      },
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`gemini:${res.status}:${err.slice(0, 200)}`);
  }
  const json = await res.json();
  return json.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
}

async function fetchAnthropicVision({ apiKey, mime, dataBase64, fetchImpl = fetch }) {
  const system = systemPrompt("photo-scan", { items: [], places: [], containers: [] });
  const res = await fetchImpl("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: AI_MODEL_IDS.anthropic,
      max_tokens: 2048,
      system,
      messages: [{
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mime,
              data: dataBase64,
            },
          },
          { type: "text", text: "Identify and count inventory items in this photo." },
        ],
      }],
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`anthropic:${res.status}:${err.slice(0, 120)}`);
  }
  const data = await res.json();
  const block = data.content?.find((row) => row.type === "text");
  return block?.text || "";
}

export async function scanInventoryPhoto(image, { settings, fetchImpl = fetch } = {}) {
  if (!photoScanEnabled(settings ?? readAiSettings())) {
    return {
      ok: false,
      code: "no-key",
      message: "Add an API key under Smart understanding and turn on Photo scan.",
    };
  }
  if (!image?.data || !image?.mime) {
    return { ok: false, code: "bad-image", message: "Could not read that photo." };
  }
  const key = settings.apiKey.trim();
  const provider = settings.provider === "anthropic" ? "anthropic" : "gemini";
  try {
    const text = await withTimeout(
      provider === "anthropic"
        ? fetchAnthropicVision({ apiKey: key, mime: image.mime, dataBase64: image.data, fetchImpl })
        : fetchGeminiVision({
          apiKey: key,
          model: settings.geminiModel || DEFAULT_GEMINI_MODEL,
          mime: image.mime,
          dataBase64: image.data,
          fetchImpl,
        }),
      SCAN_TIMEOUT_MS,
    );
    const parsed = parseJsonLoose(text);
    const payload = validatePhotoScanPayload(parsed);
    if (!payload) {
      return { ok: false, code: "bad-response", message: "Could not read items from the model response." };
    }
    return { ok: true, payload };
  } catch (error) {
    const msg = String(error.message || error).replace(key, "•••");
    return { ok: false, code: "error", message: msg };
  }
}