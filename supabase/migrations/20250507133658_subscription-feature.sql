drop policy "owner policies" on "public"."agents";

-- Drop existing subscriptions table and its dependencies
DROP TABLE IF EXISTS "public"."subscriptions" CASCADE;

create table "public"."subscription_organization" (
    "id" uuid not null default gen_random_uuid(),
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now(),
    "subscription_id" uuid default gen_random_uuid(),
    "feature_capacity" jsonb not null,
    "feature_consumption" jsonb,
    "organization_id" uuid
);

CREATE TABLE "public"."subscriptions" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "stripe_id" text,
    "price_id" text,
    "status" text,
    "user_id" uuid,
    "organization_id" uuid,
    "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "subscriptions_stripe_id_key" UNIQUE ("stripe_id"),
    CONSTRAINT "subscriptions_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

CREATE INDEX "subscriptions_stripe_id_idx" ON "public"."subscriptions" USING btree ("stripe_id");

alter table "public"."users" alter column "subscription" set data type uuid using "subscription"::uuid;

CREATE UNIQUE INDEX subscription_organization_pkey ON public.subscription_organization USING btree (id);

alter table "public"."subscription_organization" add constraint "subscription_organization_pkey" PRIMARY KEY using index "subscription_organization_pkey";

alter table "public"."subscription_organization" add constraint "subscription_organization_organization_id_fkey" FOREIGN KEY (organization_id) REFERENCES organizations(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."subscription_organization" validate constraint "subscription_organization_organization_id_fkey";

alter table "public"."subscription_organization" add constraint "subscription_organization_subscription_id_fkey" FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) not valid;

alter table "public"."subscription_organization" validate constraint "subscription_organization_subscription_id_fkey";

alter table "public"."users" add constraint "users_subscription_fkey" FOREIGN KEY (subscription) REFERENCES subscriptions(id) not valid;

alter table "public"."users" validate constraint "users_subscription_fkey";

grant delete on table "public"."subscription_organization" to "anon";

grant insert on table "public"."subscription_organization" to "anon";

grant references on table "public"."subscription_organization" to "anon";

grant select on table "public"."subscription_organization" to "anon";

grant trigger on table "public"."subscription_organization" to "anon";

grant truncate on table "public"."subscription_organization" to "anon";

grant update on table "public"."subscription_organization" to "anon";

grant delete on table "public"."subscription_organization" to "authenticated";

grant insert on table "public"."subscription_organization" to "authenticated";

grant references on table "public"."subscription_organization" to "authenticated";

grant select on table "public"."subscription_organization" to "authenticated";

grant trigger on table "public"."subscription_organization" to "authenticated";

grant truncate on table "public"."subscription_organization" to "authenticated";

grant update on table "public"."subscription_organization" to "authenticated";

grant delete on table "public"."subscription_organization" to "service_role";

grant insert on table "public"."subscription_organization" to "service_role";

grant references on table "public"."subscription_organization" to "service_role";

grant select on table "public"."subscription_organization" to "service_role";

grant trigger on table "public"."subscription_organization" to "service_role";

grant truncate on table "public"."subscription_organization" to "service_role";

grant update on table "public"."subscription_organization" to "service_role";



