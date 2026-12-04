ALTER TABLE call_jobs ADD COLUMN kind TEXT NOT NULL DEFAULT 'call';
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN business_name TEXT;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN scenario TEXT;
--> statement-breakpoint
ALTER TABLE call_jobs ADD COLUMN first_message TEXT;
--> statement-breakpoint
ALTER TABLE call_items ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE call_items ADD COLUMN business_name TEXT;
