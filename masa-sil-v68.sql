-- Beta Playstation V68: Masayı güvenli şekilde silme (pasife alma) fonksiyonu.
-- Supabase Dashboard > SQL Editor bölümünde bir kez çalıştırın.
-- Açık hesabı olan masa silinemez; geçmiş raporlar ve tahsilat kayıtları korunur.

create or replace function public.cafe_delete_table_v68(p_table_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_table_id uuid;
begin
  if not exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  ) then
    raise exception 'Yetkisiz işlem: sadece yöneticiler masa silebilir.';
  end if;

  if p_table_id is null then
    raise exception 'Geçersiz masa kimliği.';
  end if;

  select id into v_table_id
  from public.cafe_tables
  where id = p_table_id
  for update;

  if not found then
    raise exception 'Masa bulunamadı.';
  end if;

  if exists (
    select 1 from public.cafe_sessions
    where table_id = p_table_id and ended_at is null
  ) then
    raise exception 'Bu masada açık hesap var. Silmeden önce hesabı kapatmalısınız.';
  end if;

  update public.cafe_tables
  set active = false
  where id = p_table_id;

  return p_table_id;
end;
$$;

revoke all on function public.cafe_delete_table_v68(uuid) from public;
grant execute on function public.cafe_delete_table_v68(uuid) to authenticated;
