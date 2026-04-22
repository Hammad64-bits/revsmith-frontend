create policy "organization_policy"
on "public"."whatsapp_business_accounts"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));

drop policy "organization_policy" on "public"."whatsapp_business_accounts";

drop policy "organization_policy" on "public"."agents";

drop policy "organization_policy" on "public"."custom_integration_tool";

drop policy "organization_policy" on "public"."external_integration_tool";

drop policy "organization_policy" on "public"."instagram_accounts";

drop policy "organization_policy" on "public"."integration";

drop policy "organization_policy" on "public"."knowledge_bases";

create policy "organization_policy"
on "public"."whatsapp_business_accounts"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


create policy "organization_policy"
on "public"."agents"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


create policy "organization_policy"
on "public"."custom_integration_tool"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


create policy "organization_policy"
on "public"."external_integration_tool"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


create policy "organization_policy"
on "public"."instagram_accounts"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


create policy "organization_policy"
on "public"."integration"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


create policy "organization_policy"
on "public"."knowledge_bases"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));