/**
 * Allow-list for every trackFunnel payload (PostHog, gtag, and X).
 *
 * Open strings: calculator, location, host. Known enums: method, source, cta.
 * is_sample is the only boolean. sim_run_count is the only number, and only
 * a non-negative integer up to 10000. Calculator results (runway_months,
 * grade, survival_12m) and every other key are dropped, including numbers.
 * A string that contains @ is dropped even on an allowed key.
 */
const OPEN_STRING_KEYS = new Set(["calculator", "location", "host"]);

const ENUM_VALUES: Record<string, ReadonlySet<string>> = {
  method: new Set(["email", "google"]),
  source: new Set(["truth_scan", "simulation"]),
  cta: new Set(["header", "growth_gate"]),
};

const BOOLEAN_KEYS = new Set(["is_sample"]);

/** The survival-simulator sign-up click reports how many runs this browser has done. */
const COUNT_KEYS = new Set(["sim_run_count"]);
const MAX_SIM_RUN_COUNT = 10000;

export function publicEventProperties(
  input: Record<string, unknown> | null | undefined,
): Record<string, string | boolean | number> {
  const out: Record<string, string | boolean | number> = {};
  if (!input) return out;
  for (const [key, value] of Object.entries(input)) {
    if (COUNT_KEYS.has(key)) {
      if (typeof value !== "number" || !Number.isInteger(value)) continue;
      if (value < 0 || value > MAX_SIM_RUN_COUNT) continue;
      out[key] = value;
      continue;
    }
    if (OPEN_STRING_KEYS.has(key)) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (!trimmed || trimmed.includes("@")) continue;
      out[key] = trimmed;
      continue;
    }
    const allowed = ENUM_VALUES[key];
    if (allowed) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (!allowed.has(trimmed)) continue;
      out[key] = trimmed;
      continue;
    }
    if (BOOLEAN_KEYS.has(key) && typeof value === "boolean") {
      out[key] = value;
    }
  }
  return out;
}
