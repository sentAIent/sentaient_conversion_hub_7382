-- Migration: ViralInviteLink table & Row-Level Security (RLS)
-- Safe & idempotent for direct execution in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS "ViralInviteLink" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "creatorId" TEXT NOT NULL,
  "creatorName" TEXT NOT NULL,
  "linkType" TEXT NOT NULL,
  "venueId" TEXT,
  "venueName" TEXT,
  "title" TEXT NOT NULL,
  "metadataJson" JSONB NOT NULL,
  "maxUses" INTEGER NOT NULL DEFAULT 5,
  "usesCount" INTEGER NOT NULL DEFAULT 0,
  "claimedBy" JSONB NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ViralInviteLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ViralInviteLink_code_key"
  ON "ViralInviteLink"("code");

CREATE INDEX IF NOT EXISTS "ViralInviteLink_creatorId_createdAt_idx"
  ON "ViralInviteLink"("creatorId", "createdAt");

DO $$ BEGIN
  IF to_regclass('public."ViralInviteLink"') IS NOT NULL THEN
    ALTER TABLE "ViralInviteLink" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS viral_invite_link_policy ON "ViralInviteLink";
    CREATE POLICY viral_invite_link_policy ON "ViralInviteLink"
      USING (true)
      WITH CHECK ("creatorId" = current_setting('app.current_user_id', true));
  END IF;
END $$;
