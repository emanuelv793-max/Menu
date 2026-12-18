"use client";
import { useState, useSyncExternalStore } from "react";
import Owner from "./Owner";
import "./owner.css";
import Link from "next/link";
import Menu from "../_menu/Menu";
import Sala from "../admin/_components/Sala";
import Kitchen, { type Ticket } from "../admin/_components/Kitchen";
import type { Product } from "../_menu/catalog";

const restaurant = { id: "sample", name: "Trattoria Oliva", slug: "sample", logo_url: null };
const products: Product[] = [
  ["pizza", "Pizza della casa", "Mozzarella, tomate asado y pepperoni", 14.5, "Pizzas"],
  ["pasta", "Farfalle al pesto", "Albahaca, parmesano y tomates cherry", 12, "Pasta"],
  ["salad", "Ensalada de la huerta", "Aguacate, rábanos, col lombarda y garbanzos", 9.5, "Entrantes"],
  ["burger", "Hamburguesa Oliva", "Doble carne, cheddar, tomate y pepinillos", 15, "Principales"],
  ["table", "Pollo a la brasa", "Pechuga marinada, hierbas frescas y ensalada", 16.5, "Principales"],
  ["cake", "Tarta de chocolate", "Bizcocho de cacao y crema de chocolate negro", 6, "Postres"],
].map(([id, name, description, price, category]) => ({
  id: String(id),
  restaurant_id: "sample",
  name: String(name),
  description: String(description),
  price: Number(price),
  category: String(category),
  image_url: "/sample/" + id + ".webp",
  extras: id === "cake" ? ["Nata"] : [{ label: "Parmesano", price: 1.5 }],
  excludes: id === "pizza" ? ["Pepperoni"] : id === "burger" ? ["Pepinillos", "Tomate"] : [],
}));

function initial(): Ticket[] {
  return products.slice(0, 4).map((p, i) => ({
    id: p.id,
    table_number: ["4", "9", "2", "6"][i],
    status: i === 0 ? "listo" : i === 1 ? "preparando" : "enviado",
    soon: i === 1,
    ready_at: i === 0 ? new Date(Date.now() - 120000).toISOString() : null,
    total: p.price * ((i % 2) + 1),
    created_at: new Date(Date.now() - [18, 12, 6, 2][i] * 60000).toISOString(),
    order_items: [
      {
        id: p.id,
        quantity: (i % 2) + 1,
        products: { name: p.name },
        note: i === 1 ? "Salsa aparte" : "",
        order_item_modifiers: i === 3 ? [{ type: "remove", label: "Tomate" }] : [],
      },
    ],
  }));
}
// Use the browser clock and saved cart only after hydration.
const subscribe = () => () => {};
type Props = { start: string; table: string };
export default function Demo(props: Props) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? <Simulation {...props} /> : <main className="notice">Cargando la demo…</main>;
}

function Simulation({ start, table }: Props) {
  const [account, setAccount] = useState<string>();
  const [board, view] = useState(start);
  const [orders, change] = useState(initial);
  const [catalog, edit] = useState(products);
  const [paid, pay] = useState<string[]>([]);
  const [sync, setSync] = useState(Date.now);
  const [selectedTable, selectTable] = useState(table);
  function open(next: string) {
    setAccount(undefined);
    view(next);
    window.scrollTo(0, 0);
  }
  const Board = board === "sala" ? Sala : Kitchen;
  return (
    <div className="demo">
      <nav className="demo-nav" aria-label="Modo de prueba">
        <Link href="/">← Domus</Link>
        <span>Demo · Sin pedidos reales</span>
        {Object.entries({ menu: "Carta", kitchen: "Cocina", sala: "Sala", owner: "Dueño" }).map(
          ([id, label]) => (
            <button key={id} aria-pressed={board === id} onClick={() => open(id)}>
              {label}
            </button>
          ),
        )}
      </nav>
      {board === "owner" ? (
        <Owner
          account={account}
          orders={orders}
          products={catalog}
          edit={edit}
          paid={paid}
          pay={pay}
          open={open}
          chooseTable={(number) => {
            selectTable(number);
            open("menu");
          }}
        />
      ) : board === "kitchen" || board === "sala" ? (
        <Board
          checkout={(table?: string) => {
            open("owner");
            setAccount(table ?? "");
          }}
          orders={orders}
          sync={sync}
          update={async (o, status, soon = false) => {
            change((prev) =>
              prev.map((t) =>
                t.id === o.id
                  ? {
                      ...t,
                      status,
                      soon,
                      ready_at: status === "listo" ? new Date().toISOString() : null,
                      served_at: status === "entregado" ? new Date().toISOString() : null,
                    }
                  : t,
              ),
            );
            setSync(Date.now());
          }}
        />
      ) : (
        <Menu
          storageKey="__demo_oliva"
          table={selectedTable}
          restaurant={restaurant}
          products={catalog.filter((p) => p.is_active !== false)}
          simulate={(lines, table) => {
            const now = new Date();
            selectTable(table);
            change((prev) => [
              ...prev,
              {
                id: String(+now),
                table_number: table,
                status: "enviado",
                created_at: now.toISOString(),
                total: lines.reduce((s, l) => s + l.subtotal, 0),
                order_items: lines.map((l) => ({
                  id: l.id,
                  quantity: l.qty,
                  products: { name: l.name },
                  note: l.note,
                  order_item_modifiers: l.modifiers,
                })),
              },
            ]);
            setSync(+now);
          }}
        />
      )}
    </div>
  );
}
