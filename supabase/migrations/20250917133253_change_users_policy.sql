drop policy "organization_policy" on "public"."users";

create policy "organization_policy"
on "public"."users"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));

CREATE OR REPLACE FUNCTION get_org_users()
RETURNS TABLE (
    id uuid,
    email text,
    organization_id uuid,
    role text,
    full_name text,
    invited_at timestamptz,
    email_confirmed_at timestamptz,
    user_id text,
    created_at timestamptz,
    updated_at timestamptz
)
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        au.id,
        au.email,
        (au.raw_user_meta_data ->> 'organization_id')::uuid AS organization_id,
        pu.role AS role,
        (au.raw_user_meta_data ->> 'full_name')::text AS full_name,
        au.invited_at,
        au.email_confirmed_at,
        pu.user_id,
        pu.created_at,
        pu.updated_at
    FROM auth.users au
    JOIN public.users pu
        ON pu.user_id = (au.id)::text
    WHERE (au.raw_user_meta_data ->> 'organization_id') = (
        SELECT raw_user_meta_data ->> 'organization_id'
        FROM auth.users
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;