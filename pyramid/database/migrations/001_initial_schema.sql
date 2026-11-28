-- Migration 001: Initial Pyramid Enterprise Schema & RLS Policies
-- See ../schema.sql for full canonical DDL.
BEGIN;
\i ../schema.sql
COMMIT;
