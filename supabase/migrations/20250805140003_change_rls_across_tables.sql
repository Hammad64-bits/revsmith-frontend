drop policy "owner_member_policy" on "public"."agents";

drop policy "owner_member_policy" on "public"."custom_integration_tool";

drop policy "owner_member_policy" on "public"."external_integration_tool";

drop policy "owner_member_policy" on "public"."instagram_accounts";

drop policy "owner_member_policy" on "public"."integration";

drop policy "owner_member_policy" on "public"."knowledge_bases";

drop policy "owner_member_policy" on "public"."users";

create policy "organization_policy"
on "public"."agents"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


create policy "organization_policy"
on "public"."custom_integration_tool"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


create policy "organization_policy"
on "public"."external_integration_tool"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


create policy "organization_policy"
on "public"."instagram_accounts"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


create policy "organization_policy"
on "public"."integration"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


create policy "organization_policy"
on "public"."knowledge_bases"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


create policy "organization_policy"
on "public"."users"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check ((((user_id)::uuid = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));