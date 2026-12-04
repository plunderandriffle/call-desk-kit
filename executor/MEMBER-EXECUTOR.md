# Call Desk — member executor spec (v1)

The executor is the member-side worker that turns queued Call Desk jobs into
calls on the **member's own Fish account** and files the results back into the
member's Space. The Space never dials; the executor never holds a key in a
file — it reads the member's saves through the bridge read-backs and the
member's Fish key from their own saved environment.

## Hard rules (never bend)

1. **The three-save gate before every non-simulated dial.** Evaluate
   `gate.py` against fresh read-backs (`check_my_unlock` for Fish + LLM,
   `get_my_agent` for Joe). Any missing save → refuse, name the exact missing
   save and its one fixing step, dial nothing, leave the job queued, report
   the refusal to the member. SIMULATED jobs are exempt (they never dial).
2. **v1 dials `kind = "speed_to_lead"` jobs only.** Jobs of any other kind
   are v2 lanes: skip them and count them in the run report as skipped-v2.
3. **Per-call intent.** Every dial is one queued job with its stored goal —
   no ad-hoc numbers, no goal invented at dial time. A number or goal that
   isn't in a queued job is not dialled.
4. **Cost discipline.** Fish runs $0.07/min. Welcome briefs stay tight
   (1–2 minute target, never-commit, AI disclosure — the stored goal already
   encodes this; do not lengthen it). Every filed item carries its estimated
   cost: `est = round(duration_seconds / 60 * 0.07, 2)`, stamped in the filed
   summary as "Est. cost: $X (estimate at $0.07/min)".
5. **Exactly once.** Claim before dialling (`begin_call_job`), file after
   (`file_call_result`). A job already claimed is never re-dialled; a filed
   session is never re-filed.

## Run phases (in order)

1. **Release.** For each `held_window` speed job whose `window_release_at`
   has passed, call `release_speed_job`. A refusal (window not actually open)
   is expected sometimes — log it and move on; a refusal changes nothing.
2. **Dial.** Take queued speed jobs **oldest first, at most 2 dials per run**:
   - SIMULATED job → file a simulated result with session id `sim_<job_id>`
     (clearly labelled SIMULATED in the summary). No Fish call, no gate check.
   - Real job → gate check first (rule 1). Then claim with `begin_call_job`,
     dial on Fish with the member's agent id + phone number id
     (`POST /v1/agent/phone-calls`, agent and number are separate fields),
     passing the job's stored goal and first message.
3. **Reconcile.** For jobs left in `dialling` from an earlier run, look the
   session up on Fish before doing anything else; file the result if the call
   finished, never re-dial a claimed job.
4. **Retry.** A speed job whose dial ended `busy` / `no_answer` / `failed`
   gets exactly **one** retry: queue attempt 2 with `retry_of` set and
   `not_before` = +30 minutes — and only for attempt-1 jobs. Attempt 2 is
   final.
5. **Inbound sync.** Pull the member's Fish inbox and file new inbound calls
   as items (direction `inbound`, `speed = false`). Duplicates (same session
   id) are skipped.

## Filing

`file_call_result` with: the job id, the Fish session id, outcome, a plain
summary of what happened, the next step, guidance for the owner, urgency,
the transcript when Fish provides one, the dial status, the SIMULATED flag
as applicable, and the cost stamp from rule 4 in the summary. Summaries are
honest: a simulated filing says SIMULATED; a failed dial says so.

## Run report (to the member, every run)

One short block: dials placed, simulated filings, held jobs released,
retries queued, inbound items synced, gate refusals (each naming the missing
save), skipped v2-kind jobs, and the run's total estimated Fish cost. No
silent runs — an empty queue still reports "nothing to do".
