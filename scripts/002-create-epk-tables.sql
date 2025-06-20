-- EPK Tables for Artist Dashboard

-- Extend the profiles table with additional EPK fields
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS
  artist_name text,
  genre text[],
  location text,
  tagline text,
  social_links jsonb DEFAULT '{}'::jsonb,
  contact_email text,
  contact_phone text,
  website_url text,
  press_contact text,
  booking_contact text,
  is_epk_public boolean DEFAULT false;

-- Create a table for artist media (photos, videos, audio)
CREATE TABLE IF NOT EXISTS artist_media (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video', 'audio')),
  title text NOT NULL,
  description text,
  url text NOT NULL,
  thumbnail_url text,
  is_featured boolean DEFAULT false,
  order_index integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create a table for artist events/performances
CREATE TABLE IF NOT EXISTS artist_events (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  event_date timestamp with time zone NOT NULL,
  location text,
  venue_name text,
  ticket_url text,
  image_url text,
  is_featured boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create a table for artist press/news items
CREATE TABLE IF NOT EXISTS artist_press (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  publication text,
  publish_date date,
  description text,
  url text,
  image_url text,
  is_featured boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create a table for artist music releases
CREATE TABLE IF NOT EXISTS artist_releases (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  release_type text CHECK (release_type IN ('album', 'ep', 'single', 'compilation')),
  release_date date,
  description text,
  cover_url text,
  streaming_links jsonb DEFAULT '{}'::jsonb,
  is_featured boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Set up RLS policies for these tables
ALTER TABLE artist_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE artist_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE artist_press ENABLE ROW LEVEL SECURITY;
ALTER TABLE artist_releases ENABLE ROW LEVEL SECURITY;

-- Public access policies (for public EPKs)
CREATE POLICY "Public can view media for public EPKs" ON artist_media
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = artist_media.profile_id
      AND profiles.is_epk_public = true
    )
  );

CREATE POLICY "Public can view events for public EPKs" ON artist_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = artist_events.profile_id
      AND profiles.is_epk_public = true
    )
  );

CREATE POLICY "Public can view press for public EPKs" ON artist_press
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = artist_press.profile_id
      AND profiles.is_epk_public = true
    )
  );

CREATE POLICY "Public can view releases for public EPKs" ON artist_releases
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = artist_releases.profile_id
      AND profiles.is_epk_public = true
    )
  );

-- Owner access policies
CREATE POLICY "Users can manage their own media" ON artist_media
  USING (profile_id = auth.uid());

CREATE POLICY "Users can manage their own events" ON artist_events
  USING (profile_id = auth.uid());

CREATE POLICY "Users can manage their own press" ON artist_press
  USING (profile_id = auth.uid());

CREATE POLICY "Users can manage their own releases" ON artist_releases
  USING (profile_id = auth.uid());

-- Create storage buckets for EPK media
-- Note: This needs to be run in the Supabase dashboard or via their API
-- INSERT INTO storage.buckets (id, name) VALUES ('artist_media', 'Artist Media');

-- Set up storage policies (to be run in Supabase dashboard)
-- CREATE POLICY "Users can upload their own media" ON storage.objects FOR INSERT WITH CHECK (auth.uid() = bucket_id::uuid);
-- CREATE POLICY "Users can update their own media" ON storage.objects USING (auth.uid() = owner) WITH CHECK (auth.uid() = owner);
-- CREATE POLICY "Anyone can view public media" ON storage.objects FOR SELECT USING (bucket_id = 'artist_media');
