// Call Desk actions — the single action registry for the Joe phone lane.
//
// The Space itself never dials and holds no credentials. The UI and the Joe
// bot queue work through `queue_call`; an outside executor cron does the
// privileged work (dialling, inbox sync) through `begin_call_job` and
// `file_call_result`.

import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const jobShape = z.object({
  id: z.number(),
  person_name: z.string(),
  phone_e164: z.string(),
  goal: z.string(),
  kind: z.string(),
  business_name: z.string().nullable(),
  scenario: z.string().nullable(),
  first_message: z.string().nullable(),
  source_label: z.string().nullable(),
  context: z.string().nullable(),
  lead_tz: z.string().nullable(),
  tz_assumption: z.boolean(),
  window_release_at: z.string().nullable(),
  attempt: z.number(),
  retry_of: z.number().nullable(),
  simulated: z.boolean(),
  source: z.string(),
  status: z.string(),
  session_id: z.string().nullable(),
  dial_status: z.string().nullable(),
  failure_reason: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

const itemShape = z.object({
  id: z.number(),
  session_id: z.string(),
  job_id: z.number().nullable(),
  direction: z.string(),
  counterparty: z.string(),
  goal_or_need: z.string(),
  outcome: z.string(),
  summary: z.string(),
  next_step: z.string(),
  guidance_for_dave: z.string(),
  urgent: z.boolean(),
  transcript: z.string(),
  dial_status: z.string().nullable(),
  simulated: z.boolean(),
  demo: z.boolean(),
  business_name: z.string().nullable(),
  speed: z.boolean(),
  source_label: z.string().nullable(),
  status: z.string(),
  filed_at: z.string(),
});

type JobRow = typeof schema.callJobs.$inferSelect;
type ItemRow = typeof schema.callItems.$inferSelect;

function jobOut(row: JobRow): z.infer<typeof jobShape> {
  return {
    id: row.id,
    person_name: row.personName,
    phone_e164: row.phoneE164,
    goal: row.goal,
    kind: row.kind,
    business_name: row.businessName,
    scenario: row.scenario,
    first_message: row.firstMessage,
    source_label: row.sourceLabel,
    context: row.context,
    lead_tz: row.leadTz,
    tz_assumption: row.tzAssumption,
    window_release_at: row.windowReleaseAt
      ? row.windowReleaseAt.toISOString()
      : null,
    attempt: row.attempt,
    retry_of: row.retryOf,
    simulated: row.simulated,
    source: row.source,
    status: row.status,
    session_id: row.sessionId,
    dial_status: row.dialStatus,
    failure_reason: row.failureReason,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function itemOut(row: ItemRow): z.infer<typeof itemShape> {
  return {
    id: row.id,
    session_id: row.sessionId,
    job_id: row.jobId,
    direction: row.direction,
    counterparty: row.counterparty,
    goal_or_need: row.goalOrNeed,
    outcome: row.outcome,
    summary: row.summary,
    next_step: row.nextStep,
    guidance_for_dave: row.guidanceForDave,
    urgent: row.urgent,
    transcript: row.transcript,
    dial_status: row.dialStatus,
    simulated: row.simulated,
    demo: row.demo,
    business_name: row.businessName,
    speed: row.speed,
    source_label: row.sourceLabel,
    status: row.status,
    filed_at: row.filedAt.toISOString(),
  };
}

const PHONE_RE = /^\+[1-9]\d{6,14}$/;
const FAILED_DIAL_STATUSES = ["busy", "no_answer", "failed"];

const DEMO_SCENARIOS = [
  "after_hours_message",
  "quote_request",
  "appointment_ask",
] as const;
type DemoScenario = (typeof DEMO_SCENARIOS)[number];

function buildDemoGoal(businessName: string, scenario: DemoScenario): string {
  const opening = `Demonstration call: you are playing the front desk of ${businessName} for a live demonstration of an AI front desk run by Plunder & Riffle. The person who answers is the owner of ${businessName}; they know this is a demonstration and will role-play a customer.`;
  switch (scenario) {
    case "after_hours_message":
      return `${opening} Scenario: the owner will call in as a customer after hours and leave a message. Take the message like a good front desk: their name, what they need, how urgent it is, and the best callback number, confirmed digit by digit. Never commit ${businessName} to anything — the message is passed to the owner.`;
    case "quote_request":
      return `${opening} Scenario: the owner will ask for a quote on a job, as if they were a customer. Gather the job details, the area the job is in, the timeline, and confirm the callback number digit by digit. Never quote a price and never commit ${businessName} to anything — take the details so the business can call back with the quote.`;
    case "appointment_ask":
      return `${opening} Scenario: the owner will try to book a visit or appointment, as if they were a customer. Gather what the visit is for, the area it is in, their preferred days and times, and confirm the callback number digit by digit. Never confirm a booking and never commit ${businessName} to a date or time — take the details so the business can call back to confirm.`;
  }
}

function buildDemoFirstMessage(
  businessName: string,
  scenario: DemoScenario,
): string {
  const opening = `Hi, this is Joe, an AI assistant. This is a demonstration of an AI front desk for ${businessName}, run by Plunder & Riffle.`;
  switch (scenario) {
    case "after_hours_message":
      return `${opening} Go ahead and leave a message, like a customer calling after hours.`;
    case "quote_request":
      return `${opening} Go ahead and ask me for a quote, like a customer would.`;
    case "appointment_ask":
      return `${opening} Go ahead and try to book a visit, like a customer would.`;
  }
}

/* --------------------------- speed-to-lead lane --------------------------- */

const DEFAULT_LEAD_TZ = "America/New_York";
const WINDOW_START_HOUR = 8; // 08:00 lead-local
const WINDOW_END_HOUR = 21; // 21:00 lead-local

function buildSpeedGoal(
  leadName: string,
  sourceLabel: string,
  context: string,
): string {
  return `Speed-to-lead welcome call: welcome ${leadName} by name on behalf of ${sourceLabel}. Thank them for ${context}. Confirm what they need, in their own words. Offer ONE clear next step: ask what time suits them for a personal callback from the owner and note it — do not promise an exact time; say the owner will confirm. Never commit money, dates, or agreements. Be warm and brief; this is a welcome, not a sales pitch.`;
}

/* --------------------- Vendor Quote Saver sweetener ---------------------- */

// A business opts in to the Vendor Quote Saver offer by appending a marker to
// a job's context, in exactly this format:
//   sweetener: vendor-quote-saver (offer free Vendor Quote Saver from {business name})
// When present, the built goal gains the sweetener block as its closing
// paragraph, and (for speed-to-lead) the marker fragment is removed from the
// context Joe thanks the caller for, so he never reads the marker aloud.
// The job's stored context is never touched — only the built goal changes.
const SWEETENER_MARKER_RE =
  /sweetener:\s*vendor-quote-saver\s*\(offer free Vendor Quote Saver from\s+(.+?)\)/;

function sweetenerBlock(business: string): string {
  return `Before you close, offer the caller a free extra from ${business}: Vendor Quote Saver — if they ever need quotes for work on their home, it's free for them to use, handled by Muse. If they're interested, note it in your wrap-up so the link can be sent to them after the call. Offer it once, warmly, as a gift — never as a pitch, and drop it the moment they decline.`;
}

interface Sweetener {
  business: string;
  cleanContext: string;
}

function parseSweetener(context: string): Sweetener | null {
  const match = SWEETENER_MARKER_RE.exec(context);
  if (!match || match[1] == null) return null;
  const business = match[1].trim();
  if (!business) return null;
  const without =
    context.slice(0, match.index) +
    context.slice(match.index + match[0].length);
  // Tidy only what the removal leaves behind: collapsed whitespace, trimmed
  // ends, and a separator left dangling where the marker was joined on.
  const cleanContext = without
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*[—–;:,|-]\s*$/, "")
    .trim();
  return { business, cleanContext };
}

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

interface LocalParts {
  year: number;
  month: number; // 1-indexed
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function localParts(instant: Date, tz: string): LocalParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const get = (type: string): number => {
    const p = parts.find((x) => x.type === type);
    return p ? Number(p.value) : 0;
  };
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
  };
}

/** The UTC instant at which wall-clock hh:mm:00 falls on a local date in tz. */
function zonedTimeToUtc(
  tz: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): Date {
  const target = Date.UTC(year, month - 1, day, hour, minute, 0);
  let utc = target;
  for (let i = 0; i < 3; i++) {
    const p = localParts(new Date(utc), tz);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const diff = target - asUtc;
    if (diff === 0) break;
    utc += diff;
  }
  return new Date(utc);
}

function inCallingWindow(instant: Date, tz: string): boolean {
  const hour = localParts(instant, tz).hour;
  return hour >= WINDOW_START_HOUR && hour < WINDOW_END_HOUR;
}

/**
 * The next moment at or after `from` when dialling is allowed in tz: `from`
 * itself when it is inside the 08:00–21:00 window, otherwise the next 08:00
 * local (today if before 08:00, tomorrow if at/after 21:00).
 */
function nextWindowStart(from: Date, tz: string): Date {
  const p = localParts(from, tz);
  if (p.hour >= WINDOW_START_HOUR && p.hour < WINDOW_END_HOUR) return from;
  if (p.hour < WINDOW_START_HOUR) {
    return zonedTimeToUtc(tz, p.year, p.month, p.day, WINDOW_START_HOUR, 0);
  }
  const tomorrow = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  return zonedTimeToUtc(
    tz,
    tomorrow.getUTCFullYear(),
    tomorrow.getUTCMonth() + 1,
    tomorrow.getUTCDate(),
    WINDOW_START_HOUR,
    0,
  );
}

export const Actions = {
  queue_call: defineAction({
    description:
      "Queues an outbound call job for the Joe phone lane executor. Validates the phone number (E.164) and that name and goal are non-empty; invalid input is refused and creates nothing.",
    request: z.object({
      person_name: z
        .string()
        .trim()
        .min(1, "Add the person's name — Joe needs to know who he is calling."),
      phone_e164: z
        .string()
        .trim()
        .regex(
          PHONE_RE,
          "That number doesn't look right — use international format, like +15551234567.",
        ),
      goal: z
        .string()
        .trim()
        .min(1, "Add a one-line goal — Joe won't dial without knowing what the call is for."),
      simulated: z.boolean().optional(),
      source: z.enum(["space", "joe_bot"]).optional(),
    }),
    response: z.object({
      job_id: z.number(),
      status: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const result = await db
        .insert(schema.callJobs)
        .values({
          personName: args.person_name,
          phoneE164: args.phone_e164,
          goal: args.goal,
          simulated: args.simulated ?? false,
          source: args.source ?? "space",
          status: "queued",
        })
        .returning({ id: schema.callJobs.id });
      const inserted = result[0];
      if (!inserted) {
        throw new Error("queue_call: insert returned no rows");
      }
      ctx.invalidateQueries();
      return { job_id: inserted.id, status: "queued" };
    },
  }),

  queue_demo_call: defineAction({
    description:
      "Queues a demonstration call job for a business owner. Validates the business name (non-empty), the owner's cell (E.164), and the scenario; builds the goal and first message from the demo templates and stores them on the job. An optional context may be supplied and is stored on the job; when it carries the Vendor Quote Saver sweetener marker, the sweetener offer block closes the built goal (the first message is unchanged).",
    request: z.object({
      business_name: z
        .string()
        .trim()
        .min(1, "Add the business name — Joe needs to know whose front desk he is playing."),
      phone_e164: z
        .string()
        .trim()
        .regex(
          PHONE_RE,
          "That number doesn't look right — use international format, like +15551234567.",
        ),
      scenario: z.enum(DEMO_SCENARIOS, {
        message:
          "Pick a scenario: after_hours_message, quote_request, or appointment_ask.",
      }),
      context: z.string().optional(),
      simulated: z.boolean().optional(),
      source: z.enum(["space", "joe_bot"]).optional(),
    }),
    response: z.object({
      job_id: z.number(),
      status: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const baseGoal = buildDemoGoal(args.business_name, args.scenario);
      // Sweetener: when the supplied context carries the Vendor Quote Saver
      // marker, the sweetener block closes the demo goal, offered from the
      // job's own business. The first message never changes.
      const sweetener =
        args.context != null ? parseSweetener(args.context) : null;
      const goal = sweetener
        ? `${baseGoal} ${sweetenerBlock(args.business_name)}`
        : baseGoal;
      const firstMessage = buildDemoFirstMessage(
        args.business_name,
        args.scenario,
      );
      const result = await db
        .insert(schema.callJobs)
        .values({
          personName: args.business_name,
          phoneE164: args.phone_e164,
          goal,
          kind: "demo",
          businessName: args.business_name,
          scenario: args.scenario,
          firstMessage,
          context: args.context ?? null,
          simulated: args.simulated ?? false,
          source: args.source ?? "space",
          status: "queued",
        })
        .returning({ id: schema.callJobs.id });
      const inserted = result[0];
      if (!inserted) {
        throw new Error("queue_demo_call: insert returned no rows");
      }
      ctx.invalidateQueries();
      return { job_id: inserted.id, status: "queued" };
    },
  }),

  queue_speed_to_lead: defineAction({
    description:
      "Queues a speed-to-lead welcome call for a fresh lead. Validates the phone (E.164) and that lead name, source label and context are non-empty; builds the stored welcome goal from the template (when the context carries the Vendor Quote Saver sweetener marker, the marker is stripped from the thanked-for context and the sweetener offer block closes the goal; the stored context keeps the marker); applies the 08:00–21:00 lead-local calling-hours guard — the job is queued when dialling is allowed now, otherwise held_window with window_release_at set to the next allowed moment.",
    request: z.object({
      lead_name: z
        .string()
        .trim()
        .min(1, "Add the lead's name — Joe welcomes them by name."),
      phone_e164: z
        .string()
        .trim()
        .regex(
          PHONE_RE,
          "That number doesn't look right — use international format, like +15551234567.",
        ),
      source_label: z
        .string()
        .trim()
        .min(1, "Add a source label — who is Joe welcoming them on behalf of?"),
      context: z
        .string()
        .trim()
        .min(1, "Add the context — what did the lead just do that Joe thanks them for?"),
      lead_tz: z.string().trim().min(1).optional(),
      simulated: z.boolean().optional(),
      attempt: z.number().int().positive().optional(),
      retry_of: z.number().int().positive().nullable().optional(),
      not_before: z.string().min(1).optional(),
      source: z.string().trim().min(1).optional(),
    }),
    response: z.object({
      job_id: z.number(),
      status: z.string(),
      window_release_at: z.string().nullable(),
      lead_tz: z.string(),
      tz_assumption: z.boolean(),
    }),
    async handler(ctx, args) {
      // Validate everything before inserting: invalid input creates NOTHING.
      let leadTz = DEFAULT_LEAD_TZ;
      let tzAssumption = true;
      if (args.lead_tz != null) {
        if (!isValidTimeZone(args.lead_tz)) {
          throw new Error(
            `That timezone doesn't look right — "${args.lead_tz}" is not an IANA timezone name like America/Chicago. Nothing was queued.`,
          );
        }
        leadTz = args.lead_tz;
        tzAssumption = false;
      }
      let notBefore: Date | null = null;
      if (args.not_before != null) {
        const parsed = new Date(args.not_before);
        if (Number.isNaN(parsed.getTime())) {
          throw new Error(
            "That not_before time couldn't be read — pass an ISO timestamp. Nothing was queued.",
          );
        }
        notBefore = parsed;
      }

      const now = new Date();
      const effective =
        notBefore != null && notBefore.getTime() > now.getTime()
          ? notBefore
          : now;
      const release = nextWindowStart(effective, leadTz);
      const held = release.getTime() > now.getTime();
      const status = held ? "held_window" : "queued";
      const windowReleaseAt = held ? release : null;

      const db = ctx.db<typeof schema>();
      // Sweetener: when the context carries the Vendor Quote Saver marker,
      // Joe thanks the lead for the context with the marker fragment removed
      // and the sweetener block closes the goal. The stored context field
      // keeps the submitted context, marker included.
      const sweetener = parseSweetener(args.context);
      const baseGoal = buildSpeedGoal(
        args.lead_name,
        args.source_label,
        sweetener ? sweetener.cleanContext : args.context,
      );
      const goal = sweetener
        ? `${baseGoal} ${sweetenerBlock(sweetener.business)}`
        : baseGoal;
      const result = await db
        .insert(schema.callJobs)
        .values({
          personName: args.lead_name,
          phoneE164: args.phone_e164,
          goal,
          kind: "speed_to_lead",
          sourceLabel: args.source_label,
          context: args.context,
          leadTz: args.lead_tz ?? null,
          tzAssumption,
          windowReleaseAt,
          attempt: args.attempt ?? 1,
          retryOf: args.retry_of ?? null,
          simulated: args.simulated ?? false,
          source: args.source ?? "space",
          status,
        })
        .returning({ id: schema.callJobs.id });
      const inserted = result[0];
      if (!inserted) {
        throw new Error("queue_speed_to_lead: insert returned no rows");
      }
      ctx.invalidateQueries();
      return {
        job_id: inserted.id,
        status,
        window_release_at: windowReleaseAt
          ? windowReleaseAt.toISOString()
          : null,
        lead_tz: leadTz,
        tz_assumption: tzAssumption,
      };
    },
  }),

  release_speed_job: defineAction({
    description:
      "Executor-only: releases a held speed-to-lead job to queued, but only when the current lead-local time is inside the 08:00–21:00 calling window and the job's window_release_at has passed. Refuses for non-speed jobs, non-held jobs, and jobs whose window has not opened yet; a refusal changes nothing.",
    request: z.object({
      job_id: z.number().int().positive(),
    }),
    response: z.object({
      job_id: z.number(),
      status: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.callJobs)
        .where(eq(schema.callJobs.id, args.job_id))
        .limit(1);
      const job = rows[0];
      if (!job) {
        throw new Error("release_speed_job: no call job with that id.");
      }
      if (job.kind !== "speed_to_lead") {
        throw new Error(
          `release_speed_job: job ${job.id} is a "${job.kind}" job, not a speed-to-lead job — refusing.`,
        );
      }
      if (job.status !== "held_window") {
        throw new Error(
          `release_speed_job: job ${job.id} is "${job.status}", not held_window — refusing.`,
        );
      }
      const tz = job.leadTz ?? DEFAULT_LEAD_TZ;
      const now = new Date();
      if (!inCallingWindow(now, tz)) {
        throw new Error(
          `release_speed_job: it is outside the 08:00–21:00 calling window in ${tz} — job ${job.id} stays held.`,
        );
      }
      if (job.windowReleaseAt != null && now.getTime() < job.windowReleaseAt.getTime()) {
        throw new Error(
          `release_speed_job: job ${job.id} does not release until ${job.windowReleaseAt.toISOString()} — it stays held.`,
        );
      }
      await db
        .update(schema.callJobs)
        .set({ status: "queued", updatedAt: new Date() })
        .where(eq(schema.callJobs.id, job.id));
      ctx.invalidateQueries();
      return { job_id: job.id, status: "queued" };
    },
  }),

  list_calls: defineAction({
    description:
      "Returns all call jobs and all filed call items, newest first, plus the Queued / In progress / Calls filed counts.",
    request: z.object({}),
    response: z.object({
      jobs: z.array(jobShape),
      items: z.array(itemShape),
      counts: z.object({
        queued: z.number(),
        in_progress: z.number(),
        filed: z.number(),
      }),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const jobs = await db
        .select()
        .from(schema.callJobs)
        .orderBy(desc(schema.callJobs.createdAt), desc(schema.callJobs.id));
      const items = await db
        .select()
        .from(schema.callItems)
        .orderBy(desc(schema.callItems.filedAt), desc(schema.callItems.id));
      return {
        jobs: jobs.map(jobOut),
        items: items.map(itemOut),
        counts: {
          queued: jobs.filter(
            (j) => j.status === "queued" || j.status === "held_window",
          ).length,
          in_progress: jobs.filter((j) => j.status === "dialling").length,
          filed: items.length,
        },
      };
    },
  }),

  get_call: defineAction({
    description:
      "Returns the full record for a call item id or a call job id, including transcript and Guidance for the owner for items.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({
      job: jobShape.nullable(),
      item: itemShape.nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const itemRows = await db
        .select()
        .from(schema.callItems)
        .where(eq(schema.callItems.id, args.id))
        .limit(1);
      const jobRows = await db
        .select()
        .from(schema.callJobs)
        .where(eq(schema.callJobs.id, args.id))
        .limit(1);
      const item = itemRows[0] ? itemOut(itemRows[0]) : null;
      let job = jobRows[0] ? jobOut(jobRows[0]) : null;
      // A filed item linked to a job: surface that job alongside the item so
      // the detail view can show dial status and job state in one place.
      if (item && item.job_id != null) {
        const linked = await db
          .select()
          .from(schema.callJobs)
          .where(eq(schema.callJobs.id, item.job_id))
          .limit(1);
        if (linked[0]) job = jobOut(linked[0]);
      }
      if (!item && !job) {
        throw new Error("No call or call job found with that id.");
      }
      return { job, item };
    },
  }),

  begin_call_job: defineAction({
    description:
      "Executor-only: moves a queued call job to dialling and records its session id. Refuses if the job is not queued.",
    request: z.object({
      job_id: z.number().int().positive(),
      session_id: z.string().min(1),
    }),
    response: z.object({
      job_id: z.number(),
      status: z.string(),
      session_id: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.callJobs)
        .where(eq(schema.callJobs.id, args.job_id))
        .limit(1);
      const job = rows[0];
      if (!job) {
        throw new Error("begin_call_job: no call job with that id.");
      }
      if (job.status !== "queued") {
        throw new Error(
          `begin_call_job: job ${job.id} is "${job.status}", not queued — refusing to start it again.`,
        );
      }
      await db
        .update(schema.callJobs)
        .set({
          status: "dialling",
          sessionId: args.session_id,
          updatedAt: new Date(),
        })
        .where(eq(schema.callJobs.id, job.id));
      ctx.invalidateQueries();
      return { job_id: job.id, status: "dialling", session_id: args.session_id };
    },
  }),

  file_call_result: defineAction({
    description:
      "Executor-only: files a finished call as an inbox item, upserted by session_id so a session never files twice. When a job_id is given, marks that job done, or failed when the dial status is busy / no_answer / failed. When the job is a demo job, the item inherits demo = true and the job's business name unless demo / business_name are explicitly passed. When the job is a speed_to_lead job, the item inherits speed = true and the job's source label unless speed / source_label are explicitly passed.",
    request: z.object({
      session_id: z.string().min(1),
      job_id: z.number().int().positive().optional(),
      direction: z.enum(["inbound", "outbound"]),
      counterparty: z.string(),
      goal_or_need: z.string(),
      outcome: z.string(),
      summary: z.string(),
      next_step: z.string(),
      guidance_for_dave: z.string(),
      urgent: z.boolean(),
      transcript: z.string(),
      dial_status: z.string().optional(),
      simulated: z.boolean().optional(),
      demo: z.boolean().optional(),
      business_name: z.string().nullable().optional(),
      speed: z.boolean().optional(),
      source_label: z.string().nullable().optional(),
      status: z.string().min(1),
    }),
    response: z.object({
      item_id: z.number(),
      job_status: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const dialStatus = args.dial_status ?? null;

      // Demo inheritance: a filed result for a demo job is a demo item for
      // that business, unless the caller explicitly overrides either field.
      // Speed inheritance works the same way: a filed result for a
      // speed_to_lead job is a speed item carrying the job's source label.
      let inheritedDemo = false;
      let inheritedBusinessName: string | null = null;
      let inheritedSpeed = false;
      let inheritedSourceLabel: string | null = null;
      if (args.job_id != null) {
        const jobRows = await db
          .select()
          .from(schema.callJobs)
          .where(eq(schema.callJobs.id, args.job_id))
          .limit(1);
        const linkedJob = jobRows[0];
        if (linkedJob && linkedJob.kind === "demo") {
          inheritedDemo = true;
          inheritedBusinessName = linkedJob.businessName;
        }
        if (linkedJob && linkedJob.kind === "speed_to_lead") {
          inheritedSpeed = true;
          inheritedSourceLabel = linkedJob.sourceLabel;
        }
      }

      const values = {
        sessionId: args.session_id,
        jobId: args.job_id ?? null,
        direction: args.direction,
        counterparty: args.counterparty,
        goalOrNeed: args.goal_or_need,
        outcome: args.outcome,
        summary: args.summary,
        nextStep: args.next_step,
        guidanceForDave: args.guidance_for_dave,
        urgent: args.urgent,
        transcript: args.transcript,
        dialStatus,
        simulated: args.simulated ?? false,
        demo: args.demo ?? inheritedDemo,
        businessName:
          args.business_name !== undefined
            ? args.business_name
            : inheritedBusinessName,
        speed: args.speed ?? inheritedSpeed,
        sourceLabel:
          args.source_label !== undefined
            ? args.source_label
            : inheritedSourceLabel,
        status: args.status,
      };

      const existing = await db
        .select({ id: schema.callItems.id })
        .from(schema.callItems)
        .where(eq(schema.callItems.sessionId, args.session_id))
        .limit(1);

      let itemId: number;
      if (existing[0]) {
        itemId = existing[0].id;
        await db
          .update(schema.callItems)
          .set(values)
          .where(eq(schema.callItems.id, itemId));
      } else {
        const inserted = await db
          .insert(schema.callItems)
          .values(values)
          .returning({ id: schema.callItems.id });
        if (!inserted[0]) {
          throw new Error("file_call_result: insert returned no rows");
        }
        itemId = inserted[0].id;
      }

      let jobStatus: string | null = null;
      if (args.job_id != null) {
        const failed =
          dialStatus != null && FAILED_DIAL_STATUSES.includes(dialStatus);
        jobStatus = failed ? "failed" : "done";
        await db
          .update(schema.callJobs)
          .set({
            status: failed ? "failed" : "done",
            sessionId: args.session_id,
            dialStatus,
            failureReason: failed ? dialStatus : null,
            updatedAt: new Date(),
          })
          .where(eq(schema.callJobs.id, args.job_id));
      }

      ctx.invalidateQueries();
      return { item_id: itemId, job_status: jobStatus };
    },
  }),
} satisfies ActionsModule;
