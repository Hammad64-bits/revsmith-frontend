CREATE OR REPLACE FUNCTION public.handle_conversation_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  
  if NEW.sender_type = 'ai' then
    if EXISTS (
      SELECT 1 FROM public.conversations c 
      WHERE c.id = NEW.conversation_id 
      AND c.channel != 'playground'
    ) then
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
  end if;
  
  return NEW;
end;
$function$ 
;