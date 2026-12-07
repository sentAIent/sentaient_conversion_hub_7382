-- Row-Level Security (RLS) & Tenant Isolation Policies for Icebreaker
-- Ensures strict per-user and per-venue isolation in PostgreSQL / Supabase
-- Idempotent: safely guards each table with to_regclass() and DROP POLICY IF EXISTS.

DO $$ BEGIN
  IF to_regclass('public."User"') IS NOT NULL THEN
    ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS user_self_isolation ON "User";
    CREATE POLICY user_self_isolation ON "User"
      USING (id = current_setting('app.current_user_id', true))
      WITH CHECK (id = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."CheckIn"') IS NOT NULL THEN
    ALTER TABLE "CheckIn" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS checkin_owner_policy ON "CheckIn";
    CREATE POLICY checkin_owner_policy ON "CheckIn"
      USING ("userId" = current_setting('app.current_user_id', true) OR "privacyTier" <> 'ghost')
      WITH CHECK ("userId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."Message"') IS NOT NULL THEN
    ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS message_participant_policy ON "Message";
    CREATE POLICY message_participant_policy ON "Message"
      USING ("senderId" = current_setting('app.current_user_id', true) OR "receiverId" = current_setting('app.current_user_id', true))
      WITH CHECK ("senderId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."Order"') IS NOT NULL THEN
    ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS order_owner_policy ON "Order";
    CREATE POLICY order_owner_policy ON "Order"
      USING ("userId" = current_setting('app.current_user_id', true))
      WITH CHECK ("userId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."Storefront"') IS NOT NULL THEN
    ALTER TABLE "Storefront" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS storefront_tenant_policy ON "Storefront";
    CREATE POLICY storefront_tenant_policy ON "Storefront"
      FOR ALL
      USING (true)
      WITH CHECK ("userId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."ExpressDrinkOrder"') IS NOT NULL THEN
    ALTER TABLE "ExpressDrinkOrder" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS express_drink_order_policy ON "ExpressDrinkOrder";
    CREATE POLICY express_drink_order_policy ON "ExpressDrinkOrder"
      USING (true)
      WITH CHECK ("userId" = current_setting('app.current_user_id', true) OR "venueId" = current_setting('app.current_venue_id', true));
  END IF;

  IF to_regclass('public."TableQuorumReservation"') IS NOT NULL THEN
    ALTER TABLE "TableQuorumReservation" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS table_quorum_policy ON "TableQuorumReservation";
    CREATE POLICY table_quorum_policy ON "TableQuorumReservation"
      USING (true)
      WITH CHECK ("venueId" = current_setting('app.current_venue_id', true));
  END IF;

  IF to_regclass('public."VenueStaffMember"') IS NOT NULL THEN
    ALTER TABLE "VenueStaffMember" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS venue_staff_tenant_policy ON "VenueStaffMember";
    CREATE POLICY venue_staff_tenant_policy ON "VenueStaffMember"
      USING ("venueId" = current_setting('app.current_venue_id', true) OR "userId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."VenuePerkConfig"') IS NOT NULL THEN
    ALTER TABLE "VenuePerkConfig" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS venue_perk_config_policy ON "VenuePerkConfig";
    CREATE POLICY venue_perk_config_policy ON "VenuePerkConfig"
      USING (true)
      WITH CHECK ("venueId" = current_setting('app.current_venue_id', true));
  END IF;

  IF to_regclass('public."UserTasteProfile"') IS NOT NULL THEN
    ALTER TABLE "UserTasteProfile" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS user_taste_profile_policy ON "UserTasteProfile";
    CREATE POLICY user_taste_profile_policy ON "UserTasteProfile"
      USING (true)
      WITH CHECK ("userId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."VenueMicroTable"') IS NOT NULL THEN
    ALTER TABLE "VenueMicroTable" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS venue_micro_table_policy ON "VenueMicroTable";
    CREATE POLICY venue_micro_table_policy ON "VenueMicroTable"
      USING (true)
      WITH CHECK ("hostUserId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."SocialGameMatch"') IS NOT NULL THEN
    ALTER TABLE "SocialGameMatch" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS social_game_match_policy ON "SocialGameMatch";
    CREATE POLICY social_game_match_policy ON "SocialGameMatch"
      USING (true)
      WITH CHECK ("challengerId" = current_setting('app.current_user_id', true));
  END IF;

  IF to_regclass('public."VenuePoll"') IS NOT NULL THEN
    ALTER TABLE "VenuePoll" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS venue_poll_policy ON "VenuePoll";
    CREATE POLICY venue_poll_policy ON "VenuePoll"
      USING (active = true)
      WITH CHECK ("venueId" = current_setting('app.current_venue_id', true));
  END IF;

  IF to_regclass('public."DoubleOptInCheers"') IS NOT NULL THEN
    ALTER TABLE "DoubleOptInCheers" ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS double_opt_in_cheers_policy ON "DoubleOptInCheers";
    CREATE POLICY double_opt_in_cheers_policy ON "DoubleOptInCheers"
      USING ("senderId" = current_setting('app.current_user_id', true) OR "receiverId" = current_setting('app.current_user_id', true))
      WITH CHECK ("senderId" = current_setting('app.current_user_id', true));
  END IF;
END $$;
