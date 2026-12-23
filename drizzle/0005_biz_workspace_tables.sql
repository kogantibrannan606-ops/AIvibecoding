CREATE TABLE biz_projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'mixed',
  tier TEXT NOT NULL DEFAULT 'lean',
  positioning TEXT NOT NULL DEFAULT '',
  target_customer TEXT NOT NULL DEFAULT '',
  target_market TEXT NOT NULL DEFAULT '',
  product_form TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'idea',
  pricing_model TEXT NOT NULL DEFAULT '',
  price_amount REAL,
  price_currency TEXT NOT NULL DEFAULT 'USD',
  website_url TEXT NOT NULL DEFAULT '',
  payment_route TEXT NOT NULL DEFAULT 'undecided',
  monthly_goal TEXT NOT NULL DEFAULT '',
  monthly_budget_cap REAL,
  notes TEXT NOT NULL DEFAULT '',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE biz_competitors (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  positioning TEXT NOT NULL DEFAULT '',
  target_customer TEXT NOT NULL DEFAULT '',
  pricing TEXT NOT NULL DEFAULT '',
  channels TEXT NOT NULL DEFAULT '',
  strengths TEXT NOT NULL DEFAULT '',
  weaknesses TEXT NOT NULL DEFAULT '',
  takeaways TEXT NOT NULL DEFAULT '',
  threat TEXT NOT NULL DEFAULT 'medium',
  last_checked TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE biz_tools (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'lean',
  cost REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  cycle TEXT NOT NULL DEFAULT 'monthly',
  renewal_date TEXT NOT NULL DEFAULT '',
  necessity TEXT NOT NULL DEFAULT 'common',
  alternative TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE biz_experiments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT '',
  hypothesis TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  budget REAL NOT NULL DEFAULT 0,
  spend REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  signups INTEGER NOT NULL DEFAULT 0,
  paid INTEGER NOT NULL DEFAULT 0,
  revenue REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'planned',
  conclusion TEXT NOT NULL DEFAULT '',
  next_step TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE biz_contacts (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'lead',
  source TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'new',
  amount REAL,
  currency TEXT NOT NULL DEFAULT 'USD',
  next_follow_up TEXT NOT NULL DEFAULT '',
  last_contact TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE biz_weekly (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  week_start TEXT NOT NULL,
  visits INTEGER NOT NULL DEFAULT 0,
  signups INTEGER NOT NULL DEFAULT 0,
  paid_users INTEGER NOT NULL DEFAULT 0,
  revenue REAL NOT NULL DEFAULT 0,
  expenses REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  tickets INTEGER NOT NULL DEFAULT 0,
  posts INTEGER NOT NULL DEFAULT 0,
  done_text TEXT NOT NULL DEFAULT '',
  problems TEXT NOT NULL DEFAULT '',
  next_focus TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(project_id, week_start)
);
--> statement-breakpoint
CREATE INDEX biz_competitors_project ON biz_competitors(project_id);
--> statement-breakpoint
CREATE INDEX biz_tools_project ON biz_tools(project_id);
--> statement-breakpoint
CREATE INDEX biz_experiments_project ON biz_experiments(project_id);
--> statement-breakpoint
CREATE INDEX biz_contacts_project ON biz_contacts(project_id);
--> statement-breakpoint
CREATE INDEX biz_weekly_project ON biz_weekly(project_id);
