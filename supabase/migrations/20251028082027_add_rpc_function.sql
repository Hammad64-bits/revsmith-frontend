alter table "public"."conversation_queue" alter column "cut_off_time" drop not null;

alter table "public"."users" alter column "handed_off_count" set default '0'::numeric;

CREATE OR REPLACE FUNCTION public.update_handoff_count(p_user_id uuid, p_delta integer)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE users u
  SET handed_off_count = u.handed_off_count + p_delta
  WHERE u.id = p_user_id;
END;
$function$
;
