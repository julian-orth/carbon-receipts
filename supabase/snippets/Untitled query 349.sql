insert into private.admins (user_id)
select id from auth.users where email = 'julian.orth@icloud.com';stopp