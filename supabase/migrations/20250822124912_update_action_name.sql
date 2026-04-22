update public.external_action
set tools_needed = ARRAY['find_orders_by_customer','find_order_by_id']::text[]
where action_name = 'find order' and app_name = 'shopify';