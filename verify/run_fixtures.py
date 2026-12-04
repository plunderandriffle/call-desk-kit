#!/usr/bin/env python3
"""Call Desk kit — verification fixtures. Plain python3, no platform deps.

Run from anywhere:  python3 verify/run_fixtures.py
Exit 0 = ALL CHECKS PASSED. Any failure prints FAIL lines and exits 1.

Covers:
  A. The three-save gate matrix (all 8 save combinations through
     executor/gate.py): dial allowed only when all three saves are in
     place; every refusal names exactly the missing saves.
  B. The connect-prompt packet contract: the Step 5 packet fields match the
     queue_speed_to_lead request contract in the shipped actions.ts, and
     sample packets validate against the shipped E.164 rule.
  C. The filed-cost math: est = round(duration_seconds / 60 * 0.07, 2).
  D. Static contract checks on the shipped actions.ts: sweetener block and
     marker, calling-window constants, the owner-adapted welcome goal.
"""

import importlib.util
import itertools
import re
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
FAILURES = []


def check(label, ok, detail=""):
    print(f"{'PASS' if ok else 'FAIL'}  {label}" + (f" — {detail}" if detail and not ok else ""))
    if not ok:
        FAILURES.append(label)


# ---------------------------------------------------------------- gate (A)
spec = importlib.util.spec_from_file_location("gate", KIT / "executor" / "gate.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

NAMES = {
    "fish_saved": "Fish Audio isn't saved yet",
    "llm_saved": "Your thinking key (LLM) isn't saved yet",
    "agent37_ready": "Your agent (Joe) isn't set up on Agent37 yet",
}
for combo in itertools.product([False, True], repeat=3):
    state = dict(zip(NAMES.keys(), combo))
    allowed, refusals = gate.evaluate(state)
    missing = [k for k, v in state.items() if not v]
    label = f"gate {state}"
    if not missing:
        check(label, allowed and refusals == [], f"expected ALLOW, got {refusals}")
    else:
        ok = not allowed and len(refusals) == len(missing)
        for k in missing:
            ok = ok and any(NAMES[k] in r for r in refusals)
        for k, v in state.items():
            if v:
                ok = ok and all(NAMES[k] not in r for r in refusals)
        check(label, ok, f"refusals={refusals}")

# ------------------------------------------------------- packet contract (B)
prompt = (KIT / "connect-prompt" / "speed-to-lead-connect-prompt.md").read_text()
actions = (KIT / "space" / "server" / "src" / "actions.ts").read_text()

for field in ["lead_name", "phone_e164", "source_label", "context", "lead_tz"]:
    check(f"connect prompt Step 5 names {field}", f"- {field} " in prompt or f"- {field} —" in prompt)
check(
    "connect prompt Step 6 hands off to queue_speed_to_lead",
    "queue_speed_to_lead" in prompt and "lead_name, phone_e164, source_label, context" in prompt,
)

speed_section = actions.split("queue_speed_to_lead: defineAction({", 1)[1].split("release_speed_job", 1)[0]
for field in ["lead_name", "phone_e164", "source_label", "context"]:
    check(
        f"actions.ts requires {field}",
        re.search(rf"{field}:\s*z\s*\.\s*string\(\)", speed_section, re.DOTALL) is not None,
    )
check(
    "actions.ts lead_tz optional",
    re.search(r"lead_tz: z\.string\(\)\.trim\(\)\.min\(1\)\.optional\(\)", speed_section) is not None,
)

PHONE_RE = re.compile(r"^\+[1-9]\d{6,14}$")
samples = [
    ("+15551234567", True),
    ("+15135550199", True),   # the connect prompt's own example (555-01xx: fictional range)
    ("5551234567", False),    # no leading +
    ("+0123456789", False),   # country code may not start with 0
    ("+1555", False),         # too short
    ("", False),
]
for number, valid in samples:
    check(f"E.164 sample {number!r} -> {valid}", bool(PHONE_RE.match(number)) == valid)
check("actions.ts carries the same E.164 regex", r"const PHONE_RE = /^\+[1-9]\d{6,14}$/;" in actions)

# ------------------------------------------------------------ cost math (C)
def est_cost(duration_seconds):
    return round(duration_seconds / 60 * 0.07, 2)


for seconds, expected in [(0, 0.0), (45, 0.05), (60, 0.07), (120, 0.14), (600, 0.7)]:
    check(f"est cost {seconds}s = ${expected}", est_cost(seconds) == expected,
          f"got {est_cost(seconds)}")
executor_spec = (KIT / "executor" / "MEMBER-EXECUTOR.md").read_text()
check("executor spec carries the $0.07/min stamp", "0.07" in executor_spec and "Est. cost" in executor_spec)

# ------------------------------------------------- static contract checks (D)
check("window start 08:00", "const WINDOW_START_HOUR = 8;" in actions)
check("window end 21:00", "const WINDOW_END_HOUR = 21;" in actions)
check(
    "sweetener marker regex shipped",
    r"/sweetener:\s*vendor-quote-saver\s*\(offer free Vendor Quote Saver from\s+(.+?)\)/" in actions,
)
check(
    "sweetener block shipped",
    "Before you close, offer the caller a free extra from" in actions
    and "Offer it once, warmly, as a gift" in actions,
)
check(
    "welcome goal is owner-adapted",
    "a personal callback from the owner" in actions and "say the owner will confirm" in actions,
)
goal_section = actions.split("function buildSpeedGoal", 1)[1].split("/* ---", 1)[0]
check("welcome goal names no house operator", "Dave" not in goal_section)
check(
    "welcome goal never-commits",
    "Never commit money, dates, or agreements." in goal_section,
)
check("default lead tz is America/New_York", 'const DEFAULT_LEAD_TZ = "America/New_York";' in actions)
prereqs = (KIT / "setup" / "PREREQUISITES.md").read_text()
for phrase in ["Fish Audio isn't saved yet", "thinking key (LLM) isn't saved yet", "isn't set up on Agent37 yet"]:
    check(f"prerequisite refusal copy: {phrase[:28]}…", phrase in prereqs)

print()
if FAILURES:
    print(f"{len(FAILURES)} CHECK(S) FAILED")
    sys.exit(1)
print("ALL CHECKS PASSED")
