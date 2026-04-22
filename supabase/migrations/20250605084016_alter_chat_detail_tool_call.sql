alter table "public"."conversation_detail_tool_call" drop column "tool_app";

alter table "public"."conversation_detail_tool_call" add column "request" jsonb;

alter table "public"."conversation_detail_tool_call" add column "response" jsonb;
