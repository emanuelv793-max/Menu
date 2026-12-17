"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Plus, Search, ShoppingBag, Trash2, Utensils } from "lucide-react";
import { loadCart, loadTable, saveCart, saveTable, type CartLine } from "@/lib/cart";
import { euro, priceLine, searchKey, type Product, type Restaurant, type PricedLine } from "./catalog";
import { Dish, Photo, Stepper } from "./Dish";
import Sheet from "./Sheet";
import Brand from "../_components/Brand";

type Props = {
  restaurant: Restaurant;
  products: Product[];
  storageKey: string;
  table: string;
  simulate?: (lines: PricedLine[], table: string) => void;
};
type Panel = "bag" | "review" | "table" | "done" | null;

export default function Menu({ restaurant, products, storageKey, table, simulate }: Props) {
  const [cart, setCart] = useState(() => {
    const saved = loadCart(storageKey);
    return { ...saved, table: table || loadTable(storageKey) || saved.table || (simulate ? "8" : "") };
  });
  const [panel, show] = useState<Panel>(null);
  const [editing, edit] = useState<{ product: Product; line?: CartLine }>();
  const [category, choose] = useState("");
  const [query, search] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, report] = useState("");
  useEffect(() => {
    saveCart(storageKey, cart);
    saveTable(storageKey, cart.table);
  }, [cart, storageKey]);

  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = cart.lines.flatMap((line) => {
    const p = byId.get(line.productId);
    return p ? [priceLine(p, line)] : [];
  });
  const missing = cart.lines.filter((l) => !byId.has(l.productId));
  const total = euro(lines.reduce((sum, l) => sum + l.subtotal, 0));
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const categories = Array.from(new Set(products.map((p) => p.category || "Otros")));
  const visible = products.filter(
    (p) =>
      (!category || (p.category || "Otros") === category) &&
      searchKey([p.name, p.description, p.category].join(" ")).includes(searchKey(query)),
  );
  const change = (lines: CartLine[]) => {
    setCart({ ...cart, lines });
    report("");
  };
  const remove = (id: string) => change(cart.lines.filter((l) => l.id !== id));
  const tableInput = (
    <label>
      Número de mesa
      <input
        className="input"
        placeholder="Ej. 12"
        value={cart.table}
        onChange={(e) => setCart({ ...cart, table: e.target.value })}
      />
    </label>
  );

  async function send() {
    if (busy || !cart.table.trim() || !lines.length) return;
    setBusy(true);
    report("");
    try {
      if (simulate) simulate(lines, cart.table.trim());
      else {
        const response = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantSlug: restaurant.slug,
            table: cart.table.trim(),
            items: lines.map(({ productId, qty, note, modifiers }) => ({
              productId,
              qty,
              note,
              modifiers: modifiers.map(({ label, type }) => ({ label, type })),
            })),
          }),
        });
        const result = await response.json();
        if (response.status !== 201 || !result?.orderId)
          throw Error(result?.message || "No se pudo confirmar el pedido.");
      }
      change([]);
      show("done");
    } catch (e) {
      report(
        e instanceof Error && !(e instanceof TypeError)
          ? e.message
          : "Comprueba el pedido con el personal antes de repetirlo.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="menu-page">
      <header className="menu-header">
        <Brand />
        <button className="pill" onClick={() => show("table")}>
          <Utensils size={16} /> {cart.table ? "Mesa " + cart.table : "Elegir mesa"} <ChevronDown size={16} />
        </button>
      </header>
      <div
        className="menu-cover"
        style={
          simulate
            ? { backgroundImage: "linear-gradient(90deg,#10251be6,transparent),url(/sample/room.webp)" }
            : undefined
        }
      >
        <small>La carta</small>
        <h1>{restaurant.name}</h1>
      </div>
      <div className="menu-tools">
        <label className="searchbox">
          <Search size={19} />
          <input
            type="search"
            aria-label="Buscar en la carta"
            placeholder="Buscar un plato o ingrediente"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <nav aria-label="Categorías">
          {["", ...categories].map((c) => (
            <button
              key={c}
              aria-pressed={category === c}
              onClick={() => {
                choose(c);
                document.querySelector(".menu-tools")?.scrollIntoView();
              }}
            >
              {c || "Todo"}
            </button>
          ))}
        </nav>
      </div>
      <div className="row">
        <h2>{category || "Toda la carta"}</h2>
        <span className="status-text">
          {visible.length} {visible.length === 1 ? "plato" : "platos"}
        </span>
      </div>
      <section className="dish-grid">
        {visible.map((p) => (
          <button className="dish" key={p.id} onClick={() => edit({ product: p })}>
            <Photo product={p} />
            <span className="dish-info">
              <strong>{p.name}</strong>
              <span>{p.description}</span>
              <b>
                {euro(p.price)}
                <Plus size={20} />
              </b>
            </span>
          </button>
        ))}
      </section>
      {!visible.length && (
        <div className="empty">
          {products.length ? (
            <button
              className="btn btn-outline"
              onClick={() => {
                choose("");
                search("");
              }}
            >
              Sin resultados · Limpiar filtros
            </button>
          ) : (
            "Aún no hay platos disponibles."
          )}
        </div>
      )}
      {cart.lines.length > 0 && (
        <button className="basket btn btn-primary" onClick={() => show("bag")}>
          <ShoppingBag size={20} />
          Ver pedido ({count}) <b>{total}</b>
        </button>
      )}

      {editing ? (
        <Sheet title={editing.product.name} close={() => edit(undefined)}>
          <Dish
            product={editing.product}
            initial={editing.line}
            save={(line) => {
              change(
                editing.line ? cart.lines.map((l) => (l.id === line.id ? line : l)) : [...cart.lines, line],
              );
              edit(undefined);
            }}
          />
        </Sheet>
      ) : (
        panel && (
          <Sheet title="Tu pedido" busy={busy} close={() => show(null)}>
            <div className="sheet-body">
              {panel === "done" ? (
                <>
                  <CheckCircle2 size={44} />
                  <h2>{simulate ? "Pedido de prueba" : "Pedido enviado"}</h2>
                  <p>
                    Mesa {cart.table} ·{" "}
                    {simulate ? "Abre Cocina para seguir la preparación." : "Cocina ha recibido tu pedido."}
                  </p>
                  <button className="btn btn-primary" onClick={() => show(null)}>
                    Volver a la carta
                  </button>
                </>
              ) : panel === "table" ? (
                <>
                  <h2>Tu mesa</h2>
                  {tableInput}
                  <button
                    className="btn btn-primary"
                    disabled={!cart.table.trim()}
                    onClick={() => show(null)}
                  >
                    Guardar mesa
                  </button>
                </>
              ) : (
                <>
                  <h2>{panel === "bag" ? "Tu pedido" : "¿Enviar a cocina?"}</h2>
                  {panel === "bag" ? (
                    tableInput
                  ) : (
                    <p>
                      Mesa {cart.table} ·{" "}
                      {simulate ? "Simulación sin coste" : "Revisa los platos antes de enviar."}
                    </p>
                  )}
                  {missing.length > 0 && (
                    <button
                      className="btn btn-outline"
                      onClick={() => change(cart.lines.filter((l) => byId.has(l.productId)))}
                    >
                      Retirar platos que ya no están disponibles ({missing.length})
                    </button>
                  )}
                  {lines.map((l) => (
                    <div key={l.id} className="bag-line">
                      <div className="row">
                        <strong>
                          {l.qty} × {l.name}
                        </strong>
                        <b>{euro(l.subtotal)}</b>
                      </div>
                      {l.modifiers.map((m) => (
                        <div key={m.type + m.label}>
                          {m.type === "extra" ? "+" : "Sin"} {m.label}
                        </div>
                      ))}
                      {l.note && <p>{l.note}</p>}
                      {l.stale && <p role="alert">Han cambiado las opciones. Revisa este plato.</p>}
                      {panel === "bag" && (
                        <div className="row">
                          <button
                            onClick={() =>
                              edit({
                                product: byId.get(l.productId)!,
                                line: cart.lines.find((i) => i.id === l.id),
                              })
                            }
                          >
                            Editar
                          </button>
                          <Stepper
                            qty={l.qty}
                            change={(qty) =>
                              change(cart.lines.map((i) => (i.id === l.id ? { ...i, qty } : i)))
                            }
                          />
                          <button aria-label={"Eliminar " + l.name} onClick={() => remove(l.id)}>
                            <Trash2 size={18} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="row">
                    <strong>Total</strong>
                    <strong>{total}</strong>
                  </div>
                  {lines.length > 100 && <p role="alert">El máximo es de 100 líneas por pedido.</p>}
                  {error && (
                    <div className="toast error" role="alert">
                      {error}
                    </div>
                  )}
                  {panel === "review" ? (
                    <>
                      <button className="btn btn-primary" disabled={busy} onClick={send}>
                        {busy ? "Enviando…" : simulate ? "Simular pedido" : "Confirmar pedido"}
                      </button>
                      <button disabled={busy} onClick={() => show("bag")}>
                        Volver a editar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn btn-primary"
                        disabled={
                          lines.length > 100 ||
                          !lines.length ||
                          !cart.table.trim() ||
                          !!missing.length ||
                          lines.some((l) => l.stale)
                        }
                        onClick={() => show("review")}
                      >
                        Revisar pedido
                      </button>
                      <button onClick={() => show(null)}>Seguir eligiendo</button>
                    </>
                  )}
                </>
              )}
            </div>
          </Sheet>
        )
      )}
    </main>
  );
}
