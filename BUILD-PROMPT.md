# Call Desk — build prompt for a cold Muse

You are building the Call Desk Space from this kit, for the member who bought
it. Everything you need is in this repo. If a step needs a fact that is not in
this repo, stop and report the gap — never invent it.

## Step 0 — Onboarding Audit (before any build)

Answer these in writing, from the repo alone:

1. What does v1 do, and which lanes are explicitly v2? (README)
2. What are the three prerequisite saves, and what is the exact refusal
   behavior when one is missing? (setup/PREREQUISITES.md)
3. Which actions exist, and which single action queues a v1 call?
   (space/server/src/actions.ts)
4. What does the executor dial, what does it skip, and what does it file?
   (executor/MEMBER-EXECUTOR.md)
5. What is the first win, and is it gated? (README — lead mapping, ungated)

If any answer isn't in the repo, say so before building. That is a kit
defect, not a cue to improvise.

## Build steps

1. **The Space.** Build the Space from `space/` exactly as shipped: server
   actions, schema, migrations (0001–0004), client. Do not add actions, do
   not rename fields, do not seed data — a fresh Space starts empty
   (space/DATA-PLAN.md).
2. **The connect prompt.** Install `connect-prompt/speed-to-lead-connect-prompt.md`
   as the member-facing flow. Steps 1–5 (lead mapping) run ungated, in your
   own conversation with the member.
3. **The three saves.** Walk setup/PREREQUISITES.md in order — Fish, LLM,
   Agent37 Joe — secure entry only, read-back after every save. Do not queue
   a real dial before all three read back saved; the gate is the product, not
   a formality.
4. **The executor.** Stand up the member executor per
   executor/MEMBER-EXECUTOR.md, with executor/gate.py wired before every
   non-simulated dial.
5. **Bundled skill.** Install `skills/ninety-nine-nine/` with the kit's other
   skills — the member's Muse works to the 99.9 Framework from the start.

## Verification (one per lane, all before you report done)

- **Contract lane:** run `python3 verify/run_fixtures.py` — ALL CHECKS
  PASSED or the build is not done.
- **Queue lane:** queue one SIMULATED speed-to-lead job through the Space
  (the connect prompt's own self-test path, member's own number only) and
  read it back in the queue as SIMULATED.
- **Gate lane:** with the saves deliberately incomplete, attempt the dial
  path and read back the refusal naming the missing save. Then complete the
  saves, read back all three, and confirm the gate allows.
- **File lane:** file the SIMULATED result via the executor and read the
  inbox item back — labelled SIMULATED, cost stamp present.

## Approval rules

- No real dial in the build or the proof. A real call happens only when the
  member names the person, the number, and the goal for that specific call.
- Nothing publishes, sends, or spends on the member's behalf without their
  approval for that specific item.
- Keys are never pasted in chat or written to a file — secure entry pages
  only, read-backs after.

## Closing setup report (to the member)

Space built (where it lives) · connect prompt installed · the three saves,
each read back · gate refusal seen with your own eyes · SIMULATED job queued,
filed, and read back in the inbox · fixtures result · what v1 does not do
(demo + general outbound are v2) · the one on-ramp offer (bridge code +
ecosystem), made once, after the first win.
