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
  sentiment text,
  created_at TIMESTAMPTZ
)
AS $$
BEGIN
  RETURN QUERY
  WITH cd AS (
    SELECT 
      LAG(conversation_details.created_at) OVER (
        PARTITION BY conversation_details.conversation_id 
        ORDER BY conversation_details.created_at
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
    max(c.sentiment),
    max(c.created_at)
  FROM cd
  LEFT JOIN conversations c ON c.id = cd.conversation_id
  WHERE c.agent_id = input_agent_id
    AND c.created_at BETWEEN from_date AND to_date
    AND c.channel != 'playground'
  GROUP BY cd.conversation_id;
END;
$$ LANGUAGE plpgsql;
