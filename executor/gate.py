#!/usr/bin/env python3
"""Call Desk three-save gate — reference implementation.

Reads a state JSON of the member's prerequisite saves and decides whether a
non-simulated dial may proceed. The state comes from live read-backs
(check_my_unlock for Fish + LLM, get_my_agent for Joe) — never from a guess.

Usage:
    python3 gate.py state.json
    python3 gate.py --fish --llm            # flags form

State JSON shape: {"fish_saved": bool, "llm_saved": bool, "agent37_ready": bool}

Exit 0 = ALLOW (prints ALLOW). Exit 3 = REFUSE, printing one line per missing
save, each naming the save and the one step that fixes it.
"""

import json
import sys

MISSING = [
    (
        "fish_saved",
        "Fish Audio isn't saved yet",
        "save your Fish Audio key on the /keys page, then I'll read it back",
    ),
    (
        "llm_saved",
        "Your thinking key (LLM) isn't saved yet",
        "save it on the /keys page — Joe and your Fish agent both think with it",
    ),
    (
        "agent37_ready",
        "Your agent (Joe) isn't set up on Agent37 yet",
        "provisioning takes a minute and runs on your own key",
    ),
]


def evaluate(state):
    """Return (allowed: bool, refusals: list[str])."""
    refusals = []
    for key, name, fix in MISSING:
        if not state.get(key):
            refusals.append(f"{name} — {fix}.")
    return (len(refusals) == 0, refusals)


def main(argv):
    state = {"fish_saved": False, "llm_saved": False, "agent37_ready": False}
    args = argv[1:]
    if args and args[0].endswith(".json"):
        with open(args[0]) as f:
            state.update(json.load(f))
    else:
        state["fish_saved"] = "--fish" in args
        state["llm_saved"] = "--llm" in args
        state["agent37_ready"] = "--agent37" in args
    allowed, refusals = evaluate(state)
    if allowed:
        print("ALLOW: all three saves in place (Fish, LLM, Agent37 Joe).")
        return 0
    for line in refusals:
        print(f"REFUSE: {line}")
    return 3


if __name__ == "__main__":
    sys.exit(main(sys.argv))
