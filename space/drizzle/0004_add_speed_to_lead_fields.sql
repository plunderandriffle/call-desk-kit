ALTER TABLE call_jobs ADD COLUMN source_label TEXT;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN context TEXT;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN lead_tz TEXT;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN tz_assumption INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN window_release_at INTEGER;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN attempt INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN retry_of INTEGER;
--> statement-breakpoint
ALTER TABLE call_items ADD COLUMN speed INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE call_items ADD COLUMN source_label TEXT;
