alter table "public"."users" add column "status" text not null default 'online'::text;
