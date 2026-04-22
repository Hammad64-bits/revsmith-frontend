ALTER TABLE conversation_tags ADD COLUMN organization_id uuid;

drop policy if exists "organization_policy" on "public"."conversation_tags";
create policy "organization_policy"
on "public"."conversation_tags"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));