-- Function to handle external action deletion (decrease count)
CREATE OR REPLACE FUNCTION public.handle_external_action_deletion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  -- Decrease the actions count in feature_consumption for the organization
  update public.subscription_organization
  set feature_consumption = 
    case 
      when feature_consumption is null then 
        jsonb_build_object('agents', 0, 'conversations', 0, 'actions', 0)
      else 
        jsonb_set(
          feature_consumption,
          '{actions}',
          to_jsonb(greatest((feature_consumption->>'actions')::int - 1, 0))
        )
    end
  where organization_id = OLD.organization_id;
  
  return OLD;
end;
$function$;

-- Function to handle custom tool creation (increase count)
CREATE OR REPLACE FUNCTION public.handle_custom_tool_creation()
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
$function$;

-- Function to handle custom tool deletion (decrease count)
CREATE OR REPLACE FUNCTION public.handle_custom_tool_deletion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  -- Decrease the actions count in feature_consumption for the organization
  update public.subscription_organization
  set feature_consumption = 
    case 
      when feature_consumption is null then 
        jsonb_build_object('agents', 0, 'conversations', 0, 'actions', 0)
      else 
        jsonb_set(
          feature_consumption,
          '{actions}',
          to_jsonb(greatest((feature_consumption->>'actions')::int - 1, 0))
        )
    end
  where organization_id = OLD.organization_id;
  
  return OLD;
end;
$function$;

-- Create triggers for external action deletion
CREATE TRIGGER on_external_action_deleted 
  AFTER DELETE ON public.external_integration_tool 
  FOR EACH ROW EXECUTE FUNCTION handle_external_action_deletion();

-- Create triggers for custom tool creation
CREATE TRIGGER on_custom_tool_created 
  AFTER INSERT ON public.custom_integration_tool 
  FOR EACH ROW EXECUTE FUNCTION handle_custom_tool_creation();

-- Create triggers for custom tool deletion
CREATE TRIGGER on_custom_tool_deleted 
  AFTER DELETE ON public.custom_integration_tool 
  FOR EACH ROW EXECUTE FUNCTION handle_custom_tool_deletion();
