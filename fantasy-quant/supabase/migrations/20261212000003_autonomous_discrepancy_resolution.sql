-- Migration: Autonomous Discrepancy Resolution & Professional User Follow-Up Notifications
-- Created: 2026-12-12

CREATE TABLE IF NOT EXISTS public.quant_discrepancy_reports (
  report_id TEXT PRIMARY KEY,
  user_id TEXT,
  user_email TEXT,
  user_name TEXT,
  session_token TEXT NOT NULL,
  page_path TEXT,
  game_id TEXT,
  player_name TEXT,
  team_claimed_wrong TEXT,
  category TEXT NOT NULL CHECK (
    category IN (
      'ROSTER_TEAM_MISMATCH',
      'INJURY_STATUS_ERROR',
      'DEPTH_CHART_STARTER',
      'ODDS_LINE_DISCREPANCY',
      'PROJECTION_ANOMALY',
      'GENERAL_FEEDBACK'
    )
  ),
  description TEXT NOT NULL,
  status TEXT NOT NULL CHECK (
    status IN (
      'INVESTIGATING',
      'AUTO_RESOLVED',
      'VERIFIED_ACCURATE',
      'ESCALATED_TO_ADMIN'
    )
  ),
  investigation_log_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  canonical_finding_json JSONB,
  resolution_action TEXT,
  admin_takeaway_id TEXT,
  followup_message TEXT,
  followup_delivery_status TEXT NOT NULL DEFAULT 'IN_APP_READY' CHECK (
    followup_delivery_status IN (
      'PENDING',
      'IN_APP_READY',
      'EMAIL_AND_IN_APP_SENT',
      'FAILED'
    )
  ),
  followup_sent_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quant_user_notifications (
  notification_id TEXT PRIMARY KEY,
  user_id TEXT,
  user_email TEXT,
  session_token TEXT NOT NULL,
  report_id TEXT REFERENCES public.quant_discrepancy_reports(report_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  status_badge TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quant_discrepancy_reports_session
  ON public.quant_discrepancy_reports (session_token, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quant_discrepancy_reports_email
  ON public.quant_discrepancy_reports (user_email, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quant_discrepancy_reports_status
  ON public.quant_discrepancy_reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quant_user_notifications_session
  ON public.quant_user_notifications (session_token, read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_quant_user_notifications_email
  ON public.quant_user_notifications (user_email, read, created_at DESC);

ALTER TABLE public.quant_discrepancy_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quant_user_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own discrepancy reports" ON public.quant_discrepancy_reports;
CREATE POLICY "Users can view their own discrepancy reports"
  ON public.quant_discrepancy_reports
  FOR SELECT
  USING (
    auth.uid()::text = user_id
    OR (auth.jwt() ->> 'email') = user_email
  );

DROP POLICY IF EXISTS "Users can view their own followup notifications" ON public.quant_user_notifications;
CREATE POLICY "Users can view their own followup notifications"
  ON public.quant_user_notifications
  FOR SELECT
  USING (
    auth.uid()::text = user_id
    OR (auth.jwt() ->> 'email') = user_email
  );
