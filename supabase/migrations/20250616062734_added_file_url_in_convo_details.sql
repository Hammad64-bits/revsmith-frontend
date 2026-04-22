alter table "public"."conversation_details" drop constraint "conversation_details_user_id_fkey";

alter table "public"."conversation_details" drop column "user_id";

alter table "public"."conversation_details" add column "file_url" text;

alter table "public"."conversation_details" add column "message_type" text not null default 'text'::text;


