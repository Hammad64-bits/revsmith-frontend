alter table "public"."agents" add column if not exists "is_knowledge_base_enabled" boolean not null default true;

alter table "public"."agents" add column if not exists "is_table_view_enabled" boolean not null default true;