create table "public"."widget_details" (
    "id" uuid not null default gen_random_uuid(),
    "created_at" timestamp with time zone not null default now(),
    "ui_config" jsonb,
    "agent_id" uuid,
    "organization_id" uuid
);


alter table "public"."widget_details" enable row level security;

CREATE UNIQUE INDEX widget_details_pkey ON public.widget_details USING btree (id);

alter table "public"."widget_details" add constraint "widget_details_pkey" PRIMARY KEY using index "widget_details_pkey";

alter table "public"."widget_details" add constraint "widget_details_agent_id_fkey" FOREIGN KEY (agent_id) REFERENCES agents(id) not valid;

alter table "public"."widget_details" validate constraint "widget_details_agent_id_fkey";

alter table "public"."widget_details" add constraint "widget_details_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) not valid;

alter table "public"."widget_details" validate constraint "widget_details_organization_id_fkey";

grant delete on table "public"."widget_details" to "anon";

grant insert on table "public"."widget_details" to "anon";

grant references on table "public"."widget_details" to "anon";

grant select on table "public"."widget_details" to "anon";

grant trigger on table "public"."widget_details" to "anon";

grant truncate on table "public"."widget_details" to "anon";

grant update on table "public"."widget_details" to "anon";

grant delete on table "public"."widget_details" to "authenticated";

grant insert on table "public"."widget_details" to "authenticated";

grant references on table "public"."widget_details" to "authenticated";

grant select on table "public"."widget_details" to "authenticated";

grant trigger on table "public"."widget_details" to "authenticated";

grant truncate on table "public"."widget_details" to "authenticated";

grant update on table "public"."widget_details" to "authenticated";

grant delete on table "public"."widget_details" to "service_role";

grant insert on table "public"."widget_details" to "service_role";

grant references on table "public"."widget_details" to "service_role";

grant select on table "public"."widget_details" to "service_role";

grant trigger on table "public"."widget_details" to "service_role";

grant truncate on table "public"."widget_details" to "service_role";

grant update on table "public"."widget_details" to "service_role";

create policy "owner_member_policy"
on "public"."widget_details"
as permissive
for all
to authenticated
using (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id))
with check (((((auth.jwt() -> 'user_metadata'::text) ->> 'organization_id'::text))::uuid = organization_id));
