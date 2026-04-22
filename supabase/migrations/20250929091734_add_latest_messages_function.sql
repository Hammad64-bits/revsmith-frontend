set check_function_bodies = off;

drop function if exists get_latest_messages(uuid[]);

CREATE OR REPLACE FUNCTION public.get_latest_messages(conversation_ids uuid[])
 RETURNS SETOF conversation_details
 LANGUAGE sql
AS $function$
  select d.*
  from conversation_details d
  where d.id in (
    select distinct on (conversation_id) id
    from conversation_details
    where conversation_id = any (conversation_ids)  -- array of UUIDs
    order by conversation_id, created_at desc
  );
$function$;