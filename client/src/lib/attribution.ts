import { registerSuperProperties } from "./posthog";

/**
 * First-touch campaign parameters from the landing URL.
 *
 * Nothing else in the client read these. They are stored once per tab
 * session and reused for PostHog and for the lead and signup requests.
 * A later URL in the same session does not replace them, including when
 * the landing URL had none. `seedFirstTouchIfEmpty` is the one exception:
 * it fills that empty store and will not overwrite a campaign already kept.
 * This does not read or store an IP address.
 */

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "gclid",
] as const;

export type AttributionKey = (typeof ATTRIBUTION_KEYS)[number];
export type Attribution = Partial<Record<AttributionKey, string>>;

export const ATTRIBUTION_STORAGE_KEY = "fc_first_touch_attribution";

/** Matches leads.utm_* VARCHAR(200). Longer click ids are truncated to fit. */
export const ATTRIBUTION_MAX_LENGTH = 200;

/** An address must not be stored or registered, even inside a campaign value. */
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;

export type AttributionStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function cleanAttributionValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/[\u0000-\u001f\u007f]/g, "");
  if (!text) return null;
  // Drop the whole value. A campaign parameter is not a place to keep an address.
  if (text.includes("@") || EMAIL_RE.test(text)) return null;
  return text.slice(0, ATTRIBUTION_MAX_LENGTH);
}

export function attributionFromSearch(search: string): Attribution {
  const query = search.startsWith("?") ? search.slice(1) : search;
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(query);
  } catch {
    return {};
  }
  const out: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const cleaned = cleanAttributionValue(params.get(key));
    if (cleaned) out[key] = cleaned;
  }
  return out;
}

function parseStored(raw: string): Attribution {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const record = parsed as Record<string, unknown>;
    const out: Attribution = {};
    for (const key of ATTRIBUTION_KEYS) {
      const cleaned = cleanAttributionValue(record[key]);
      if (cleaned) out[key] = cleaned;
    }
    return out;
  } catch {
    return {};
  }
}

export function readStoredAttribution(
  storage: Pick<AttributionStorage, "getItem">,
): Attribution {
  try {
    const raw = storage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (raw === null) return {};
    return parseStored(raw);
  } catch {
    return {};
  }
}

/**
 * Write the landing URL once. If the key is already present, return that
 * value and leave storage alone.
 */
export function captureFirstTouch(
  storage: AttributionStorage,
  search: string,
): Attribution {
  try {
    const existing = storage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (existing !== null) return parseStored(existing);
  } catch {
    return {};
  }
  const captured = attributionFromSearch(search);
  try {
    storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(captured));
  } catch {
    // Private mode can throw. This page can still attach the values.
  }
  return captured;
}

export function attributionHasTags(value: Attribution): boolean {
  return ATTRIBUTION_KEYS.some((key) => Boolean(value[key]));
}

/**
 * Tags the survival simulator's sign-up buttons attach when the visitor
 * arrived with no campaign. A landing URL that already stored tags wins.
 */
export const SIMULATOR_SIGNUP_ATTRIBUTION: Attribution = {
  utm_source: "survival_simulator",
  utm_campaign: "sim_to_account",
};

/**
 * Write `tags` only when the store has no campaign values.
 *
 * `captureFirstTouch` records `{}` on a landing URL with no tags and then
 * refuses every later URL. That empty object is "nothing stored": this
 * fills it. A store that already has a tag is returned unchanged. Corrupt
 * JSON is left alone, the same rule as `captureFirstTouch`.
 */
export function seedFirstTouchIfEmpty(
  storage: AttributionStorage,
  tags: Attribution,
): Attribution {
  let raw: string | null;
  try {
    raw = storage.getItem(ATTRIBUTION_STORAGE_KEY);
  } catch {
    return {};
  }
  if (raw !== null) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {};
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const existing = parseStored(raw);
    if (attributionHasTags(existing)) return existing;
  }
  const cleaned: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = cleanAttributionValue(tags[key]);
    if (value) cleaned[key] = value;
  }
  if (!attributionHasTags(cleaned)) return raw === null ? {} : parseStored(raw ?? "");
  try {
    storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    return cleaned;
  }
  return cleaned;
}

/** Keep `search` on `path`. A path that already has a query is left as-is. */
export function withIncomingSearch(path: string, search: string): string {
  if (!search || search === "?") return path;
  if (path.includes("?")) return path;
  return `${path}${search.startsWith("?") ? search : `?${search}`}`;
}

/** Query string for GET /api/auth/google/start. Empty when there is nothing to send. */
export function googleOAuthStartQuery(
  attribution: Attribution,
  distinctId?: string | null,
): string {
  const params = new URLSearchParams();
  if (distinctId) params.set("distinct_id", distinctId);
  for (const key of ATTRIBUTION_KEYS) {
    const value = cleanAttributionValue(attribution[key]);
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function readFirstTouchAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  try {
    return readStoredAttribution(window.sessionStorage);
  } catch {
    return {};
  }
}

/**
 * Browser wrapper for `seedFirstTouchIfEmpty`. When this call is what fills
 * an empty store, the new tags become PostHog super properties too. An
 * existing campaign is not replaced and is not re-registered.
 */
export function rememberFirstTouchIfEmpty(tags: Attribution): Attribution {
  if (typeof window === "undefined") return {};
  let before: Attribution = {};
  try {
    before = readStoredAttribution(window.sessionStorage);
  } catch {
    before = {};
  }
  let stored: Attribution = {};
  try {
    stored = seedFirstTouchIfEmpty(window.sessionStorage, tags);
  } catch {
    return {};
  }
  if (!attributionHasTags(before) && attributionHasTags(stored)) {
    const unset = ATTRIBUTION_KEYS.filter((key) => !stored[key]);
    registerSuperProperties(stored, unset);
  }
  return stored;
}

/** Parse a URL search string and store it only when no campaign is stored yet. */
export function rememberFirstTouchFromSearch(search: string): Attribution {
  const incoming = attributionFromSearch(search);
  if (!attributionHasTags(incoming)) return readFirstTouchAttribution();
  return rememberFirstTouchIfEmpty(incoming);
}

/** Capture on first page load and register the values as PostHog super properties. */
export function captureFirstTouchAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  let captured: Attribution = {};
  try {
    captured = captureFirstTouch(window.sessionStorage, window.location.search);
  } catch {
    captured = {};
  }
  const unset = ATTRIBUTION_KEYS.filter((key) => !captured[key]);
  registerSuperProperties(captured, unset);
  return captured;
}
