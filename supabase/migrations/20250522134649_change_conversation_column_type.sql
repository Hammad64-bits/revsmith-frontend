alter table "public"."conversations" alter column "closed_at" set data type timestamp with time zone using "closed_at"::timestamp with time zone;

alter table "public"."conversations" alter column "handoff_at" set data type timestamp with time zone using "handoff_at"::timestamp with time zone;
