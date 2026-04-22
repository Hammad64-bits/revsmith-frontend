drop function if exists get_agent_summary(input_agent_id uuid,timestamp with time zone,timestamp with time zone);
create or replace function get_agent_summary(
    input_agent_id uuid,
    from_date timestamptz,
    to_date timestamptz
)
returns table (
    id uuid,
    name text,
    created_at timestamptz,
    user_id text,

    conversation_count_total integer,
    conversation_open_count integer,
    human_resolved integer,
    ai_resolved integer,

    total_human_conversations integer,
    conversation_human_handoff integer,
    conversation_human_takeover integer,

    total_duration interval,
    has_whatsapp boolean,
    integrations integer,
    description text,
    positive integer,
    negative integer,
    neutral integer
)
as $$
begin
    return query
    select 
        a.id,
        max(a.name),
        max(a.created_at),
        max(a.user_id::text),
        
        count(distinct c.id)::integer,
        sum(case when c.is_closed = false then 1 else 0 end)::integer,
        sum(case when c.is_closed = true and c.status = 'human' then 1 else 0 end)::integer,
        sum(case when c.is_closed = true and c.status = 'AI' then 1 else 0 end)::integer,

        sum(case when c.status = 'human' then 1 else 0 end)::integer,
        sum(case when c.handoff_by = 'AI' then 1 else 0 end)::integer,
        sum(case when c.handoff_by = 'human' then 1 else 0 end)::integer,

        avg(c.closed_at - c.created_at),
        case 
            when count(distinct wba.id) = 0 then false 
            else true 
        end,
        (
            select count(*) from integration where integration.agent_id = a.id::text
        )::integer,
        '',
        sum(case 
          when c.sentiment = 'positive' then 1 else 0
        end)::integer,
        sum(case 
          when c.sentiment = 'negative' then 1 else 0
        end)::integer,
        sum(case 
          when c.sentiment = 'neutral' then 1 else 0
        end)::integer
    from conversations c
    right outer join agents a on c.agent_id = a.id 
    left join whatsapp_business_accounts wba on wba.agent_id = a.id
    where c.created_at between from_date and to_date
    and c.agent_id = input_agent_id
    and c.channel != 'playground'
    group by a.id
    order by max(a.created_at) desc;
end;
$$ language plpgsql;