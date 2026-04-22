CREATE OR REPLACE FUNCTION time_in_status (
  p_user_id varchar,
  p_from_date DATE,
  p_to_date DATE
)
RETURNS TABLE (
  status varchar,
  time_in_status interval
)
LANGUAGE sql
AS $$
with main as (
  select 
    coalesce(lead(created_at) over(partition by user_id),current_timestamp) - created_at time_in_status,
    status
  from user_status_log
  where user_id::varchar = p_user_id
  and status != 'offline'
  and date(created_at) between p_from_date and p_to_date
)
select
  status,
  sum(time_in_status)
from main
group by status;
$$;

CREATE OR REPLACE FUNCTION get_capacity (
  p_organization_id varchar,
  p_from_date DATE,
  p_to_date DATE
)
RETURNS TABLE (
  period timestamp,
  total_capacity int,
  total_capacity_available int
)
LANGUAGE sql
AS $$
  select
    cl.created_at,
    (metadata -> 'totalCapacity')::int total_capacity,
    (metadata -> 'totalCapacityAvailable')::int total_capacity_available
  from conversation_log cl
  join conversations c on cl.conversation_id = c.id
  where event_type = 'queued'
  and organization_id::varchar = p_organization_id
  and date(cl.created_at) between p_from_date and p_to_date;
$$;

CREATE OR REPLACE FUNCTION queued_per_period (
  p_organization_id varchar,
  p_from_date DATE,
  p_to_date DATE,
  p_period varchar
)
RETURNS TABLE (
  period timestamp,
  conversations int
)
LANGUAGE sql
AS $$
  select
    date_trunc(p_period,cl.created_at),
    count(distinct conversation_id)
  from conversation_log cl
  join conversations c on c.id = cl.conversation_id
  where organization_id::varchar = p_organization_id
  and date(cl.created_at) between p_from_date and p_to_date
  and event_type = 'queued'
  group by date_trunc(p_period,cl.created_at)
$$;


CREATE OR REPLACE FUNCTION rejections_per_period (
  p_organization_id varchar,
  p_from_date DATE,
  p_to_date DATE,
  p_period varchar
)
RETURNS TABLE (
  period timestamp,
  conversations int
)
LANGUAGE sql
AS $$
  select
    date_trunc(p_period,cl.created_at),
    count(distinct conversation_id)
  from conversation_log cl
  join conversations c on cl.conversation_id = c.id 
  where event_type = 'offered_expired'
  and date(cl.created_at) between p_from_date and p_to_date
  and organization_id::varchar = p_organization_id
  group by date_trunc(p_period,cl.created_at)
$$;


CREATE OR REPLACE FUNCTION get_avg_time_in_queue(
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_organization_id uuid,
  p_period varchar
)
RETURNS TABLE (
  period timestamp,
  avg_time_in_queue interval
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH main AS (
    SELECT
      date_trunc(p_period,
        max(cl.created_at) FILTER (WHERE event_type = 'created')
      ) AS created_period,
      max(cl.created_at) FILTER (WHERE event_type = 'picked')
      - max(cl.created_at) FILTER (WHERE event_type = 'queued')
        AS queue_time
    FROM conversation_log cl
    LEFT JOIN conversations c ON c.id = cl.conversation_id
    WHERE c.organization_id = p_organization_id
      AND cl.created_at BETWEEN p_start_time AND p_end_time
    GROUP BY cl.conversation_id
    HAVING max(cl.created_at) FILTER (WHERE event_type = 'picked') IS NOT NULL
  ),
  series AS (
    SELECT generate_series(
      date_trunc(p_period, MIN(created_period)),
      date_trunc(p_period, MAX(created_period)),
      CASE p_period
        WHEN 'minute' THEN interval '1 minute'
        WHEN 'hour' THEN interval '1 hour'
        WHEN 'day' THEN interval '1 day'
        WHEN 'month' THEN interval '1 month'
        WHEN 'year' THEN interval '1 year'
        ELSE interval '1 hour'
      END
    ):: timestamp AS bucket
    FROM main
  )
  SELECT
    s.bucket AS period,
    COALESCE(t.avg_time_in_queue, interval '0 seconds') AS avg_time_in_queue
  FROM series s
  LEFT JOIN (
    SELECT
      created_period,
      AVG(queue_time) AS avg_time_in_queue
    FROM main
    GROUP BY created_period
  ) t
  ON t.created_period = s.bucket
  ORDER BY s.bucket;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_agent_conversation_stats(
  p_organization_id uuid,
  p_start_time timestamptz,
  p_end_time timestamptz
)
RETURNS TABLE (
  user_id uuid,
  name text,
  total_offered bigint,
  total_expired bigint,
  total_picked bigint
) AS $$
BEGIN
  RETURN QUERY
    SELECT
        cl.to_user_id AS user_id,
        u.full_name as name,
        COUNT(*) FILTER (WHERE cl.event_type = 'offered') AS total_offered,
        COUNT(*) FILTER (WHERE cl.event_type = 'offered_expired') AS total_expired,
        COUNT(*) FILTER (WHERE cl.event_type = 'picked') AS total_picked
    FROM conversation_log cl
    INNER JOIN conversations c ON c.id = cl.conversation_id
    INNER JOIN users u on CAST(u.user_id as uuid) = cl.to_user_id
    WHERE c.organization_id = p_organization_id
      AND cl.created_at BETWEEN p_start_time AND p_end_time
      AND u.role not in ('admin','owner')
    GROUP BY cl.to_user_id, u.full_name
    ORDER BY cl.to_user_id;
END;
$$ LANGUAGE plpgsql STABLE;


CREATE OR REPLACE FUNCTION chats_resolved (
  p_user_id varchar,
  p_from_date DATE,
  p_to_date DATE
)
RETURNS TABLE (
  resolved float
)
LANGUAGE sql
AS $$
select count(id) from conversations
where status = 'human'
and is_closed = true
and handed_off_to::varchar = p_user_id
and date(created_at) between p_from_date and p_to_date
$$;

CREATE OR REPLACE FUNCTION response_time_per_message_human (
  p_user_id varchar,
  p_from_date DATE,
  p_to_date DATE,
  p_channel varchar
)
RETURNS TABLE (
  conversation_id varchar,
  ai_time timestamp,
  user_time timestamp,
  response_seconds float,

  ai_message text,
  user_message text
)
LANGUAGE sql
AS $$
WITH ai_messages AS MATERIALIZED (
  SELECT
    c.id conversation_id,
    cd.message,
    cd.sender_type,
    cd.created_at
  FROM conversation_details cd
  join conversations c on cd.conversation_id = c.id
  WHERE (p_channel IS NULL OR channel = p_channel)
    AND c.channel != 'playground'
    AND c.handed_off_to::varchar = p_user_id
    AND c.is_closed = TRUE
    AND sender_type = 'human'
    AND date(c.created_at) BETWEEN p_from_date AND p_to_date
), user_messages AS MATERIALIZED (
  SELECT
    c.id conversation_id,
    cd.message,
    cd.sender_type,
    cd.created_at
  FROM conversation_details cd
  join conversations c on cd.conversation_id = c.id
  WHERE (p_channel IS NULL OR channel = p_channel)
    AND c.channel != 'playground'
    AND c.is_closed = TRUE
    AND date(c.created_at) BETWEEN p_from_date AND p_to_date
    AND sender_type = 'user'
    AND c.handed_off_to::varchar = p_user_id
    and  cd.created_at > c.handoff_at
)
SELECT
  a.conversation_id,
  a.created_at AS human_time,
  u.created_at AS user_time,
  EXTRACT(EPOCH FROM (a.created_at - u.created_at)) AS response_seconds,
  a.message ai_message,
  u.message user_message
FROM ai_messages a
left join lateral (
  select * 
  from user_messages um
  where um.conversation_id = a.conversation_id
  and um.created_at < a.created_at
  and not exists (
    select 
      1
    from ai_messages a2
    where a2.conversation_id = a.conversation_id 
    and a2.created_at > um.created_at
    and a2.created_at < a.created_at
  )
  order by created_at asc
  limit 1
) u on true
where u.created_at is not null;
$$;


CREATE OR REPLACE FUNCTION resolution_time_human (
  p_user_id varchar,
  p_from_date date,
  p_to_date date
)
RETURNS TABLE (
  resolution_time float
)
LANGUAGE sql
AS $$
select 
  extract(epoch from avg(resolution_time))
from (
  select
    conversation_id,
    max(cl.created_at) filter(where event_type = 'closed') - max(cl.created_at) filter(where event_type = 'picked' )resolution_time
  from conversation_log cl
  left join conversations c on c.id = cl.conversation_id
  where handed_off_to::varchar = p_user_id
  and date(c.created_at) between p_from_date and p_to_date
  group by conversation_id
  ) sub
$$;

CREATE OR REPLACE FUNCTION get_total_avg_time_in_queue(
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_organization_id uuid
)
RETURNS double precision
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN (
    WITH main AS (
      SELECT
        max(cl.created_at) FILTER (WHERE event_type = 'picked')
        - max(cl.created_at) FILTER (WHERE event_type = 'queued')
          AS queued
      FROM conversation_log cl
      LEFT JOIN conversations c ON c.id = cl.conversation_id
      WHERE c.organization_id = p_organization_id
        AND cl.created_at BETWEEN p_start_time AND p_end_time
      GROUP BY cl.conversation_id
      HAVING max(cl.created_at) FILTER (WHERE event_type = 'picked') IS NOT NULL
    )
    SELECT EXTRACT(EPOCH FROM avg(queued)) AS avg_time_in_seconds
    FROM main
  );
END;
$$;


CREATE OR REPLACE FUNCTION public.get_avg_handling_time(
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_organization_id uuid
)
RETURNS double precision
LANGUAGE plpgsql
AS $$
DECLARE
  v_avg_time double precision;
BEGIN
  SELECT
    EXTRACT(EPOCH FROM avg(c.closed_at - c.handoff_at))
  INTO v_avg_time
  FROM conversations c
  WHERE c.organization_id = p_organization_id
    AND c.is_closed = true
    AND c.closed_at IS NOT NULL
    AND c.handoff_at IS NOT NULL
    AND c.channel != 'playground'
    AND c.created_at BETWEEN p_start_time AND p_end_time;

  RETURN v_avg_time;
END;
$$;


CREATE OR REPLACE FUNCTION avg_response_time_per_org(
  p_organization_id uuid,
  p_from_date timestamptz,
  p_to_date timestamptz,
  p_channel varchar DEFAULT NULL
)
RETURNS float
LANGUAGE sql
AS $$
WITH ai_messages AS MATERIALIZED (
  SELECT
    c.id conversation_id,
    cd.message,
    cd.sender_type,
    cd.created_at
  FROM conversation_details cd
  JOIN conversations c ON cd.conversation_id = c.id
  WHERE c.organization_id = p_organization_id
    AND (p_channel IS NULL OR c.channel = p_channel)
    AND c.channel != 'playground'
    AND c.is_closed = TRUE
    AND sender_type = 'human'
    AND cd.created_at BETWEEN p_from_date AND p_to_date
),
user_messages AS MATERIALIZED (
  SELECT
    c.id conversation_id,
    cd.message,
    cd.sender_type,
    cd.created_at
  FROM conversation_details cd
  JOIN conversations c ON cd.conversation_id = c.id
  WHERE c.organization_id = p_organization_id
    AND (p_channel IS NULL OR c.channel = p_channel)
    AND c.channel != 'playground'
    AND c.is_closed = TRUE
    AND sender_type = 'user'
    AND cd.created_at BETWEEN p_from_date AND p_to_date
    AND cd.created_at > c.handoff_at
)
SELECT
  AVG(EXTRACT(EPOCH FROM (a.created_at - u.created_at))) AS avg_response_seconds
FROM ai_messages a
LEFT JOIN LATERAL (
  SELECT *
  FROM user_messages um
  WHERE um.conversation_id = a.conversation_id
    AND um.created_at < a.created_at
    AND NOT EXISTS (
      SELECT 1
      FROM ai_messages a2
      WHERE a2.conversation_id = a.conversation_id
      AND a2.created_at > um.created_at
      AND a2.created_at < a.created_at
    )
  ORDER BY created_at ASC
  LIMIT 1
) u ON TRUE
WHERE u.created_at IS NOT NULL;
$$;

CREATE OR REPLACE FUNCTION avg_response_time_per_human(
  p_user_id varchar,
  p_from_date DATE,
  p_to_date DATE
)
RETURNS TABLE (
  response_time double precision
)
LANGUAGE sql
AS $$
  SELECT AVG(response_seconds)
  FROM response_time_per_message_human(
    p_user_id,
    p_from_date,
    p_to_date,
    null
  );
$$;