alter table "public"."conversations" add column "closed_at" date;

alter table "public"."conversations" add column "closed_by" text;

alter table "public"."conversations" add column "handoff_at" date;

alter table "public"."conversations" add column "handoff_by" text;
