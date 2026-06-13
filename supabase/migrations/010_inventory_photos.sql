-- Migration 010: Inventory photo URLs + Supabase Storage bucket
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/bzrwdvwjaymjydvwkenm/sql

-- 1. Add photo_urls column to inventory table
ALTER TABLE inventory
  ADD COLUMN IF NOT EXISTS photo_urls text[] DEFAULT '{}';

-- 2. Create storage bucket for inventory photos (public, so images can be viewed without auth)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'inventory-photos',
  'inventory-photos',
  true,
  5242880,  -- 5 MB max per file
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Storage RLS: authenticated users can upload; anyone can read (public bucket)
DO $$ BEGIN
  CREATE POLICY "Authenticated users can upload inventory photos"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'inventory-photos');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public read for inventory photos"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'inventory-photos');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Users can delete own inventory photos"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'inventory-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
