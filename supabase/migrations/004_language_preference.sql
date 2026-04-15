-- Add language preference to profiles
-- Supported: 'en' (default) | 'es'
ALTER TABLE profiles
  ADD COLUMN language text NOT NULL DEFAULT 'en'
  CHECK (language IN ('en', 'es'));
