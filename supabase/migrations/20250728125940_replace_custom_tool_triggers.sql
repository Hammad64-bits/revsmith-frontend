-- Drop old triggers for custom tool creation and deletion
DROP TRIGGER IF EXISTS on_custom_tool_created ON public.custom_integration_tool;
DROP TRIGGER IF EXISTS on_custom_tool_deleted ON public.custom_integration_tool;

-- Drop old functions for custom tool creation and deletion
DROP FUNCTION IF EXISTS public.handle_custom_tool_creation();
DROP FUNCTION IF EXISTS public.handle_custom_tool_deletion();

-- Create the new function to handle custom tool status changes
CREATE OR REPLACE FUNCTION public.handle_custom_tool_status_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  -- Handle INSERT (new tool creation)
  if (TG_OP = 'INSERT') then
    if (NEW.is_active = true) then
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
    end if;
  end if;
  
  -- Handle UPDATE (status change)
  if (TG_OP = 'UPDATE') then
    -- Only track if is_active status changed
    if (OLD.is_active IS DISTINCT FROM NEW.is_active) then
      
      -- If tool became active, increment count
      if (NEW.is_active = true) then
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
      end if;
      
      -- If tool became inactive, decrement count
      if (NEW.is_active = false) then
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
        where organization_id = NEW.organization_id;
      end if;
      
    end if;
  end if;
  
  -- Handle DELETE (tool deletion)
  if (TG_OP = 'DELETE') then
    if (OLD.is_active = true) then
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
    end if;
  end if;
  
  -- Return appropriate value based on operation
  if (TG_OP = 'DELETE') then
    return OLD;
  else
    return NEW;
  end if;
end;
$function$;

-- Create the new trigger for custom tool operations (INSERT, UPDATE, DELETE)
CREATE TRIGGER on_custom_tool_operations 
  AFTER INSERT OR UPDATE OR DELETE ON public.custom_integration_tool 
  FOR EACH ROW EXECUTE FUNCTION handle_custom_tool_status_change(); 