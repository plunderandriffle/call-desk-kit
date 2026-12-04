import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

/*
 * Call Desk — member v1 client (speed-to-lead lane only).
 *
 * v1 exposes the speed-to-lead lane: queue a welcome call, watch the queue,
 * read filed results in the inbox. The server ships the proven action
 * contract as-is; the general outbound (queue_call) and demo
 * (queue_demo_call) lanes are v2 — this client gives them no UI and the
 * member executor dials speed-to-lead jobs only.
 */

const FIELDS = actionFields<typeof Actions>();

type ListData = ApiResponse<typeof api, "list_calls">;
type Job = ListData["jobs"][number];
type Item = ListData["items"][number];
type Detail = ApiResponse<typeof api, "get_call">;

const PHONE_RE = /^\+[1-9]\d{6,14}$/;

function fmtTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function fmtTimeInTz(iso: string, tz: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      timeZone: tz,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  } catch {
    return fmtTime(iso);
  }
}

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  );
}

const cardStyle: React.CSSProperties = {
  background: "var(--surface)",
  borderColor: "var(--border)",
};

/* -------------------------------- speed form ------------------------------- */

function SpeedForm() {
  const queryClient = useQueryClient();
  const [leadName, setLeadName] = useState("");
  const [phone, setPhone] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [context, setContext] = useState("");
  const [leadTz, setLeadTz] = useState("");
  const [simulated, setSimulated] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [queuedNote, setQueuedNote] = useState<string | null>(null);

  const queue = useMutation({
    mutationFn: async () =>
      await api.queue_speed_to_lead({
        lead_name: leadName.trim(),
        phone_e164: phone.trim(),
        source_label: sourceLabel.trim(),
        context: context.trim(),
        lead_tz: leadTz.trim() ? leadTz.trim() : undefined,
        simulated,
        source: "space",
      }),
    onSuccess: (res) => {
      setServerError(null);
      if (res.status === "held_window" && res.window_release_at) {
        setQueuedNote(
          `Held (job #${res.job_id}) — outside calling hours for the lead. Releases ${fmtTimeInTz(res.window_release_at, res.lead_tz)} (${fmtTimeInTz(res.window_release_at, "America/New_York")} in New York).`,
        );
      } else {
        setQueuedNote(
          simulated
            ? `Queued as a SIMULATED speed-to-lead call (job #${res.job_id}) — nobody will be dialled.`
            : `Queued (job #${res.job_id}) — Joe will welcome ${leadName.trim()} shortly.`,
        );
      }
      queryClient.invalidateQueries({ queryKey: ["calls"] });
    },
    onError: (err) => {
      setQueuedNote(null);
      setServerError(err instanceof Error ? err.message : "That lead couldn't be queued. Try again.");
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    setQueuedNote(null);
    if (!leadName.trim()) {
      setFieldError("Add the lead's name — Joe welcomes them by name.");
      return;
    }
    if (!PHONE_RE.test(phone.trim())) {
      setFieldError("That number doesn't look right — use international format, like +15551234567.");
      return;
    }
    if (!sourceLabel.trim()) {
      setFieldError("Add a source label — who is Joe welcoming them on behalf of?");
      return;
    }
    if (!context.trim()) {
      setFieldError("Add the context — what did the lead just do that Joe thanks them for?");
      return;
    }
    setFieldError(null);
    queue.mutate();
  }

  const inputCls =
    "w-full rounded-lg border px-3.5 py-3 text-base outline-none focus:ring-2";
  const inputStyle: React.CSSProperties = {
    background: "var(--surface)",
    borderColor: "var(--border)",
    color: "var(--text)",
  };

  return (
    <section
      aria-label="Speed to lead"
      className="rounded-[10px] border p-5 shadow-[0_1px_3px_rgba(16,20,24,.08),0_4px_14px_rgba(16,20,24,.06)]"
      style={cardStyle}
    >
      <h2 className="font-display text-2xl font-bold" style={{ color: "var(--text)" }}>
        Speed to lead
      </h2>
      <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
        Joe welcomes a fresh lead with a warm hello call — thanks them, confirms
        what they need, and asks what time suits them for a personal callback
        from you.
      </p>
      <p className="mt-2 text-sm font-medium" style={{ color: "var(--text)" }}>
        Calls go out only between 8am and 9pm in the lead&apos;s timezone — a
        lead who lands outside that window is held and released when it opens.
      </p>

      <form onSubmit={onSubmit} className="mt-5 grid gap-4" noValidate>
        <div className="grid gap-1.5">
          <label htmlFor="speed-lead-name" className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            Lead&apos;s name
          </label>
          <input
            id="speed-lead-name"
            {...FIELDS.queue_speed_to_lead.lead_name}
            className={inputCls}
            style={inputStyle}
            placeholder="Who just raised their hand?"
            autoComplete="name"
            value={leadName}
            onChange={(e) => setLeadName(e.target.value)}
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="speed-phone-number" className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            Phone number
          </label>
          <input
            id="speed-phone-number"
            {...FIELDS.queue_speed_to_lead.phone_e164}
            className={`${inputCls} font-data`}
            style={inputStyle}
            placeholder="+15551234567"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="speed-source-label" className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            On behalf of
          </label>
          <input
            id="speed-source-label"
            {...FIELDS.queue_speed_to_lead.source_label}
            className={inputCls}
            style={inputStyle}
            placeholder="The business or offer Joe names"
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="speed-context" className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            What they just did
          </label>
          <input
            id="speed-context"
            {...FIELDS.queue_speed_to_lead.context}
            className={inputCls}
            style={inputStyle}
            placeholder="e.g. requesting a quote on the website"
            value={context}
            onChange={(e) => setContext(e.target.value)}
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="speed-lead-tz" className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            Lead&apos;s timezone <span className="font-normal" style={{ color: "var(--dim)" }}>(optional)</span>
          </label>
          <input
            id="speed-lead-tz"
            {...FIELDS.queue_speed_to_lead.lead_tz}
            className={`${inputCls} font-data`}
            style={inputStyle}
            placeholder="America/Chicago — blank assumes America/New_York"
            value={leadTz}
            onChange={(e) => setLeadTz(e.target.value)}
          />
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={simulated}
          aria-label="SIMULATED test speed-to-lead call"
          onClick={() => setSimulated((v) => !v)}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left"
          style={{
            background: simulated ? "var(--bg)" : "var(--surface)",
            borderColor: simulated ? "var(--accent)" : "var(--border)",
          }}
        >
          <span>
            <span className="block text-sm font-semibold" style={{ color: "var(--text)" }}>
              SIMULATED test call
            </span>
            <span className="block text-xs" style={{ color: "var(--dim)" }}>
              Runs the full flow and files a test result — nobody is dialled.
            </span>
          </span>
          <span
            aria-hidden="true"
            className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
            style={{ background: simulated ? "var(--accent)" : "var(--border)" }}
          >
            <span
              className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all"
              style={{ left: simulated ? "22px" : "2px" }}
            />
          </span>
        </button>

        {fieldError && (
          <p role="alert" className="text-sm font-medium" style={{ color: "var(--danger)" }}>
            {fieldError}
          </p>
        )}
        {serverError && (
          <p role="alert" className="text-sm font-medium" style={{ color: "var(--danger)" }}>
            {serverError}
          </p>
        )}
        {queuedNote && (
          <p role="status" className="text-sm font-medium" style={{ color: "var(--success)" }}>
            {queuedNote}
          </p>
        )}

        <button
          type="submit"
          disabled={queue.isPending}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg text-base font-semibold transition-colors disabled:opacity-60"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
        >
          <PhoneIcon />
          {queue.isPending ? "Queueing…" : simulated ? "Queue simulated welcome" : "Welcome the lead"}
        </button>
      </form>
    </section>
  );
}

/* ------------------------------- queue list -------------------------------- */

function jobStatusLabel(job: Job): string {
  switch (job.status) {
    case "queued":
      return "Queued";
    case "held_window":
      return "Held — outside calling hours";
    case "dialling":
      return "Dialling";
    case "done":
      return "Done";
    case "failed":
      return "Failed";
    default:
      return job.status;
  }
}

function JobRow({ job }: { job: Job }) {
  return (
    <li className="rounded-[10px] border p-4" style={cardStyle}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-semibold" style={{ color: "var(--text)" }}>
            {job.person_name}
          </p>
          <p className="font-data text-sm" style={{ color: "var(--dim)" }}>
            {job.phone_e164}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-xs font-semibold"
          style={{
            background: job.status === "failed" ? "var(--danger)" : "var(--bg)",
            color: job.status === "failed" ? "#fff" : "var(--text)",
            border: "1px solid var(--border)",
          }}
        >
          {jobStatusLabel(job)}
        </span>
      </div>
      <p className="mt-2 text-sm" style={{ color: "var(--dim)" }}>
        {job.source_label} — {job.context}
      </p>
      {job.tz_assumption && (
        <p className="mt-1 text-xs" style={{ color: "var(--dim)" }}>
          Timezone assumed: America/New_York (no timezone supplied)
        </p>
      )}
      {job.status === "held_window" && job.window_release_at && (
        <p className="mt-1 text-sm" style={{ color: "var(--text)" }}>
          Releases {fmtTimeInTz(job.window_release_at, job.lead_tz ?? "America/New_York")}
          {job.lead_tz ? ` (${fmtTimeInTz(job.window_release_at, "America/New_York")} in New York)` : ""}
        </p>
      )}
      {job.simulated && (
        <p className="mt-1 text-xs font-semibold" style={{ color: "var(--accent)" }}>
          SIMULATED — nobody will be dialled
        </p>
      )}
      {job.status === "held_window" && (
        <p className="mt-1 text-xs" style={{ color: "var(--dim)" }}>
          Your executor releases held jobs automatically when the window opens.
        </p>
      )}
    </li>
  );
}

/* ------------------------------- inbox list -------------------------------- */

function ItemRow({ item, onOpen }: { item: Item; onOpen: (id: number) => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        className="w-full rounded-[10px] border p-4 text-left"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-base font-semibold" style={{ color: "var(--text)" }}>
            {item.counterparty}
          </p>
          {item.speed && (
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold"
              style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
            >
              SPEED
            </span>
          )}
        </div>
        {item.business_name && (
          <p className="text-sm" style={{ color: "var(--dim)" }}>
            {item.business_name}
          </p>
        )}
        {item.source_label && (
          <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
            {item.source_label}
          </p>
        )}
        <p className="mt-2 line-clamp-2 text-sm" style={{ color: "var(--text)" }}>
          {item.summary}
        </p>
        <p className="mt-2 text-xs" style={{ color: "var(--dim)" }}>
          {fmtTime(item.filed_at)} · {item.outcome}
          {item.simulated ? " · SIMULATED" : ""}
          {item.urgent ? " · URGENT" : ""}
        </p>
      </button>
    </li>
  );
}

/* --------------------------------- detail ---------------------------------- */

function CallDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const detail = useQuery({
    queryKey: ["call", id],
    queryFn: () => api.get_call({ id }),
  });

  return (
    <section aria-label="Call detail" className="grid gap-4">
      <button
        type="button"
        onClick={onBack}
        className="flex min-h-11 items-center gap-2 text-sm font-semibold"
        style={{ color: "var(--link)" }}
      >
        <ArrowLeftIcon /> Back to Call Desk
      </button>
      {detail.isPending && (
        <p className="text-sm" style={{ color: "var(--dim)" }}>Loading…</p>
      )}
      {detail.isError && (
        <p role="alert" className="text-sm font-medium" style={{ color: "var(--danger)" }}>
          That call couldn&apos;t be loaded.
        </p>
      )}
      {detail.data && <DetailBody data={detail.data} />}
    </section>
  );
}

function DetailBody({ data }: { data: Detail }) {
  const { item, job } = data;
  if (!item) {
    return (
      <div className="rounded-[10px] border p-5" style={cardStyle}>
        <h2 className="font-display text-2xl font-bold" style={{ color: "var(--text)" }}>
          {job ? job.person_name : "Call"}
        </h2>
        <p className="mt-2 text-sm" style={{ color: "var(--dim)" }}>
          This job has not filed a call result yet.
          {job ? ` Status: ${jobStatusLabel(job)}.` : ""}
        </p>
        {job && (
          <p className="mt-3 whitespace-pre-wrap text-sm" style={{ color: "var(--dim)" }}>
            {job.goal}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <div className="rounded-[10px] border p-5" style={cardStyle}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold" style={{ color: "var(--text)" }}>
              {item.counterparty}
            </h2>
            {item.business_name && (
              <p className="text-sm" style={{ color: "var(--dim)" }}>
                {item.business_name}
              </p>
            )}
          </div>
          {item.speed && (
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold"
              style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
            >
              SPEED
            </span>
          )}
        </div>
        <p className="mt-3 text-base" style={{ color: "var(--text)" }}>
          {item.summary}
        </p>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex gap-2">
            <dt className="font-semibold" style={{ color: "var(--text)" }}>Outcome</dt>
            <dd style={{ color: "var(--dim)" }}>{item.outcome}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold" style={{ color: "var(--text)" }}>Direction</dt>
            <dd style={{ color: "var(--dim)" }}>{item.direction}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold" style={{ color: "var(--text)" }}>They needed</dt>
            <dd style={{ color: "var(--dim)" }}>{item.goal_or_need}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-semibold" style={{ color: "var(--text)" }}>Next step</dt>
            <dd style={{ color: "var(--dim)" }}>{item.next_step}</dd>
          </div>
          {item.dial_status && (
            <div className="flex gap-2">
              <dt className="font-semibold" style={{ color: "var(--text)" }}>Dial status</dt>
              <dd className="font-data" style={{ color: "var(--dim)" }}>{item.dial_status}</dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="font-semibold" style={{ color: "var(--text)" }}>Filed</dt>
            <dd style={{ color: "var(--dim)" }}>{fmtTime(item.filed_at)}</dd>
          </div>
          {item.simulated && (
            <div className="flex gap-2">
              <dt className="font-semibold" style={{ color: "var(--text)" }}>Mode</dt>
              <dd style={{ color: "var(--accent)" }}>SIMULATED — no real call was placed</dd>
            </div>
          )}
        </dl>
      </div>

      {item.guidance_for_dave && (
        <div className="rounded-[10px] border p-5" style={cardStyle}>
          <h3 className="font-display text-lg font-bold" style={{ color: "var(--text)" }}>
            Guidance for you
          </h3>
          <p className="mt-2 whitespace-pre-wrap text-sm" style={{ color: "var(--text)" }}>
            {item.guidance_for_dave}
          </p>
        </div>
      )}

      {item.transcript && (
        <div className="rounded-[10px] border p-5" style={cardStyle}>
          <h3 className="font-display text-lg font-bold" style={{ color: "var(--text)" }}>
            Transcript
          </h3>
          <pre className="mt-2 whitespace-pre-wrap font-data text-sm" style={{ color: "var(--text)" }}>
            {item.transcript}
          </pre>
        </div>
      )}

      {job && (
        <div className="rounded-[10px] border p-5" style={cardStyle}>
          <h3 className="font-display text-lg font-bold" style={{ color: "var(--text)" }}>
            The job behind this call
          </h3>
          <dl className="mt-2 grid gap-2 text-sm">
            <div className="flex gap-2">
              <dt className="font-semibold" style={{ color: "var(--text)" }}>Status</dt>
              <dd style={{ color: "var(--dim)" }}>{jobStatusLabel(job)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-semibold" style={{ color: "var(--text)" }}>On behalf of</dt>
              <dd style={{ color: "var(--dim)" }}>{job.source_label}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-semibold" style={{ color: "var(--text)" }}>Context</dt>
              <dd style={{ color: "var(--dim)" }}>{job.context}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="font-semibold" style={{ color: "var(--text)" }}>Attempt</dt>
              <dd className="font-data" style={{ color: "var(--dim)" }}>{job.attempt}</dd>
            </div>
          </dl>
          <p className="mt-3 whitespace-pre-wrap text-sm" style={{ color: "var(--dim)" }}>
            {job.goal}
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------- home ----------------------------------- */

export function App() {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const calls = useQuery({
    queryKey: ["calls"],
    queryFn: () => api.list_calls({}),
  });

  const data = calls.data;
  const openJobs = (data?.jobs ?? []).filter(
    (j) => j.status === "queued" || j.status === "held_window" || j.status === "dialling",
  );
  const queuedCount = data?.counts.queued ?? 0;
  const inProgressCount = data?.counts.in_progress ?? 0;
  const filedCount = data?.counts.filed ?? 0;

  return (
    <main
      className="mx-auto grid w-full max-w-2xl gap-5 px-4 pb-16 pt-6"
      style={{ background: "var(--bg)", color: "var(--text)", minHeight: "100dvh" }}
    >
      <SafeAreaTopScrim />
      <header>
        <h1 className="font-display text-3xl font-bold" style={{ color: "var(--text)" }}>
          Call Desk
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
          Joe welcomes your fresh leads by phone — on your own Fish number, with
          your own keys. The Space queues and files; your executor dials.
        </p>
      </header>

      {selectedId != null ? (
        <CallDetail id={selectedId} onBack={() => setSelectedId(null)} />
      ) : (
        <>
          <section aria-label="Call Desk stats" className="grid grid-cols-3 gap-3">
            {[
              { label: "Queued", value: queuedCount },
              { label: "In progress", value: inProgressCount },
              { label: "Calls filed", value: filedCount },
            ].map((tile) => (
              <div
                key={tile.label}
                className="rounded-[10px] border p-4 text-center"
                style={cardStyle}
              >
                <p className="font-data text-3xl font-bold" style={{ color: "var(--text)" }}>
                  {tile.value}
                </p>
                <p className="mt-1 text-xs font-semibold" style={{ color: "var(--dim)" }}>
                  {tile.label}
                </p>
              </div>
            ))}
          </section>

          <SpeedForm />

          <section aria-label="Call queue" className="grid gap-3">
            <h2 className="font-display text-xl font-bold" style={{ color: "var(--text)" }}>
              Queue
            </h2>
            {calls.isPending && (
              <p className="text-sm" style={{ color: "var(--dim)" }}>Loading…</p>
            )}
            {calls.isError && (
              <p role="alert" className="text-sm font-medium" style={{ color: "var(--danger)" }}>
                The queue couldn&apos;t be loaded.
              </p>
            )}
            {data && openJobs.length === 0 && (
              <p className="text-sm" style={{ color: "var(--dim)" }}>
                Nothing waiting. Queue a lead above and Joe takes it from there.
              </p>
            )}
            <ul className="grid gap-3">
              {openJobs.map((job) => (
                <JobRow key={job.id} job={job} />
              ))}
            </ul>
          </section>

          <section aria-label="Call inbox" className="grid gap-3">
            <h2 className="font-display text-xl font-bold" style={{ color: "var(--text)" }}>
              Inbox
            </h2>
            {data && data.items.length === 0 && (
              <p className="text-sm" style={{ color: "var(--dim)" }}>
                No calls filed yet. Finished calls land here with a summary,
                guidance, and the transcript.
              </p>
            )}
            <ul className="grid gap-3">
              {(data?.items ?? []).map((item) => (
                <ItemRow key={item.id} item={item} onOpen={setSelectedId} />
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
