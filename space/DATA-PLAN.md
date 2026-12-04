# Call Desk — data plan (member v1)

Call Desk is the member's own phone desk for Joe, the AI caller. The member's
Muse (or the member, in the Space UI) queues a speed-to-lead welcome call;
an outside executor — running on the member's own Fish Audio account, their
own LLM key, and their own Agent37 Joe — does the dialling and files the
result back. **The Space itself never dials and holds no credentials.**

## Collections

Two collections, nothing else:

- **`call_jobs`** — queued call work. v1 uses `kind = "speed_to_lead"` jobs:
  lead name, E.164 phone, the built welcome goal, source label, the thanked-for
  context, the lead's timezone (with an assumption flag when none was
  supplied), the calling-window hold (`held_window` + `window_release_at`),
  attempt/retry lineage, the SIMULATED flag, and lifecycle status
  (`queued` / `held_window` / `dialling` / `done` / `failed`). The `call` and
  `demo` kinds exist in the proven contract but are v2 lanes — the v1 client
  exposes no UI for them and the v1 member executor never dials them.
- **`call_items`** — the call inbox: every filed call result (direction,
  counterparty, what they needed, outcome, summary, next step, guidance for
  the owner, urgency, transcript, dial status) plus inbound calls synced from
  the member's own Fish line. Speed-to-lead results carry `speed = true` and
  the job's source label. SIMULATED filings are flagged `simulated = true` and
  are never presented as real calls.

## The v1 lane — speed to lead

`queue_speed_to_lead` validates before it writes: E.164 phone, non-empty lead
name / source label / context, and a real IANA timezone when one is supplied —
invalid input queues nothing. The welcome goal is built from the fixed
template (warm thank-you, confirm the need, ask what time suits for a personal
callback from the owner; never commit to prices, timelines, or work). The
optional Vendor Quote Saver sweetener is opt-in via a marker in the context:
the marker is stripped from the thanked-for context, the sweetener block
closes the goal, and the stored context keeps the marker.

Calling hours are 08:00–21:00 in the lead's own timezone. A job queued outside
the window is `held_window` with `window_release_at` set to the next 08:00
lead-local (or a later `not_before`). `release_speed_job` moves a held job to
`queued` only when the window has actually opened — every other release
attempt refuses and changes nothing.

## Write-back contract (executor)

- `begin_call_job` — claim a queued job (moves it to `dialling`, records the
  Fish session id). Exactly-once: a job already claimed is never re-dialled.
- `file_call_result` — file the outcome against the job; SIMULATED filings use
  the `sim_<job_id>` session id so a test can never be mistaken for a real
  call. Every filed item carries its estimated cost at $0.07/min of talk time.

## Seeding

None. A fresh member Space starts empty: no jobs, no items, no demo data.
