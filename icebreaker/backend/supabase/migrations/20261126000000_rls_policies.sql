-- Row-Level Security (RLS) & Tenant Isolation Policies for Icebreaker
-- Ensures strict per-user and per-venue isolation in PostgreSQL / Supabase

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CheckIn" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Storefront" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ExpressDrinkOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TableQuorumReservation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VenueStaffMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VenuePerkConfig" ENABLE ROW LEVEL SECURITY;

-- Users can read/update only their own record
CREATE POLICY user_self_isolation ON "User"
  USING (id = current_setting('app.current_user_id', true))
  WITH CHECK (id = current_setting('app.current_user_id', true));

-- CheckIns: visible when public/nearby or owned by user
CREATE POLICY checkin_owner_policy ON "CheckIn"
  USING ("userId" = current_setting('app.current_user_id', true) OR "privacyTier" <> 'ghost')
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

-- Messages: only sender or receiver can access
CREATE POLICY message_participant_policy ON "Message"
  USING ("senderId" = current_setting('app.current_user_id', true) OR "receiverId" = current_setting('app.current_user_id', true))
  WITH CHECK ("senderId" = current_setting('app.current_user_id', true));

-- Orders: strictly scoped to owner
CREATE POLICY order_owner_policy ON "Order"
  USING ("userId" = current_setting('app.current_user_id', true))
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

-- Storefronts: public read, owner write
CREATE POLICY storefront_tenant_policy ON "Storefront"
  FOR ALL
  USING (true)
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

-- Venue Staff & Perks: scoped to venue tenant or authenticated staff
CREATE POLICY venue_staff_tenant_policy ON "VenueStaffMember"
  USING ("venueId" = current_setting('app.current_venue_id', true) OR "userId" = current_setting('app.current_user_id', true));

CREATE POLICY venue_perk_config_policy ON "VenuePerkConfig"
  USING (true)
  WITH CHECK ("venueId" = current_setting('app.current_venue_id', true));
