import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const sql = (path) => readFileSync("supabase/" + path, "utf8").trimStart();

test("Domus · pedidos en PostgreSQL local", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "create role anon; create role authenticated; create role service_role; create publication supabase_realtime;",
  );
  await db.exec(sql("schema.sql").split("-- Payments")[0]);
  await db.exec(sql("migrations/20260203_add_cashier.sql").split("-- RLS")[0]);
  await db.exec("grant insert on orders, order_items, order_item_modifiers to anon, authenticated");
  await db.exec(sql("migrations/20261217000000_place_order.sql"));
  await db.exec(`
    insert into restaurants(name,slug) values ('A','a'),('B','b');
    insert into products(restaurant_id,name,price,extras,excludes,is_active)
      select id,slug,4.10,'[{"label":"Queso","price":"0.20"}]','["Sal"]',true from restaurants;
    insert into products(restaurant_id,name,price,is_active)
      select id,'off',1,false from restaurants where slug='a';
  `);
  const ids = Object.fromEntries(
    (await db.query("select name,id from products")).rows.map((p) => [p.name, p.id]),
  );
  const extra = { label: "Queso", type: "extra", price: -10 };
  const line = { productId: ids.a, qty: 2, modifiers: [extra, { label: "Sal", type: "remove" }] };
  const send = (items, table = "1") =>
    db.query("select place_order_v2('a',$1,$2)", [table, JSON.stringify(items)]);
  const count = async (name) => (await db.query("select count(*)::int as n from " + name)).rows[0].n;

  await t.test("solo el servidor puede registrar pedidos", async () => {
    for (const role of ["anon", "authenticated", "service_role"]) {
      const result = await db.query(
        `
        select has_function_privilege($1,'place_order_v2(text,text,jsonb)','execute') as rpc,
               has_table_privilege($1,'orders','insert') as direct,
               has_table_privilege($1,'order_items','insert') as lines,
               has_table_privilege($1,'order_item_modifiers','insert') as mods
      `,
        [role],
      );
      const rights = result.rows[0];
      assert.equal(rights.rpc, role === "service_role");
      if (role !== "service_role") assert.deepEqual(Object.values(rights), [false, false, false, false]);
    }
  });

  await t.test("calcula el precio del catálogo y conserva la línea de cada cambio", async () => {
    await send([line, { productId: ids.a, qty: 1, note: "Otro" }]);
    assert.equal((await db.query("select total::text as total from orders")).rows[0].total, "12.70");
    assert.equal(await count("order_item_modifiers"), 2);
    assert.equal(
      (
        await db.query(
          "select count(*)::int as n from order_items i join order_item_modifiers m on m.order_item_id=i.id where i.quantity=2",
        )
      ).rows[0].n,
      2,
    );
    await send([line]);
    assert.equal(await count("table_sessions"), 1);
  });

  for (const [name, change] of Object.entries({
    "otro restaurante": { productId: ids.b },
    "producto inactivo": { productId: ids.off },
    "producto inexistente": { productId: "00000000-0000-0000-0000-000000000000" },
    "cantidad negativa": { qty: -1 },
    "cantidad fraccionaria": { qty: 1.5 },
    "opción repetida": { modifiers: [extra, extra] },
    "opción desconocida": { modifiers: [{ ...extra, label: "Otra" }] },
    "tipo incorrecto": { modifiers: [{ ...extra, type: "remove" }] },
  })) {
    await t.test("rechaza " + name, async () => {
      await assert.rejects(send([line, { ...line, ...change }]), { code: "22023" });
      assert.equal(await count("orders"), 2);
    });
  }

  await t.test("un error al guardar cambios revierte también mesa, pedido y platos", async () => {
    await db.exec("alter table order_item_modifiers add constraint simulate_failure check (false) not valid");
    await assert.rejects(send([line], "2"), { code: "23514" });
    assert.equal(await count("orders"), 2);
    assert.equal(await count("order_items"), 3);
    assert.equal(await count("table_sessions"), 1);
  });
});

test("Caja · saldo exacto, repetición y cierre", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon; create role authenticated; create publication supabase_realtime;
    create schema auth;
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create function public.is_staff() returns boolean language sql as 'select true';
  `);
  await db.exec(sql("schema.sql").split("-- Payments")[0]);
  await db.exec(sql("migrations/20260203_add_cashier.sql").split("-- RLS")[0]);
  await db.exec(sql("migrations/20261217000100_record_payment.sql"));
  await db.exec(`
    insert into restaurants(name,slug) values ('A','a');
    insert into table_sessions(restaurant_id,table_number) select id,'4' from restaurants;
    insert into orders(restaurant_id,session_id,table_number,total) select restaurant_id,id,'4',12 from table_sessions;
    insert into order_items(order_id,quantity,price) select id,2,6 from orders;
  `);
  const pay = async (value, expected) =>
    (
      await db.query(
        "select record_payment_v2(id,restaurant_id,'cash',$1,$2) as closed from table_sessions",
        [value, expected],
      )
    ).rows[0].closed;
  assert.equal(await pay(11.99, 12), false);
  await assert.rejects(pay(11.99, 12), { code: "22023" });
  await assert.rejects(pay(0.02, 0.01), { code: "22023" });
  assert.equal(await pay(0.01, 0.01), true);
  await assert.rejects(pay(0.01, 0.01), { code: "22023" });
  assert.equal((await db.query("select count(*)::int as n from payments")).rows[0].n, 2);
  assert.equal((await db.query("select is_paid from orders")).rows[0].is_paid, true);
});
