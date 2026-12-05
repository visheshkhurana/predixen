// First-touch campaign capture. The landing URL is read once per tab and
// reused for PostHog super properties, POST /api/leads, and signup.
//
// Run: npx tsx --test server/tests/attribution-first-touch.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import {
  ATTRIBUTION_KEYS,
  ATTRIBUTION_STORAGE_KEY,
  SIMULATOR_SIGNUP_ATTRIBUTION,
  attributionFromSearch,
  captureFirstTouch,
  googleOAuthStartQuery,
  readFirstTouchAttribution,
  readStoredAttribution,
  seedFirstTouchIfEmpty,
  withIncomingSearch,
  type AttributionStorage,
} from "../../client/src/lib/attribution";
import { registerSuperProperties, takeQueuedPostHogCalls } from "../../client/src/lib/posthog";
import { flushPostHogQueue, type QueuedPostHogCall } from "../../client/src/lib/posthog-queue";

const attributionSrc = readFileSync("client/src/lib/attribution.ts", "utf8");
const app = readFileSync("client/src/App.tsx", "utf8");
const optIn = readFileSync("client/src/components/marketing/CalculatorEmailOptIn.tsx", "utf8");
const api = readFileSync("client/src/api/client.ts", "utf8");
const posthogLib = readFileSync("client/src/lib/posthog.ts", "utf8");
const queueSrc = readFileSync("client/src/lib/posthog-queue.ts", "utf8");
const simulator = readFileSync("client/src/pages/survival-simulator.tsx", "utf8");
const authPage = readFileSync("client/src/pages/auth.tsx", "utf8");
const signupPage = readFileSync("client/src/pages/signup.tsx", "utf8");

function memoryStorage(): AttributionStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = value;
    },
  };
}

const LANDING =
  "?utm_source=google&utm_medium=cpc&utm_campaign=spring&utm_content=ad" +
  "&utm_term=runway%20calculator&fbclid=fb-1&gclid=gc-1&ip=203.0.113.9&email=a@b.c";

test("landing URL params are captured and unrelated params are ignored", () => {
  const found = attributionFromSearch(LANDING);
  assert.deepEqual(found, {
    utm_source: "google",
    utm_medium: "cpc",
    utm_campaign: "spring",
    utm_content: "ad",
    utm_term: "runway calculator",
    fbclid: "fb-1",
    gclid: "gc-1",
  });
  assert.equal("ip" in found, false);
  assert.equal("email" in found, false);
});

test("values are trimmed, control characters removed, and capped at 200", () => {
  const long = "x".repeat(240);
  const found = attributionFromSearch(
    `?utm_source=%20%20google%20&utm_medium=${long}&fbclid=%0Afb`,
  );
  assert.equal(found.utm_source, "google");
  assert.equal(found.utm_medium?.length, 200);
  assert.equal(found.fbclid, "fb");
});

test("first page load writes session storage once, including an empty landing URL", () => {
  const storage = memoryStorage();
  const first = captureFirstTouch(storage, LANDING);
  assert.equal(first.utm_source, "google");
  assert.equal(first.gclid, "gc-1");
  const raw = storage.data[ATTRIBUTION_STORAGE_KEY];
  assert.equal(raw, JSON.stringify(first));

  const later = captureFirstTouch(
    storage,
    "?utm_source=facebook&utm_medium=paid&fbclid=overwrite",
  );
  assert.equal(later.utm_source, "google");
  assert.equal(later.utm_medium, "cpc");
  assert.equal(storage.data[ATTRIBUTION_STORAGE_KEY], raw);
  assert.deepEqual(readStoredAttribution(storage), first);
});

test("an empty first touch blocks a later URL in the same session", () => {
  const storage = memoryStorage();
  assert.deepEqual(captureFirstTouch(storage, ""), {});
  assert.deepEqual(captureFirstTouch(storage, "?utm_source=later&gclid=abc"), {});
  assert.equal(storage.data[ATTRIBUTION_STORAGE_KEY], "{}");
});

test("corrupt stored JSON is kept and does not throw", () => {
  const storage = memoryStorage();
  storage.setItem(ATTRIBUTION_STORAGE_KEY, "{");
  assert.deepEqual(captureFirstTouch(storage, LANDING), {});
  assert.equal(storage.data[ATTRIBUTION_STORAGE_KEY], "{");
});

test("the capture module does not read an IP or the document referrer", () => {
  assert.deepEqual(ATTRIBUTION_KEYS, [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "fbclid",
    "gclid",
  ]);
  assert.doesNotMatch(attributionSrc, /ip_address|clientIp|remoteAddress|x-forwarded-for|document\.referrer/i);
  assert.match(attributionSrc, /registerSuperProperties\(captured, unset\)/);
});

test("first page load captures before React route effects", () => {
  assert.match(
    app,
    /if \(typeof window !== "undefined"\) \{\s*captureFirstTouchAttribution\(\);\s*\}/,
  );
  const captureAt = app.indexOf("captureFirstTouchAttribution()");
  const appFn = app.indexOf("function App()");
  assert.ok(captureAt !== -1 && captureAt < appFn, "capture runs when the module loads");
});

test("lead and signup payloads spread the stored touch", () => {
  assert.match(optIn, /fetch\("\/api\/leads"/);
  assert.match(optIn, /\.\.\.readFirstTouchAttribution\(\)/);
  assert.match(api, /\/auth\/register/);
  assert.match(api, /\.\.\.readFirstTouchAttribution\(\)/);
  assert.match(posthogLib, /kind:\s*"register"/);
  assert.match(queueSrc, /client\.register\?\.\(call\.properties\)/);
  assert.match(queueSrc, /client\.unregister\?\.\(key\)/);
});

test("register flushes after unsetting keys this session does not have", () => {
  const seen: string[] = [];
  const fake = {
    identify() {},
    reset() {},
    capture() {},
    register(properties: Record<string, unknown>) {
      seen.push(`register:${JSON.stringify(properties)}`);
    },
    unregister(property: string) {
      seen.push(`unregister:${property}`);
    },
  };
  const queue: QueuedPostHogCall[] = [
    {
      kind: "register",
      properties: { utm_source: "google" },
      unset: ["utm_medium", "gclid"],
    },
  ];
  flushPostHogQueue(fake, queue);
  assert.deepEqual(seen, [
    "unregister:utm_medium",
    "unregister:gclid",
    'register:{"utm_source":"google"}',
  ]);
  assert.equal(queue.length, 0);
});

test("readFirstTouchAttribution is a no-op without a browser window", () => {
  assert.deepEqual(readFirstTouchAttribution(), {});
});

test("an empty first touch can be filled once, and an existing campaign is kept", () => {
  const storage = memoryStorage();
  captureFirstTouch(storage, "");
  assert.equal(storage.data[ATTRIBUTION_STORAGE_KEY], "{}");

  const filled = seedFirstTouchIfEmpty(storage, SIMULATOR_SIGNUP_ATTRIBUTION);
  assert.deepEqual(filled, {
    utm_source: "survival_simulator",
    utm_campaign: "sim_to_account",
  });
  assert.equal(
    storage.data[ATTRIBUTION_STORAGE_KEY],
    JSON.stringify(SIMULATOR_SIGNUP_ATTRIBUTION),
  );

  const again = seedFirstTouchIfEmpty(storage, {
    utm_source: "later",
    utm_campaign: "overwrite",
  });
  assert.equal(again.utm_source, "survival_simulator");
  assert.equal(again.utm_campaign, "sim_to_account");
});

test("a landing campaign is not replaced by the simulator tags", () => {
  const storage = memoryStorage();
  captureFirstTouch(storage, "?utm_source=google&utm_campaign=spring&gclid=gc-1");
  const kept = seedFirstTouchIfEmpty(storage, SIMULATOR_SIGNUP_ATTRIBUTION);
  assert.equal(kept.utm_source, "google");
  assert.equal(kept.utm_campaign, "spring");
  assert.equal(kept.gclid, "gc-1");
  assert.equal(storage.data[ATTRIBUTION_STORAGE_KEY].includes("survival_simulator"), false);
});

test("corrupt stored JSON is not overwritten by a seed", () => {
  const storage = memoryStorage();
  storage.setItem(ATTRIBUTION_STORAGE_KEY, "{");
  assert.deepEqual(seedFirstTouchIfEmpty(storage, SIMULATOR_SIGNUP_ATTRIBUTION), {});
  assert.equal(storage.data[ATTRIBUTION_STORAGE_KEY], "{");
});

test("signup redirects keep the incoming query, and Google start carries the stored tags", () => {
  assert.equal(
    withIncomingSearch("/signup", "?utm_source=survival_simulator&utm_campaign=sim_to_account&industry=d2c"),
    "/signup?utm_source=survival_simulator&utm_campaign=sim_to_account&industry=d2c",
  );
  assert.equal(withIncomingSearch("/signup", ""), "/signup");
  assert.equal(withIncomingSearch("/signup?tab=register", "?utm_source=x"), "/signup?tab=register");

  const qs = googleOAuthStartQuery(
    { utm_source: "survival_simulator", utm_campaign: "sim_to_account" },
    "anon-1",
  );
  const params = new URLSearchParams(qs.slice(1));
  assert.equal(params.get("distinct_id"), "anon-1");
  assert.equal(params.get("utm_source"), "survival_simulator");
  assert.equal(params.get("utm_campaign"), "sim_to_account");
  assert.equal(googleOAuthStartQuery({}, null), "");
});

test("simulator sign-up buttons fill an empty store before navigating, and the gate is untouched", () => {
  const helper = simulator.slice(
    simulator.indexOf("function openSimulatorSignup"),
    simulator.indexOf("function GrowthGate"),
  );
  assert.match(helper, /rememberFirstTouchIfEmpty\(SIMULATOR_SIGNUP_ATTRIBUTION\)/);
  assert.match(helper, /utm_source=survival_simulator&utm_campaign=sim_to_account/);
  assert.match(helper, /trackFunnel\("sim_signup_cta_click"/);
  assert.ok(
    helper.indexOf("rememberFirstTouchIfEmpty") < helper.indexOf("trackFunnel"),
  );
  assert.ok(helper.indexOf("trackFunnel") < helper.indexOf("navigate("));
  assert.match(helper, /cta, sim_run_count: getSimCount\(\)/);
  assert.match(simulator, /openSimulatorSignup\("header"/);
  assert.match(simulator, /openSimulatorSignup\("growth_gate"/);
  assert.match(simulator, /if \(count >= 2\) setGated\(true\)/);
  assert.match(simulator, /if \(getSimCount\(\) >= 2\) setGated\(true\)/);
  assert.doesNotMatch(simulator, /path="\/demo"/);
});

test("register and join keep the query, and Google reads the same first-touch store as email", () => {
  assert.match(app, /function RedirectToSignupKeepingSearch\(\)/);
  assert.match(app, /rememberFirstTouchFromSearch\(search\)/);
  assert.match(app, /withIncomingSearch\("\/signup", search\)/);
  assert.match(app, /path="\/register"[\s\S]{0,120}RedirectToSignupKeepingSearch/);
  assert.match(app, /path="\/join"[\s\S]{0,120}RedirectToSignupKeepingSearch/);
  assert.match(app, /path="\/apply"[\s\S]{0,220}Redirect to="\/signup"/);
  assert.match(signupPage, /rememberFirstTouchFromSearch\(window\.location\.search\)/);
  assert.match(authPage, /googleOAuthStartQuery\(readFirstTouchAttribution\(\), distinctId\)/);
  const xads = readFileSync("client/src/lib/xads.ts", "utf8");
  const eventIds = xads.slice(xads.indexOf("const EVENT_IDS"), xads.indexOf("let loaded"));
  assert.match(eventIds, /sim_signup_cta_click:/);
  assert.match(eventIds, /VITE_X_EVENT_SIM_SIGNUP_CTA_CLICK/);
  assert.match(eventIds, /VITE_X_EVENT_CTA_CLICK/);
  assert.match(api, /\.\.\.readFirstTouchAttribution\(\)/);
});

test("utm_term=jane@x.com never reaches super properties or storage", () => {
  takeQueuedPostHogCalls();
  const storage = memoryStorage();
  const captured = captureFirstTouch(storage, "?utm_term=jane@x.com&utm_source=google");
  assert.equal(captured.utm_source, "google");
  assert.equal(captured.utm_term, undefined);
  const stored = storage.data[ATTRIBUTION_STORAGE_KEY];
  assert.equal(stored.includes("jane@x.com"), false);
  assert.equal(stored.includes("@"), false);

  const unset = ATTRIBUTION_KEYS.filter((key) => !captured[key]);
  registerSuperProperties(captured, unset);
  const queued = takeQueuedPostHogCalls();
  assert.equal(queued.length, 1);
  assert.equal(queued[0].kind, "register");
  const blob = JSON.stringify(queued[0]);
  assert.equal(blob.includes("jane@x.com"), false);
  assert.equal(blob.includes("@"), false);
  if (queued[0].kind === "register") {
    assert.equal(queued[0].properties.utm_term, undefined);
    assert.equal(queued[0].properties.utm_source, "google");
    assert.ok(queued[0].unset?.includes("utm_term"));
  }
});
