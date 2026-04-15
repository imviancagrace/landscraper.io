-- Fix handle_new_user trigger to not fail when org_id is not provided in metadata.
-- When creating users via the Supabase dashboard, insert their profile manually after
-- using migration 003_seed_profile.sql or the SQL snippet in the README.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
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
