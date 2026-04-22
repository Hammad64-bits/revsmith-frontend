alter table "public"."custom_integration_tool" add column if not exists "test_response" jsonb;

create policy "Enable to read for auth users"
on "public"."external_action"
as permissive
for select
to authenticated
using (true);
