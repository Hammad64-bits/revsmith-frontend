alter table "public"."agents" add column "max_time_to_close" smallint not null default '12'::smallint;

alter table "public"."conversations" drop column "is_resolved";

alter table "public"."conversations" drop column "phone_number";

alter table "public"."conversations" drop column "type";

alter table "public"."conversations" add column "channel" text not null;

alter table "public"."conversations" add column "is_closed" boolean default false;

alter table "public"."conversations" add column "metadata" jsonb;