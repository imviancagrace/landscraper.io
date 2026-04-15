-- ============================================================
-- TimeClock Multi-Tenant Schema
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- Organizations (one per business/tenant)
CREATE TABLE organizations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  owner_phone TEXT NOT NULL, -- receives SMS on clock in/out
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Profiles (extends auth.users, one per employee)
CREATE TABLE profiles (
  id        UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id    UUID NOT NULL REFERENCES organizations(id),
  full_name TEXT NOT NULL,
  role      TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('owner', 'employee')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Shifts (one record per clock-in session)
CREATE TABLE shifts (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  org_id    UUID NOT NULL REFERENCES organizations(id),
  clock_in  TIMESTAMPTZ NOT NULL DEFAULT now(),
  clock_out TIMESTAMPTZ,
  status    TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Breaks (pause/resume intervals within a shift)
CREATE TABLE breaks (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id   UUID NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at   TIMESTAMPTZ
);

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE breaks ENABLE ROW LEVEL SECURITY;

-- Profiles: read own org; update own row
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (
    org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- Organizations: read own org
CREATE POLICY "orgs_select" ON organizations
  FOR SELECT USING (
    id = (SELECT org_id FROM profiles WHERE id = auth.uid())
  );

-- Shifts: employee sees own; owner sees all in org
CREATE POLICY "shifts_select" ON shifts
  FOR SELECT USING (
    user_id = auth.uid()
    OR org_id = (
      SELECT org_id FROM profiles WHERE id = auth.uid() AND role = 'owner'
    )
  );

CREATE POLICY "shifts_insert" ON shifts
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "shifts_update" ON shifts
  FOR UPDATE USING (user_id = auth.uid());

-- Breaks: follow shift ownership
CREATE POLICY "breaks_select" ON breaks
  FOR SELECT USING (
    shift_id IN (SELECT id FROM shifts WHERE user_id = auth.uid())
  );

CREATE POLICY "breaks_insert" ON breaks
  FOR INSERT WITH CHECK (
    shift_id IN (SELECT id FROM shifts WHERE user_id = auth.uid())
  );

CREATE POLICY "breaks_update" ON breaks
  FOR UPDATE USING (
    shift_id IN (SELECT id FROM shifts WHERE user_id = auth.uid())
  );

-- ============================================================
-- Trigger: auto-create profile on user signup
-- Pass org_id, full_name, and role in raw_user_meta_data
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- Only insert profile if org_id is provided in metadata.
  -- When creating users via the dashboard, insert the profile manually via SQL after.
  IF (new.raw_user_meta_data->>'org_id') IS NOT NULL THEN
    INSERT INTO public.profiles (id, org_id, full_name, role)
    VALUES (
      new.id,
      (new.raw_user_meta_data->>'org_id')::UUID,
      COALESCE(new.raw_user_meta_data->>'full_name', new.email),
      COALESCE(new.raw_user_meta_data->>'role', 'employee')
    );
  END IF;
  RETURN new;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
