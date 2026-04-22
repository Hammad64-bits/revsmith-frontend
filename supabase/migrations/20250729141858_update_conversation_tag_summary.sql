drop function if exists get_conversation_tags_summary(input_agent_id uuid,timestamp with time zone,timestamp with time zone);
create or replace function get_conversation_tags_summary(
    input_agent_id uuid,
    from_date timestamptz,
    to_date timestamptz
)
returns table (
  tag_name text,
  subtags text,
  conversations integer
)
as $$
begin
  return query
  select  
    q.tag_name,
    q.subtags,
    count(q.conversation_id)::integer conversations
  from (
    select
      ct.conversation_id,
      ct.tag_name,
      unnest(ct.subtags) subtags
    from conversation_tags ct
    left join conversations c on c.id = ct.conversation_id
    where c.created_at between from_date and to_date
    and c.agent_id = input_agent_id
  ) as q
  group by q.tag_name,q.subtags
  order by 3;
end;
$$ language plpgsql;