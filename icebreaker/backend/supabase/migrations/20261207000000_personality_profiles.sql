-- Migration: UserPersonalityProfile table & Row-Level Security (RLS)
-- Safe & idempotent for direct execution in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS "UserPersonalityProfile" (
  "id" UUID NOT NULL,
  "userId" TEXT NOT NULL,
  "answers" JSONB NOT NULL,
  "completedCategories" TEXT[],
  "answeredCount" INTEGER NOT NULL DEFAULT 0,
  "totalQuestions" INTEGER NOT NULL DEFAULT 30,
  "completionPct" INTEGER NOT NULL DEFAULT 0,
  "archetype" TEXT NOT NULL DEFAULT 'Uncharted Explorer',
  "archetypeTagline" TEXT NOT NULL DEFAULT 'Complete a 45-second burst to unlock your match blueprint',
  "traitScores" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserPersonalityProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserPersonalityProfile_userId_key"
  ON "UserPersonalityProfile"("userId");

DO $$ BEGIN
  IF to_regclass('public."UserPersonalityProfile"') IS NOT NULL THEN
    ALTER TABLE "UserPersonalityProfile" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS user_personality_profile_policy ON "UserPersonalityProfile";
    CREATE POLICY user_personality_profile_policy ON "UserPersonalityProfile"
      USING (true)
      WITH CHECK ("userId" = current_setting('app.current_user_id', true));
  END IF;
END $$;
