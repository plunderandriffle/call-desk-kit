// Call Desk schema — two collections:
//   call_jobs:  outbound call requests queued for the outside executor to dial.
//   call_items: filed call records (inbound + outbound) that make up the inbox.
// The Space itself never dials; an executor cron works the queue through the
// published actions and files results back here.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const callJobs = sqliteTable("call_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  personName: text("person_name").notNull(),
  phoneE164: text("phone_e164").notNull(),
  goal: text("goal").notNull(),
  kind: text("kind").notNull().default("call"),
  businessName: text("business_name"),
  scenario: text("scenario"),
  firstMessage: text("first_message"),
  // Speed-to-lead fields (kind = "speed_to_lead"); null/false on other kinds.
  sourceLabel: text("source_label"),
  context: text("context"),
  leadTz: text("lead_tz"),
  tzAssumption: integer("tz_assumption", { mode: "boolean" })
    .notNull()
    .default(false),
  windowReleaseAt: integer("window_release_at", { mode: "timestamp_ms" }),
  attempt: integer("attempt").notNull().default(1),
  retryOf: integer("retry_of"),
  simulated: integer("simulated", { mode: "boolean" }).notNull().default(false),
  source: text("source").notNull().default("space"),
  status: text("status", {
    enum: ["queued", "dialling", "done", "failed", "held_window"],
  })
    .notNull()
    .default("queued"),
  sessionId: text("session_id"),
  dialStatus: text("dial_status"),
  failureReason: text("failure_reason"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const callItems = sqliteTable("call_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // Unique per call session: simulated items use "sim_<job_id>", real items
  // use the Fish session id. file_call_result upserts on this key.
  sessionId: text("session_id").notNull().unique(),
  jobId: integer("job_id"),
  direction: text("direction", { enum: ["inbound", "outbound"] }).notNull(),
  counterparty: text("counterparty").notNull(),
  goalOrNeed: text("goal_or_need").notNull(),
  outcome: text("outcome").notNull(),
  summary: text("summary").notNull(),
  nextStep: text("next_step").notNull(),
  guidanceForDave: text("guidance_for_dave").notNull(),
  urgent: integer("urgent", { mode: "boolean" }).notNull().default(false),
  transcript: text("transcript").notNull(),
  dialStatus: text("dial_status"),
  simulated: integer("simulated", { mode: "boolean" })
    .notNull()
    .default(false),
  demo: integer("demo", { mode: "boolean" }).notNull().default(false),
  businessName: text("business_name"),
  speed: integer("speed", { mode: "boolean" }).notNull().default(false),
  sourceLabel: text("source_label"),
  status: text("status").notNull(),
  filedAt: integer("filed_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
