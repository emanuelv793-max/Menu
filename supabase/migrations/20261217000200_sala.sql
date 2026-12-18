begin;
alter table public.orders add column if not exists soon boolean not null default false,
  add column if not exists ready_at timestamptz;

-- Capture kitchen transitions at the server, independently of the tablets' clocks.
create or replace function public.domus_order_times()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.status <> 'preparando' then new.soon := false; end if;
  if new.status = 'listo' then
    new.ready_at := case when old.status = 'listo' then old.ready_at else now() end;
  elsif new.status <> 'entregado' then
    new.ready_at := null;
  end if;
  if new.status='entregado' and old.status <> 'entregado' then
    new.served_at := now();
  elsif new.status <> 'entregado' then
    new.served_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists domus_order_times on public.orders;
create trigger domus_order_times before update of status,soon on public.orders
  for each row execute function public.domus_order_times();
commit;
