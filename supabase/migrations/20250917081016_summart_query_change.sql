select 
    a.id,
    max(a.name) name,
    max(a.created_at) created_at,
    max(a.user_id::text) user_id,
    sum(case when c.channel != 'playground' then 1 else 0 end) conversation_count_total,
    sum(case when c.channel = 'playground' then 1 else 0 end) conversation_count_playground,
    sum(case when c.is_closed = false and c.channel != 'playground' then 1 else 0 end) conversation_open_count,
    sum(case when c.is_closed = false and c.channel != 'playground' and c.status = 'human' then 1 else 0 end) human_open_conversations,
    case 
        when
            count(distinct wba.id) = 0 
        then false else true 
    end has_whatsapp,
    case 
        when
            count(distinct ia.id) = 0 
        then false else true 
    end has_instagram,
    case 
        when
            count(distinct ma.id) = 0 
        then false else true 
    end has_messenger,
    (
        select array_agg(apps) from integration where integration.agent_id = a.id::text
    ) integrations,
    '' description,
    a.organization_id
from conversations c
right outer join agents a on c.agent_id = a.id 
left join whatsapp_business_accounts wba on wba.agent_id = a.id
left join instagram_accounts ia on ia.agent_id::uuid = a.id
left join messenger_accounts ma on ma.agent_id::uuid = a.id
group by a.id
order by created_at desc;