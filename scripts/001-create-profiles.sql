-- Create a table for public profiles
create table if not exists profiles (
  id uuid references auth.users on delete cascade not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  full_name text,
  avatar_url text,
  website text,
  email text, -- To store the email, can be useful for display

  -- EPK Fields (to be expanded in future phases)
  biography text,
  -- Add more fields for photos, videos, social links etc. later

  constraint username_length check (char_length(username) >= 3)
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security for more details.
alter table profiles
  enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- This trigger automatically creates a profile entry when a new user signs up.
-- It also copies the email from auth.users to the profiles table.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name', -- Attempt to get full_name from metadata (e.g., from OAuth)
    new.raw_user_meta_data->>'avatar_url' -- Attempt to get avatar_url from metadata
  );
  return new;
end;
$$;

-- Drop existing trigger if it exists to avoid errors on re-run
drop trigger if exists on_auth_user_created on auth.users;

-- Create the trigger
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable RLS for Supabase Storage (if you plan to use it for avatars, EPK assets etc.)
-- create policy "Avatar images are publicly accessible."
--   on storage.objects for select
--   using ( bucket_id = 'avatars' );

-- create policy "Anyone can upload an avatar."
--   on storage.objects for insert
--   with check ( bucket_id = 'avatars' );

-- create policy "Users can update their own avatar."
--   on storage.objects for update
--   using ( auth.uid() = owner )
--   with check ( bucket_id = 'avatars' );

-- create policy "Users can delete their own avatar."
--   on storage.objects for delete
--   using ( auth.uid() = owner );
