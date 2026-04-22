alter table "public"."composio_app" alter column "app_id" set data type text using "app_id"::text;

CREATE UNIQUE INDEX composio_app_app_id_key ON public.composio_app USING btree (app_id);

alter table "public"."composio_app" add constraint "composio_app_app_id_key" UNIQUE using index "composio_app_app_id_key";


