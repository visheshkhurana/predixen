"""Sim-to-signup attribution.

PR #186 stores the first URL's campaign once per tab, including an empty
object when that URL has no tags. A later /signup?utm_* is then ignored, so
the survival simulator's sign-up buttons never reached POST /api/auth/register
or the Google OAuth start query.

These checks pin the client wiring. The store itself is exercised in
server/tests/attribution-first-touch.test.ts, and the Google round trip in
server/tests/test_google_signup_tracking.py.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def test_simulator_ctas_fill_an_empty_first_touch_then_record_the_click():
    src = read("client/src/pages/survival-simulator.tsx")
    helper = src[src.index("function openSimulatorSignup") : src.index("function GrowthGate")]
    assert "rememberFirstTouchIfEmpty(SIMULATOR_SIGNUP_ATTRIBUTION)" in helper
    assert 'trackFunnel("sim_signup_cta_click"' in helper
    assert helper.index("rememberFirstTouchIfEmpty") < helper.index("trackFunnel")
    assert helper.index("trackFunnel") < helper.index("navigate(")
    assert "sim_run_count: getSimCount()" in helper
    assert 'utm_source=survival_simulator&utm_campaign=sim_to_account' in helper
    assert 'openSimulatorSignup("header"' in src
    assert 'openSimulatorSignup("growth_gate"' in src
    assert 'data-testid="button-header-signup"' in src
    assert 'data-testid="button-create-account"' in src
    # The two-run gate is unchanged.
    assert "if (count >= 2) setGated(true)" in src
    assert "if (getSimCount() >= 2) setGated(true)" in src


def test_signup_aliases_keep_the_query_and_capture_it_when_the_store_is_empty():
    app = read("client/src/App.tsx")
    assert "function RedirectToSignupKeepingSearch()" in app
    assert 'withIncomingSearch("/signup", search)' in app
    assert 'path="/register"' in app and "RedirectToSignupKeepingSearch" in app
    assert 'path="/join"' in app
    # /apply and /referral stay literal redirects; this change does not retarget them.
    assert 'Redirect to="/signup"' in app
    signup = read("client/src/pages/signup.tsx")
    assert "rememberFirstTouchFromSearch(window.location.search)" in signup
    # /signup still renders the register form. It is not sent to /auth.
    assert '<AuthPage initialTab="register" />' in signup


def test_simulator_click_is_an_x_conversion():
    src = read("client/src/lib/xads.ts")
    assert "sim_signup_cta_click:" in src
    assert "VITE_X_EVENT_SIM_SIGNUP_CTA_CLICK" in src
    assert "VITE_X_EVENT_CTA_CLICK" in src
    # Unmapped steps return before twq. This step must be in EVENT_IDS.
    block = src[src.index("const EVENT_IDS") : src.index("let loaded")]
    assert "sim_signup_cta_click" in block


def test_email_and_google_signup_read_the_same_first_touch_store():
    api = read("client/src/api/client.ts")
    register = api[api.index("register:") : api.index("login:")]
    assert "...readFirstTouchAttribution()" in register
    auth = read("client/src/pages/auth.tsx")
    assert "googleOAuthStartQuery(readFirstTouchAttribution(), distinctId)" in auth
    assert "/api/auth/${provider}/start${qs}" in auth


def test_demo_routes_are_unchanged():
    app = read("client/src/App.tsx")
    assert 'path="/demo/enter"' in app
    assert "<DemoRedirectPage />" in app
    assert 'path="/demo"' in app
    assert "<DemoPage />" in app
