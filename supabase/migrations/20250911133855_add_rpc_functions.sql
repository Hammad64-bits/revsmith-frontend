CREATE INDEX IF NOT EXISTS conversations_open_by_customer_agent_idx ON public.conversations USING btree (customer_id, agent_id) WHERE (is_closed = false);

CREATE UNIQUE INDEX IF NOT EXISTS customer_instagram_account_id_uniq_idx ON public.customer USING btree (instagram_account_id) WHERE (instagram_account_id IS NOT NULL);

CREATE UNIQUE INDEX IF NOT EXISTS customer_widget_user_id_key ON public.customer USING btree (widget_user_id);

alter table "public"."customer" add constraint "customer_widget_user_id_key" UNIQUE using index "customer_widget_user_id_key";

CREATE OR REPLACE FUNCTION public.get_ig_context(p_instagram_user_id text, p_sender_id text)
 RETURNS TABLE(instagram_account jsonb, customer jsonb, conversation jsonb)
 LANGUAGE sql
 STABLE
AS $function$
with ia as (
  select
    id,
    agent_id::uuid as agent_id,
    user_id::uuid as user_id,
    instagram_user_id,
    access_token,
    organization_id::uuid as organization_id,
    created_at
  from instagram_accounts
  where instagram_user_id = p_instagram_user_id
  limit 1
),
cu as (
  select id, instagram_account_id
  from customer
  where instagram_account_id = p_sender_id
  limit 1
),
oc as (
  select c.id, c.organization_id, c.is_closed, c.status, c.channel, c.agent_id
  from conversations c
  join ia on true
  join cu on cu.id = c.customer_id
  where c.agent_id = ia.agent_id
    and c.is_closed = false
  order by c.created_at asc
  limit 1
)
select
  to_jsonb(ia.*) as instagram_account,
  to_jsonb(cu.*) as customer,
  to_jsonb(oc.*) as conversation
from ia
left join cu on true
left join oc on true;
$function$
;

CREATE OR REPLACE FUNCTION public.get_messenger_context(p_messenger_page_id text, p_sender_id text)
 RETURNS TABLE(messenger_account jsonb, customer jsonb, conversation jsonb)
 LANGUAGE sql
 STABLE
AS $function$
with ma as (
  select
    id,
    agent_id::uuid as agent_id,
    messenger_page_id,
    access_token,
    organization_id::uuid as organization_id,
    created_at
  from messenger_accounts
  where messenger_page_id = p_messenger_page_id
    and is_deleted = false
  limit 1
),
cu as (
  select id, messenger_user_id
  from customer
  where messenger_user_id = p_sender_id
  limit 1
),
oc as (
  select c.id, c.organization_id, c.is_closed, c.status, c.channel, c.agent_id
  from conversations c
  join ma on true
  join cu on cu.id = c.customer_id
  where c.agent_id = ma.agent_id
    and c.is_closed = false
  order by c.created_at asc
  limit 1
),
x as (select 1)
select
  to_jsonb(ma.*) as messenger_account,
  to_jsonb(cu.*) as customer,
  to_jsonb(oc.*) as conversation
from x
left join ma on true
left join cu on true
left join oc on true;
$function$
;

CREATE OR REPLACE FUNCTION public.get_wa_context(p_phone_number_id text, p_customer_phone text)
 RETURNS TABLE(whatsapp_account jsonb, customer jsonb, conversation jsonb)
 LANGUAGE sql
 STABLE
AS $function$
with wa as (
  select
    id,
    agent_id::uuid as agent_id,
    phone_number_id,
    display_phone_number,
    access_token,
    organization_id::uuid as organization_id,
    created_at
  from whatsapp_business_accounts
  where phone_number_id = p_phone_number_id
    and is_deleted = false
  limit 1
),
cu as (
  select id, whatsapp_phone_number, whatsapp_phone_number_id
  from customer
  where whatsapp_phone_number_id = p_phone_number_id
    and whatsapp_phone_number = p_customer_phone
  limit 1
),
oc as (
  select c.id, c.organization_id, c.is_closed, c.status, c.channel, c.agent_id
  from conversations c
  join wa on true
  join cu on cu.id = c.customer_id
  where c.agent_id = wa.agent_id
    and c.is_closed = false
  order by c.created_at asc
  limit 1
)
select
  to_jsonb(wa.*) as whatsapp_account,
  to_jsonb(cu.*) as customer,
  to_jsonb(oc.*) as conversation
from wa
left join cu on true
left join oc on true;
$function$
;

CREATE OR REPLACE FUNCTION public.get_widget_context(p_agent_id uuid, p_widget_user_id text)
 RETURNS TABLE(customer jsonb, conversation jsonb)
 LANGUAGE sql
 STABLE
AS $function$
with cu as (
  select id, widget_user_id
  from customer
  where widget_user_id = p_widget_user_id
  limit 1
),
oc as (
  select c.id, c.organization_id, c.is_closed, c.status, c.channel, c.agent_id
  from conversations c
  join cu on cu.id = c.customer_id
  where c.agent_id = p_agent_id
    and c.is_closed = false
  order by c.created_at asc
  limit 1
),
x as (select 1)
select
  to_jsonb(cu.*) as customer,
  to_jsonb(oc.*) as conversation
from x
left join cu on true
left join oc on true;
$function$
;