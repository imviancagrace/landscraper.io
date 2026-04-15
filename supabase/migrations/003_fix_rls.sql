-- Fix self-referential RLS on profiles.
-- The original profiles_select policy called:
--   SELECT org_id FROM profiles WHERE id = auth.uid()
-- inside a policy ON profiles — causing infinite recursion.
-- Solution: a SECURITY DEFINER function that bypasses RLS to fetch the org_id.

CREATE OR REPLACE FUNCTION public.my_org_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT org_id FROM public.profiles WHERE id = auth.uid();
$$;

-- Re-create affected policies using the helper

DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (
    org_id = public.my_org_id()
  );

DROP POLICY IF EXISTS "orgs_select" ON organizations;
CREATE POLICY "orgs_select" ON organizations
  FOR SELECT USING (
    id = public.my_org_id()
  );

DROP POLICY IF EXISTS "shifts_select" ON shifts;
CREATE POLICY "shifts_select" ON shifts
  FOR SELECT USING (
    user_id = auth.uid()
    OR org_id = public.my_org_id()
  );

DROP POLICY IF EXISTS "shifts_insert" ON shifts;
CREATE POLICY "shifts_insert" ON shifts
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND org_id = public.my_org_id()
  );
