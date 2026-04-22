alter table "public"."conversation_details" enable row level security;

alter table "public"."conversations" enable row level security;

alter table "public"."organizations" enable row level security;

alter table "public"."users" enable row level security;

alter table "public"."agents" enable row level security;

alter table "public"."agents_knowledge_bases" enable row level security;

alter table "public"."custom_integration_tool" enable row level security;

alter table "public"."integration" enable row level security;

alter table "public"."knowledge_bases" enable row level security;

alter table "public"."subscriptions" enable row level security;

alter table "public"."whatsapp_business_accounts" enable row level security;

drop policy if exists "owner_member_policy" on "public"."agents";
create policy "owner_member_policy"
on "public"."agents"
as permissive
for all
to public
using (
  (
    ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( 
      SELECT 
        organizations.id
      FROM organizations
      WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) 
      OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid))))
      )
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."agents_knowledge_bases";
create policy "owner_member_policy"
on "public"."agents_knowledge_bases"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "organization_policy" on "public"."conversation_details";
create policy "organization_policy"
on "public"."conversation_details"
as permissive
for all
to public
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));


drop policy if exists "organization_policy" on "public"."conversations";
create policy "organization_policy"
on "public"."conversations"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));

drop policy if exists "organization_anon_policy" on "public"."conversations";
create policy "organization_anon_policy"
on "public"."conversations"
as permissive
for insert
to anon
with check (true);


drop policy if exists "owner_member_policy" on "public"."custom_integration_tool";
create policy "owner_member_policy"
on "public"."custom_integration_tool"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."integration";
create policy "owner_member_policy"
on "public"."integration"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."knowledge_bases";
create policy "owner_member_policy"
on "public"."knowledge_bases"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_policy" on "public"."organizations";
create policy "owner_policy"
on "public"."organizations"
as permissive
for all
to public
using ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text))
with check ((user_id = ( SELECT auth.uid() AS uid)));


drop policy if exists "owner_member_policy" on "public"."subscriptions";
create policy "owner_member_policy"
on "public"."subscriptions"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."users";
create policy "owner_member_policy"
on "public"."users"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id::uuid = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id::uuid = ( SELECT auth.uid() AS uid)))))
with check (((user_id::uuid = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."whatsapp_business_accounts";
create policy "owner_member_policy"
on "public"."whatsapp_business_accounts"
as permissive
for all
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id::uuid = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id::uuid = ( SELECT auth.uid() AS uid)))))
with check (((user_id::uuid = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));



alter table "public"."subscription_organization" enable row level security;

alter table "public"."webhook_events" enable row level security;

drop policy if exists "owner_policy" on "public"."subscription_organization";
create policy "owner_policy"
on "public"."subscription_organization"
as permissive
for select
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id::uuid = ( SELECT auth.uid() AS uid))))) 
  ));

drop policy if exists "owner_policy" on "public"."webhook_events";
create policy "owner_policy"
on "public"."webhook_events"
as permissive
for select
to public
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (client_reference_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id::uuid = ( SELECT auth.uid() AS uid))))) 
  ));

drop policy if exists "owner_member_policy" on "public"."agents";
create policy "owner_member_policy"
on "public"."agents"
as permissive
for all
to authenticated
using (
  (
    ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( 
      SELECT 
        organizations.id
      FROM organizations
      WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) 
      OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid))))
      )
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."agents_knowledge_bases";
create policy "owner_member_policy"
on "public"."agents_knowledge_bases"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "organization_policy" on "public"."conversation_details";
create policy "organization_policy"
on "public"."conversation_details"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));

drop policy if exists "organization_anon_policy" on "public"."conversations";
create policy "organization_anon_policy"
on "public"."conversations"
as permissive
for insert
to anon
with check (true);


drop policy if exists "owner_member_policy" on "public"."custom_integration_tool";
create policy "owner_member_policy"
on "public"."custom_integration_tool"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."integration";
create policy "owner_member_policy"
on "public"."integration"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."knowledge_bases";
create policy "owner_member_policy"
on "public"."knowledge_bases"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_policy" on "public"."organizations";
create policy "owner_policy"
on "public"."organizations"
as permissive
for all
to authenticated
using ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text))
with check ((user_id = ( SELECT auth.uid() AS uid)));


drop policy if exists "owner_member_policy" on "public"."subscriptions";
create policy "owner_member_policy"
on "public"."subscriptions"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id = ( SELECT auth.uid() AS uid)))))
with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."users";
create policy "owner_member_policy"
on "public"."users"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id::uuid = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id::uuid = ( SELECT auth.uid() AS uid)))))
with check (((user_id::uuid = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."whatsapp_business_accounts";
create policy "owner_member_policy"
on "public"."whatsapp_business_accounts"
as permissive
for all
to authenticated
using ((((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'owner'::text) AND (organization_id = ( SELECT organizations.id
   FROM organizations
  WHERE (organizations.user_id::uuid = ( SELECT auth.uid() AS uid))))) OR ((((auth.jwt() -> 'user_metadata'::text) ->> 'role'::text) = 'member'::text) AND (user_id::uuid = ( SELECT auth.uid() AS uid)))))
with check (((user_id::uuid = ( SELECT auth.uid() AS uid)) AND ((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id)));


drop policy if exists "owner_member_policy" on "public"."subscriptions";
drop policy if exists "owner_policy" on "public"."subscription_organization"; 

drop policy if exists "organization_policy" on "public"."subscriptions";
create policy "organization_policy"
on "public"."subscriptions"
as permissive
for select
to authenticated
using (organization_id = (
        SELECT organizations.id
        FROM organizations
        WHERE organizations.user_id = auth.uid()
    ));

drop policy if exists "organization_policy" on "public"."subscription_organization";
create policy "organization_policy"
on "public"."subscription_organization"
as permissive
for select
to authenticated
using (organization_id = (
        SELECT organizations.id
        FROM organizations
        WHERE organizations.user_id = auth.uid()
    ));



drop policy if exists "owner_member_policy" on "public"."subscriptions";
drop policy if exists "owner_policy" on "public"."subscription_organization"; 

drop policy if exists "organization_policy" on "public"."subscriptions";
create policy "organization_policy"
on "public"."subscriptions"
as permissive
for select
to authenticated
using (organization_id = (
        SELECT organization_id
        FROM users
        WHERE users.user_id::uuid = auth.uid()
    ));

drop policy if exists "organization_policy" on "public"."subscription_organization";
create policy "organization_policy"
on "public"."subscription_organization"
as permissive
for select
to authenticated
using (organization_id = (
        SELECT organization_id
        FROM users
        WHERE users.user_id::uuid = auth.uid()
    ));


create or replace view agent_summary as
select 
    a.id,
    max(a.name) name,
    max(a.created_at) created_at,
    max(a.user_id::text) user_id,
    count(distinct c.id) conversation_count_total,
    sum(case when c.is_closed = false then 1 else 0 end) conversation_open_count,
    case 
        when
            count(distinct wba.id) = 0 
        then false else true 
    end has_whatsapp,
    (
        select count(*) from integration where integration.agent_id = a.id::text
    ) integrations,
    '' description
from conversations c
right outer join agents a on c.agent_id = a.id 
left join whatsapp_business_accounts wba on wba.agent_id = a.id
group by a.id
order by 3 desc