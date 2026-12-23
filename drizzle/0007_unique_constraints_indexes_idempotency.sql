-- 第 2 批 P1-4/P1-7：唯一约束 + project_id 索引补齐 + 请求幂等表。
-- 全部 IF NOT EXISTS / 先去重后建索引，可重跑；存量重复自然键保留
-- updated_at 最新一条（并列取 id 较大者），其余删除。孤儿子记录不清理
-- （无外键，归属校验在应用层；删除用户数据需产品决策，不在迁移里做）。
DELETE FROM biz_reports WHERE EXISTS (
  SELECT 1 FROM biz_reports b2
  WHERE b2.project_id = biz_reports.project_id AND b2.month = biz_reports.month
    AND (b2.updated_at > biz_reports.updated_at
      OR (b2.updated_at = biz_reports.updated_at AND b2.id > biz_reports.id))
);
--> statement-breakpoint
DELETE FROM biz_automation_checks WHERE EXISTS (
  SELECT 1 FROM biz_automation_checks b2
  WHERE b2.project_id = biz_automation_checks.project_id
    AND b2.check_id = biz_automation_checks.check_id
    AND (b2.updated_at > biz_automation_checks.updated_at
      OR (b2.updated_at = biz_automation_checks.updated_at AND b2.id > biz_automation_checks.id))
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS biz_weekly_project_week ON biz_weekly(project_id, week_start);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS biz_reports_project_month ON biz_reports(project_id, month);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS biz_automation_checks_project_check ON biz_automation_checks(project_id, check_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_competitors_project ON biz_competitors(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_tools_project ON biz_tools(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_experiments_project ON biz_experiments(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_contacts_project ON biz_contacts(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_weekly_project ON biz_weekly(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_templates_project ON biz_templates(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_actions_project ON biz_actions(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_reports_project ON biz_reports(project_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS biz_automation_checks_project ON biz_automation_checks(project_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS processed_requests (
  request_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  response_json TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
