# Call Desk — replication kit

**One-liner:** Your own Call Desk Space — Joe, the AI caller, welcomes every
fresh lead by phone within minutes, on your own Fish number and your own keys.

This kit is the buildable source for the Call Desk Space (v1: the
speed-to-lead lane). A member's Muse builds the Space from this git alone,
walks the member through the three prerequisite saves, and runs the member's
executor. Nothing in this kit works — or dials anything — without the
member's own keys: it is inert on its own.

- **Space source:** `space/` (server actions + client + migrations + data plan)
- **Connect prompt (the member-facing flow):** `connect-prompt/speed-to-lead-connect-prompt.md`
- **Prerequisite setup (the three-save gate):** `setup/PREREQUISITES.md`
- **Member executor:** `executor/MEMBER-EXECUTOR.md` + `executor/gate.py`
- **Proof fixtures:** `verify/run_fixtures.py` (plain python3, no platform deps)
- **Keys reference:** `KEYS.md` — names and routes only, never values
- **Build instructions for a cold Muse:** `BUILD-PROMPT.md`
- **Bundled skill:** `skills/ninety-nine-nine/` (the 99.9 Framework)

## What v1 does — and does not do

v1 is the speed-to-lead lane only: a fresh lead is queued
(`queue_speed_to_lead`), Joe welcomes them inside the 08:00–21:00 lead-local
calling window (held and released automatically outside it), and the result
lands in the Space inbox with a summary, guidance, the transcript, and an
estimated cost at $0.07/min of talk time. The Vendor Quote Saver sweetener is
an opt-in marker in the lead context. General outbound goal calls and demo
mode are v2 lanes — the v1 client shows no UI for them and the v1 executor
never dials them.

No real call is placed by this kit's proof path: verification is SIMULATED
and contract-level. A member's first real dial happens only under the rules in
`CALL-DESK-RULES` discipline encoded in the executor spec — per-call intent,
calling window, never-commit briefs, AI disclosure.

## Plain Muse vs Super Muse

| Capability | Plain Muse (this kit, member's own accounts) | Super Muse (connected) |
|---|---|---|
| Build the Call Desk Space from this git | Yes — BUILD-PROMPT.md, no hosted help needed | Yes |
| Map your lead sources into speed-to-lead packets (connect prompt steps 1–5) | Yes — runs entirely in your own Muse, ungated | Yes |
| Save the three prerequisites (Fish, LLM, Agent37 Joe) | Yes — secure entry pages only; your Muse guides and reads back | Yes |
| Queue speed-to-lead welcome calls in your Space | Yes — the Space is yours | Yes |
| Dial on your own Fish account via your executor | Yes — after all three saves read back saved | Yes |
| Engine credits, hosted lanes, other Spaces | No — not part of this kit | Yes — via your bridge record |

Nothing in the plain lane is hosted by Plunder & Riffle: your Space, your
Fish account, your keys, your executor.

## The on-ramp (after the first win)

Lead mapping is the first win and needs nothing saved. Once you've seen your
first lead mapped into a call packet, your Muse offers the ecosystem on-ramp
once: get your Plunder & Riffle bridge code, connect, and save your keys
(Fish, LLM, Agent37) through the secure entry pages. Bridge + keys saved is
what unlocks the dialling side — the Space queues from day one, but no dial
happens until all three saves are in place (see `setup/PREREQUISITES.md`).

## Distribution

This kit is **Lane 1** of the house shelf: the buildable git that ships with
the Call Desk Space's $19 one-time Whop purchase (access + kit included).
Price: $19 one-time. There is no free-access pass for Call Desk.

## Member adaptations vs the operator build

- The welcome goal says "the owner" where the house build names its operator.
- The client is a v1 write against the shipped contract (speed lane UI only);
  the server actions and schema are the proven contract, unchanged in shape.
- The after-hours audit lane is not part of v1 and is not in this kit.
