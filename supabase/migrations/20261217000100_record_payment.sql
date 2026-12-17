begin;

-- Serialize payments with each other and with the session upsert in place_order_v2.
create or replace function public.record_payment_v2(
  p_session uuid, p_restaurant uuid, p_method text, p_amount numeric, p_expected numeric
) returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  balance numeric;
begin
  if not coalesce(public.is_staff(), false) then raise insufficient_privilege; end if;
  perform 1 from table_sessions where id=p_session and restaurant_id=p_restaurant
    and status='open' for update;
  if not found then raise invalid_parameter_value; end if;

  select coalesce(sum(i.price*i.quantity),0) into balance
    from orders o join order_items i on i.order_id=o.id
    where o.session_id=p_session and o.restaurant_id=p_restaurant;
  balance := balance - (select coalesce(sum(amount_total),0) from payments where session_id=p_session);
  if p_expected is distinct from balance or p_amount is null or p_amount <= 0
     or p_amount > balance or p_amount <> round(p_amount,2) then
    raise invalid_parameter_value;
  end if;

  insert into payments(restaurant_id,session_id,method,amount_total,created_by)
    values (p_restaurant,p_session,p_method,p_amount,auth.uid());
  if p_amount=balance then
    update table_sessions set status='closed',closed_by=auth.uid(),closed_at=now() where id=p_session;
    update orders set is_paid=true where session_id=p_session;
  end if;
  return p_amount=balance;
end;
$$;
revoke all on function public.record_payment_v2(uuid,uuid,text,numeric,numeric) from public, anon;
grant execute on function public.record_payment_v2(uuid,uuid,text,numeric,numeric) to authenticated;
commit;
