drop policy "owner_member_policy" on "public"."agents_knowledge_bases";

revoke delete on table "public"."agents_knowledge_bases" from "anon";

revoke insert on table "public"."agents_knowledge_bases" from "anon";

revoke references on table "public"."agents_knowledge_bases" from "anon";

revoke select on table "public"."agents_knowledge_bases" from "anon";

revoke trigger on table "public"."agents_knowledge_bases" from "anon";

revoke truncate on table "public"."agents_knowledge_bases" from "anon";

revoke update on table "public"."agents_knowledge_bases" from "anon";

revoke delete on table "public"."agents_knowledge_bases" from "authenticated";

revoke insert on table "public"."agents_knowledge_bases" from "authenticated";

revoke references on table "public"."agents_knowledge_bases" from "authenticated";

revoke select on table "public"."agents_knowledge_bases" from "authenticated";

revoke trigger on table "public"."agents_knowledge_bases" from "authenticated";

revoke truncate on table "public"."agents_knowledge_bases" from "authenticated";

revoke update on table "public"."agents_knowledge_bases" from "authenticated";

revoke delete on table "public"."agents_knowledge_bases" from "service_role";

revoke insert on table "public"."agents_knowledge_bases" from "service_role";

revoke references on table "public"."agents_knowledge_bases" from "service_role";

revoke select on table "public"."agents_knowledge_bases" from "service_role";

revoke trigger on table "public"."agents_knowledge_bases" from "service_role";

revoke truncate on table "public"."agents_knowledge_bases" from "service_role";

revoke update on table "public"."agents_knowledge_bases" from "service_role";

alter table "public"."agents_knowledge_bases" drop constraint "agents_knowledge_bases_agent_id_fkey";

alter table "public"."agents_knowledge_bases" drop constraint "agents_knowledge_bases_knowledge_base_id_fkey";

alter table "public"."agents_knowledge_bases" drop constraint "agents_knowledge_bases_organization_id_fkey";

alter table "public"."agents_knowledge_bases" drop constraint "agents_knowledge_bases_user_id_fkey";

alter table "public"."agents_knowledge_bases" drop constraint "agents_knowledge_bases_pkey";

drop index if exists "public"."agents_knowledge_bases_pkey";

drop table "public"."agents_knowledge_bases";

alter table "public"."knowledge_bases" drop column "summary";

alter table "public"."knowledge_bases" add column "agent_id" uuid;

alter table "public"."knowledge_bases" alter column "id" set default gen_random_uuid();

alter table "public"."knowledge_bases" alter column "id" set data type uuid using "id"::uuid;

alter table "public"."knowledge_bases" add constraint "knowledge_bases_agent_id_fkey" FOREIGN KEY (agent_id) REFERENCES agents(id) not valid;

alter table "public"."knowledge_bases" validate constraint "knowledge_bases_agent_id_fkey";


