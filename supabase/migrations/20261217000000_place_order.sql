begin;

-- Keep the kitchen's INSERT event complete, including the final total.
create or replace function public.place_order_v2(p_slug text, p_table text, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  restaurant uuid;
  session_key uuid;
  order_key uuid;
  line_key uuid;
  product public.products%rowtype;
  item jsonb;
  choice jsonb;
  options jsonb;
  option_price numeric;
  unit_price numeric;
  amount numeric := 0;
  qty integer;
  mods jsonb;
  lines jsonb := '[]';
begin
  if nullif(trim(p_table), '') is null or jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 100 then
    raise invalid_parameter_value;
  end if;
  select id into restaurant from restaurants where slug = p_slug;
  if not found then raise invalid_parameter_value; end if;

  for item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item->'qty') is distinct from 'number'
       or (item->>'qty') !~ '^[1-9][0-9]{0,2}$'
       or (item ? 'note' and jsonb_typeof(item->'note') not in ('string','null'))
       or jsonb_typeof(coalesce(item->'modifiers','[]')) <> 'array' then
      raise invalid_parameter_value;
    end if;
    qty := (item->>'qty')::integer;
    select * into product from products
      where id = (item->>'productId')::uuid and restaurant_id = restaurant and is_active
      for share;
    if not found or product.price < 0 then raise invalid_parameter_value; end if;

    unit_price := product.price;
    mods := '[]';
    for choice in select value from jsonb_array_elements(item->'modifiers') loop
      options := case choice->>'type'
        when 'extra' then product.extras when 'remove' then product.excludes end;
      if options is null or jsonb_typeof(choice->'label') is distinct from 'string'
         or trim(choice->>'label') = '' or mods @> jsonb_build_array(
           jsonb_build_object('label',choice->>'label','type',choice->>'type')) then
        raise invalid_parameter_value;
      end if;
      -- Same legacy strings and last-label-wins rule as the menu.
      select coalesce((opt->>'price')::numeric,0) into option_price
        from jsonb_array_elements(options) with ordinality as entries(opt,pos)
        where trim(case jsonb_typeof(opt) when 'string' then opt #>> '{}'
                        when 'object' then opt->>'label' end) = choice->>'label'
        order by pos desc limit 1;
      if not found or option_price < 0 or option_price <> round(option_price,2)
         or option_price::text in ('NaN','Infinity') then raise invalid_parameter_value; end if;
      unit_price := unit_price + option_price;
      mods := mods || jsonb_build_object('label',choice->>'label','type',choice->>'type','price',option_price);
    end loop;
    amount := amount + unit_price * qty;
    lines := lines || jsonb_build_object('product_id',product.id,'quantity',qty,
      'note',item->>'note','price',unit_price,'mods',mods);
  end loop;

  insert into table_sessions(restaurant_id,table_number,status)
    values (restaurant,trim(p_table),'open')
    on conflict (restaurant_id,table_number) where status = 'open'
    do update set table_number = excluded.table_number returning id into session_key;
  insert into orders(restaurant_id,table_number,status,total,session_id)
    values (restaurant,trim(p_table),'enviado',amount,session_key) returning id into order_key;
  for item in select value from jsonb_array_elements(lines) loop
    insert into order_items(order_id,product_id,quantity,note,price)
      values (order_key,(item->>'product_id')::uuid,(item->>'quantity')::integer,
              item->>'note',(item->>'price')::numeric) returning id into line_key;
    insert into order_item_modifiers(order_item_id,label,type,price)
      select line_key,m->>'label',m->>'type',(m->>'price')::numeric
      from jsonb_array_elements(item->'mods') m;
  end loop;
  return order_key;
end;
$$;

revoke all on function public.place_order_v2(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.place_order_v2(text,text,jsonb) to service_role;

-- Only the server writes new orders. Existing staff read/update permissions remain.
revoke insert on public.orders, public.order_items, public.order_item_modifiers
  from public, anon, authenticated;
commit;
