-- Script to DELETE the mock busyness data
-- Removes records with the specific test UUID patterns used in the insert script.

BEGIN;

-- 1. Delete Mock Check-ins
-- Pattern: 00000000-0000-0000-0000-...
DELETE FROM check_ins
WHERE client_id::text LIKE '00000000-0000-0000-0000-%';

-- 2. Delete Mock Location Pings
-- Pattern: a0000000-0000-0000-0000-...
DELETE FROM live_location_pings
WHERE client_id::text LIKE 'a0000000-0000-0000-0000-%';

COMMIT;
