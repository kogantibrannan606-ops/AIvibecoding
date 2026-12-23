CREATE TABLE ops_profile (
  id INTEGER PRIMARY KEY,
  mode TEXT NOT NULL,
  tier TEXT NOT NULL,
  answers_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);
