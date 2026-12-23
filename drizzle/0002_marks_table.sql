DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE marks (
  item_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  favorite INTEGER NOT NULL DEFAULT 0,
  mastered INTEGER NOT NULL DEFAULT 0,
  in_list INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
