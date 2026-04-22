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
        jsonb_build_object('agents', 1, 'conversations', 0, 'actions', 0)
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
        jsonb_build_object('agents', 0, 'conversations', 1, 'actions', 0)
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


CREATE OR REPLACE FUNCTION public.handle_action_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  
  update public.subscription_organization
  set feature_consumption = 
    case 
      when feature_consumption is null then 
        jsonb_build_object('agents', 0, 'conversations', 0, 'actions', 1)
      else 
        jsonb_set(
          feature_consumption,
          '{actions}',
          to_jsonb((feature_consumption->>'actions')::int + 1)
        )
    end
  where organization_id = NEW.organization_id;
  
  return NEW;
end;
$function$ 
;

CREATE TRIGGER on_action_created AFTER INSERT ON public.external_integration_tool FOR EACH ROW EXECUTE FUNCTION handle_action_creation();