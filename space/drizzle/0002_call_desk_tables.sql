DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE call_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_name TEXT NOT NULL,
  phone_e164 TEXT NOT NULL,
  goal TEXT NOT NULL,
  simulated INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'space',
  status TEXT NOT NULL DEFAULT 'queued',
  session_id TEXT,
  dial_status TEXT,
  failure_reason TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE call_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL UNIQUE,
  job_id INTEGER,
  direction TEXT NOT NULL,
  counterparty TEXT NOT NULL,
  goal_or_need TEXT NOT NULL,
  outcome TEXT NOT NULL,
  summary TEXT NOT NULL,
  next_step TEXT NOT NULL,
  guidance_for_dave TEXT NOT NULL,
  urgent INTEGER NOT NULL DEFAULT 0,
  transcript TEXT NOT NULL,
  dial_status TEXT,
  simulated INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  filed_at INTEGER NOT NULL
);
