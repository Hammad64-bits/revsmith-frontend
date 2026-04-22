alter table "public"."composio_action" add column "method" text;

alter table "public"."integration" drop column "prompt";

alter table "public"."integration" add column "oauth_external_id" text;