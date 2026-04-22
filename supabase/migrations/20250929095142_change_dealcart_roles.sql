UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
    raw_user_meta_data,
    '{role}',
    '"agent"',
    true
)
WHERE raw_user_meta_data->>'organization_id' = '861d421b-838f-4983-8906-14963fc5bae3'
  AND raw_user_meta_data->>'role' = 'member';

update users set role = 'agent' where organization_id = '861d421b-838f-4983-8906-14963fc5bae3' and role = 'member'