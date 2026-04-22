alter table "public"."conversations" add column if not exists "is_followed_up" boolean not null default false;

drop function if exists get_conversations_to_close();

create or replace function get_conversations_to_close()
returns table (
  id uuid,
  is_closed boolean,
  is_followed_up boolean
)
language sql
stable
as $$
  select distinct c.id, c.is_closed, c.is_followed_up
  from conversations c
  where c.id in (
    select distinct conversation_id
    from (
      select  
        conversation_id,
        first_value(sender_type) over(partition by conversation_id order by created_at desc) sender_type,
        first_value(created_at) over(partition by conversation_id order by created_at desc) created_at
      from conversation_details
      where conversation_id in (
        select id
        from conversations
        where status = 'AI'
          and is_closed = false
          and channel != 'playground'
      )
    ) as tab
    where sender_type = 'ai'
    and created_at <= current_timestamp - interval '20 min'
  )
$$;
