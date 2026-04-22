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
    group by a.id
    order by max(a.created_at) desc;
end;
$$ language plpgsql;



DROP FUNCTION IF EXISTS get_conversation_summary(uuid, timestamptz, timestamptz);
CREATE OR REPLACE FUNCTION get_conversation_summary(
  input_agent_id UUID,
  from_date TIMESTAMPTZ,
  to_date TIMESTAMPTZ
)
RETURNS TABLE (
  conversation_id UUID,
  resolved_at TIMESTAMPTZ,
  is_closed BOOLEAN,
  handoff TEXT,
  messages_per_conversation INTEGER,
  avg_response_time_blended INTERVAL,
  avg_human_response_time INTERVAL,
  avg_ai_response_time INTERVAL,
  total_resolution_time INTERVAL,
  sentiment text
)
AS $$
BEGIN
  RETURN QUERY
  WITH cd AS (
    SELECT 
      LAG(created_at) OVER (
        PARTITION BY conversation_details.conversation_id 
        ORDER BY created_at
      ) AS created_at_lag,
      *
    FROM conversation_details
  )
  SELECT
    cd.conversation_id,
    MAX(c.closed_at) AS resolved_at,
    BOOL_AND(c.is_closed) AS is_closed,
    CASE 
      WHEN MAX(c.handoff_by) = 'human' THEN 'human_take_over'
      WHEN MAX(c.handoff_by) = 'AI' THEN 'ai_handoff'
      WHEN MAX(c.handoff_by) IS NULL THEN 'ai-in-progress'
    END AS handoff,
    COUNT(DISTINCT cd.id)::integer AS messages_per_conversation,
    AVG(
      CASE 
        WHEN cd.sender_type IN ('human','ai') 
        THEN cd.created_at - cd.created_at_lag 
      END
    ) AS avg_response_time_blended,
    AVG(
      CASE 
        WHEN cd.sender_type = 'human' 
        THEN cd.created_at - cd.created_at_lag 
      END
    ) AS avg_human_response_time,
    AVG(
      CASE 
        WHEN cd.sender_type = 'ai' 
        THEN cd.created_at - cd.created_at_lag 
      END
    ) AS avg_ai_response_time,
    MAX(cd.created_at) - MIN(cd.created_at) AS total_resolution_time,
    max(c.sentiment)
  FROM cd
  LEFT JOIN conversations c ON c.id = cd.conversation_id
  WHERE c.agent_id = input_agent_id
    AND c.created_at BETWEEN from_date AND to_date
  GROUP BY cd.conversation_id;
END;
$$ LANGUAGE plpgsql;
