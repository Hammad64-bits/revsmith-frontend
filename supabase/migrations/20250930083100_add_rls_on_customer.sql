alter table "public"."customer" enable row level security;

create policy "service_role"
on "public"."customer"
as permissive
for all
to service_role
using (true)
with check (true);