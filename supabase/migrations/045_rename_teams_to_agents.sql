-- 045: rename the built-in teams to the artist's AI agent team roles.
--
--   main → Manager, business → Business Manager, press → Publicist,
--   release → Release Manager, booking → Booking Agent,
--   content → Content Director, outreach → Outreach Manager.
--
-- Same pattern as 022: built-in names are copied into `desks.name` at sign-up,
-- so this updates existing artists, and only rows that still hold an old
-- default (the 022 "Team" names or the original "Desk" names). Names artists
-- typed themselves are never touched. Safe to run more than once. Table,
-- column and kind ids (main, business, press, …) stay the same on purpose.
-- The app also shows the new role names for unrenamed rows
-- (agentDisplayName in lib/desks/config.ts), so this is cosmetic, not blocking.
--
-- Run once in the Supabase SQL editor.

update desks set name = 'Manager'          where kind = 'main'     and name in ('Home Base', 'Main Desk');
update desks set name = 'Business Manager' where kind = 'business' and name in ('Business Team', 'Business Desk');
update desks set name = 'Publicist'        where kind = 'press'    and name in ('Press Team', 'Press Desk');
update desks set name = 'Release Manager'  where kind = 'release'  and name in ('Release Team', 'Release Desk');
update desks set name = 'Booking Agent'    where kind = 'booking'  and name in ('Booking Team', 'Booking Desk');
update desks set name = 'Content Director' where kind = 'content'  and name in ('Content Team', 'Content Desk');
update desks set name = 'Outreach Manager' where kind = 'outreach' and name in ('Outreach Team', 'Outreach Desk');
