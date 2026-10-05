-- 022: rename the built-in "Desk" labels to "Team" (and "Main Desk" to "Home Base").
--
-- Built-in desks copy their display name into the `desks.name` column when an
-- artist's account is first set up, so changing the names in code only affects
-- new sign-ups. This updates artists who already have the old default names.
--
-- Safe to run more than once, and it never touches a name an artist has
-- changed themselves: each row is only updated while it still holds the old
-- default. Table and column names stay `desks` / `desk_id` on purpose; only
-- what artists see on screen changes.
--
-- Run once in the Supabase SQL editor.

update desks set name = 'Home Base'     where kind = 'main'     and name = 'Main Desk';
update desks set name = 'Business Team' where kind = 'business' and name = 'Business Desk';
update desks set name = 'Press Team'    where kind = 'press'    and name = 'Press Desk';
update desks set name = 'Release Team'  where kind = 'release'  and name = 'Release Desk';
update desks set name = 'Booking Team'  where kind = 'booking'  and name = 'Booking Desk';
update desks set name = 'Content Team'  where kind = 'content'  and name = 'Content Desk';

update desks
   set tagline = 'Your HQ: priorities, planning, and anything cross-team.'
 where kind = 'main'
   and tagline = 'Your HQ: priorities, planning, and anything cross-desk.';
