"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock3, History, RefreshCw, Search, Wallet, Check, ConciergeBell } from "lucide-react";
import { Sound, TicketItems, type Props, type Ticket } from "./Kitchen";

function group(t: Ticket) {
  if (t.status === "entregado") return "served";
  if (t.status === "listo") return "ready";
  if (t.status === "preparando" && t.soon) return "soon";
  return "waiting";
}

const sections = [
  ["ready", "Listos para servir"],
  ["soon", "Próximos a salir"],
  ["waiting", "En cocina"],
  ["served", "Entregados"],
] as const;
const time = (s: string | number) =>
  new Date(s).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

export default function Sala({
  orders,
  sync,
  refresh,
  update,
  checkout,
}: Props & { checkout?: (table?: string) => void }) {
  const [query, search] = useState("");
  const [history, show] = useState(false);
  const [now, tick] = useState(Date.now);
  const [busy, lock] = useState<string[]>([]);
  const [error, report] = useState("");
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const ready = orders.filter((t) => group(t) === "ready").length;
  const visible = orders.filter((t) => t.table_number.toLowerCase().includes(query.trim().toLowerCase()));
  async function serve(o: Ticket) {
    report("");
    lock((prev) => [...prev, o.id]);
    try {
      await update(o, "entregado");
    } catch {
      report(
        "No se pudo confirmar la entrega de la mesa " + o.table_number + ". Actualiza antes de repetir.",
      );
    } finally {
      lock((prev) => prev.filter((id) => id !== o.id));
    }
  }
  return (
    <main className="container kitchen floor">
      <div className="row kitchen-head">
        <div>
          <small>Servicio de hoy</small>
          <h1>Sala</h1>
        </div>
        <div className="tools">
          <Sound waiting={ready > 0} />
          {refresh && (
            <button className="btn btn-outline" onClick={refresh} aria-label="Actualizar">
              <RefreshCw size={17} />
            </button>
          )}
          {checkout ? (
            <button className="btn btn-primary" onClick={() => checkout()}>
              <Wallet size={17} />
              Caja
            </button>
          ) : (
            <Link className="btn btn-primary" href="/admin/cashier">
              <Wallet size={17} />
              Caja
            </Link>
          )}
        </div>
      </div>
      <div className="row kitchen-tools">
        <label className="searchbox">
          <Search size={18} />
          <input
            aria-label="Buscar mesa"
            type="search"
            placeholder="Buscar mesa"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <span role="status" className="status-text">
          {sync ? "Actualizado " + time(sync) : "Sin sincronizar"} · {ready} para servir
        </span>
        <button className="btn btn-outline" aria-pressed={history} onClick={() => show(!history)}>
          {history ? <ConciergeBell size={16} /> : <History size={16} />}
          {history ? "Volver a sala" : "Entregados"}
        </button>
      </div>
      {error && (
        <div role="alert" className="toast error">
          {error}
        </div>
      )}
      {ready > 0 && (history || visible.filter((t) => group(t) === "ready").length !== ready) && (
        <button
          className="btn btn-primary"
          onClick={() => {
            show(false);
            search("");
          }}
        >
          Ver todos los listos ({ready})
        </button>
      )}
      <div className="lanes">
        {sections.map(([key, title]) => {
          if ((key === "served") !== history) return null;
          const when = (o: Ticket) => Date.parse((history ? o.served_at : o.ready_at) || o.created_at);
          const list = visible
            .filter((o) => group(o) === key)
            .sort((a, b) => (when(a) - when(b)) * (history ? -1 : 1));
          return (
            <section key={key} className={"lane " + (history ? "entregado" : key)}>
              <h2>
                {title}
                <b>{list.length}</b>
              </h2>
              {!list.length && (
                <div className="empty">
                  <Check size={18} />
                  {query ? "Sin coincidencias" : sync ? "Sin pedidos" : "Cargando…"}
                </div>
              )}
              {list.map((o) => {
                const minutes = Math.max(0, Math.floor((now - when(o)) / 60000));
                const href =
                  "/admin/cashier/table/" +
                  encodeURIComponent(o.table_number) +
                  (o.session_id ? "?session=" + encodeURIComponent(o.session_id) : "");
                return (
                  <article className="ticket" key={o.id}>
                    <div className="row">
                      <h3>Mesa {o.table_number}</h3>
                      <span className={key === "ready" && minutes >= 3 ? "late" : ""}>
                        <Clock3 size={15} />
                        {history ? time(when(o)) : minutes + " min"}
                      </span>
                    </div>
                    <div className="status-text">
                      {history
                        ? "Entrega confirmada"
                        : key === "ready" && o.ready_at
                          ? "Listo desde las " + time(o.ready_at)
                          : o.status === "enviado"
                            ? "Pendiente de preparación"
                            : key === "soon"
                              ? "Aviso de cocina"
                              : key === "ready"
                                ? "Desde el pedido"
                                : "En preparación"}{" "}
                      · #{o.id.slice(-5).toUpperCase()}
                    </div>
                    <TicketItems o={o} />
                    {key === "ready" && (
                      <button
                        className="btn btn-primary"
                        disabled={busy.includes(o.id) || !o.order_items.length}
                        onClick={() => serve(o)}
                      >
                        <Check size={18} />
                        Marcar entregado
                      </button>
                    )}
                    {checkout ? (
                      <button className="bill" onClick={() => checkout(o.table_number)}>
                        Ver cuenta
                      </button>
                    ) : (
                      <Link className="bill" href={href}>
                        Ver cuenta
                      </Link>
                    )}
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </main>
  );
}
