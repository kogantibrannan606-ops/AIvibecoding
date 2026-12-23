CREATE TABLE learning_checks (
  check_id TEXT PRIMARY KEY,
  stage_no INTEGER NOT NULL DEFAULT -1,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE quiz_attempts (
  quiz_id TEXT PRIMARY KEY,
  stage_no INTEGER NOT NULL DEFAULT -1,
  attempts INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  first_correct INTEGER,
  last_correct INTEGER NOT NULL DEFAULT 0,
  last_chosen INTEGER NOT NULL DEFAULT -1,
  streak INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE learner_profile (
  id INTEGER PRIMARY KEY,
  profile TEXT NOT NULL,
  answers_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);
