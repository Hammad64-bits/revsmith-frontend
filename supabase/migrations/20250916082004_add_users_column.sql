alter table "public"."conversations" add column "handed_off_to" uuid;

alter table "public"."integration" add column if not exists "metadata" jsonb;

alter table "public"."users" add column if not exists "handed_off_count" numeric;

alter table "public"."conversations" add constraint "conversations_handed_off_to_fkey" FOREIGN KEY (handed_off_to) REFERENCES users(id) not valid;

alter table "public"."conversations" validate constraint "conversations_handed_off_to_fkey";
