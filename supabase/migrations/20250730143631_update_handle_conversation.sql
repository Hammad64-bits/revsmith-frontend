DROP TRIGGER IF EXISTS on_conversation_created ON public.conversations;

CREATE OR REPLACE FUNCTION public.handle_conversation_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  
  if NEW.sender_type = 'ai' then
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
  end if;
  
  return NEW;
end;
$function$ 
;


CREATE TRIGGER on_conversation_created 
  AFTER INSERT ON public.conversation_details 
  FOR EACH ROW EXECUTE FUNCTION handle_conversation_creation();