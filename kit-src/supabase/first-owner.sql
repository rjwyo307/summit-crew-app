-- Run AFTER creating the owner's login in Supabase > Authentication > Users > Add user:
--   Email:    <owner 10-digit cell>@<LOGIN_DOMAIN>     e.g. 3075551234@crew.yourcompany.com
--   Password: the owner's chosen password (6+ characters)
--   Tick "Auto confirm user".
-- Then fill in the three values below and run this.
insert into public.profiles (id, name, phone, role, sees_field_20s)
select id, 'OWNER NAME', '3075551234', 'management', true
from auth.users where email = '3075551234@crew.yourcompany.com';
