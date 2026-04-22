alter table "public"."webhook_events" add column "client_reference_id" uuid;

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.handle_agent_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  -- Update the feature_consumption for the organization
  update public.subscription_organization
  set feature_consumption = 
    case 
      when feature_consumption is null then 
        jsonb_build_object('agents', 1, 'conversations', 0)
      else 
        jsonb_set(
          feature_consumption,
          '{agents}',
          to_jsonb((feature_consumption->>'agents')::int + 1)
        )
    end
  where organization_id = NEW.organization_id;
  
  return NEW;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_conversation_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  
  update public.subscription_organization
  set feature_consumption = 
    case 
      when feature_consumption is null then 
        jsonb_build_object('agents', 0, 'conversations', 1)
      else 
        jsonb_set(
          feature_consumption,
          '{conversations}',
          to_jsonb((feature_consumption->>'conversations')::int + 1)
        )
    end
  where organization_id = NEW.organization_id;
  
  return NEW;
end;
$function$
;
