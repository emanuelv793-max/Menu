"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, Check, ChefHat, Clock3, History, RefreshCw, Search, Undo2 } from "lucide-react";
import { euro } from "@/app/_menu/catalog";

const lanes = [
  { id: "enviado", label: "Nuevos", action: "Preparar", next: "preparando" },
  { id: "preparando", label: "En preparación", action: "Marcar listo", next: "listo" },
  { id: "listo", label: "Para servir", action: "Entregar", next: "entregado" },
  { id: "entregado", label: "Entregados", action: "", next: null },
] as const;
type Status = (typeof lanes)[number]["id"];
export type Ticket = {
  id: string;
  table_number: string;
  status: Status;
  created_at: string;
  total: number;
  soon?: boolean;
  ready_at?: string | null;
  session_id?: string | null;
  served_at?: string | null;
  order_items: {
    id: string;
    quantity: number;
    products: { name: string } | null;
    note?: string | null;
    order_item_modifiers: { type: string; label: string }[];
  }[];
};
export function TicketItems({ o }: { o: Ticket }) {
  return (
    <>
      {" "}
      {!o.order_items.length && <p role="alert">Falta el detalle del pedido. Actualiza el tablero.</p>}
      {o.order_items.map((item) => (
        <div key={item.id} className="ticket-line">
          <b>{item.quantity}</b>
          <div>
            {item.products?.name || "Plato sin nombre"}
            {item.order_item_modifiers.map((m, j) => (
              <p key={j}>
                {m.type === "extra" ? "+ " : "Sin "}
                {m.label}
              </p>
            ))}
            {item.note && <p>{item.note}</p>}
          </div>
        </div>
      ))}
    </>
  );
}

export type Props = {
  orders: Ticket[];
  sync: number;
  refresh?: () => void;
  update: (o: Ticket, status: Status, soon?: boolean) => Promise<void>;
};

export function Sound({ waiting }: { waiting: boolean }) {
  const audio = useRef<AudioContext | null>(null);
  const [enabled, toggle] = useState(false);
  useEffect(() => {
    if (!enabled || !waiting) return;
    const ring = () => {
      const ctx = audio.current;
      if (!ctx) return;
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.frequency.value = 740;
      gain.gain.value = 0.07;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.5);
    };
    ring();
    const timer = setInterval(ring, 12000);
    return () => clearInterval(timer);
  }, [enabled, waiting]);
  useEffect(
    () => () => {
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );
  return (
    <button
      className="btn btn-outline"
      aria-pressed={enabled}
      onClick={async () => {
        audio.current ??= new AudioContext();
        await audio.current.resume();
        toggle(!enabled);
      }}
    >
      {enabled ? <Bell size={17} /> : <BellOff size={17} />} Sonido {enabled ? "activo" : "inactivo"}
    </button>
  );
}

const time = (s: number | string) =>
  new Date(s).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
export default function Kitchen({ orders, sync, refresh, update }: Props) {
  const [query, search] = useState("");
  const [history, show] = useState(false);
  const [busy, setBusy] = useState<string[]>([]);
  const [error, report] = useState("");
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const filtered = orders.filter((o) => o.table_number.toLowerCase().includes(query.trim().toLowerCase()));
  async function move(o: Ticket, status: Status, soon = false) {
    report("");
    setBusy((ids) => [...ids, o.id]);
    try {
      await update(o, status, soon);
    } catch {
      report(
        "No se pudo actualizar la mesa " + o.table_number + ". Actualiza el tablero y comprueba su estado.",
      );
    } finally {
      setBusy((ids) => ids.filter((id) => id !== o.id));
    }
  }
  return (
    <main className="container kitchen">
      <div className="row kitchen-head">
        <div>
          <small>Servicio de hoy</small>
          <h1>Cocina</h1>
        </div>
        <div className="tools">
          <Sound waiting={orders.some((o) => o.status === "enviado")} />
          {refresh && (
            <button className="btn btn-outline" onClick={refresh}>
              <RefreshCw size={16} />
              Actualizar
            </button>
          )}
        </div>
      </div>
      <div className="row kitchen-tools">
        <label className="searchbox">
          <Search size={18} />
          <input
            type="search"
            placeholder="Buscar mesa"
            aria-label="Buscar mesa"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <span className="status-text">{sync ? "Actualizado a las " + time(sync) : "Sin sincronizar"}</span>
        <button className="btn btn-outline" aria-pressed={history} onClick={() => show(!history)}>
          {history ? <ChefHat size={17} /> : <History size={17} />}
          {history
            ? "Ver activos"
            : "Entregados (" + orders.filter((o) => o.status === "entregado").length + ")"}
        </button>
      </div>
      {error && (
        <div className="toast error" role="alert">
          {error}
        </div>
      )}
      <div className="lanes">
        {lanes.map(({ id, label, next, action }, i) => {
          if ((id === "entregado") !== history) return null;
          const list = filtered.filter((o) => o.status === id);
          return (
            <section className={"lane " + id} key={id}>
              <h2>
                {label}
                <b>{list.length}</b>
              </h2>
              {!list.length && (
                <div className="empty">
                  <Check size={18} />
                  {query ? "Sin coincidencias" : sync ? "Sin pedidos" : "Esperando datos"}
                </div>
              )}
              {list.map((o) => {
                const minutes = Math.max(0, Math.floor((now - Date.parse(o.created_at)) / 60000));
                return (
                  <article key={o.id} className="ticket">
                    <div className="row">
                      <h3>Mesa {o.table_number}</h3>
                      <span className={!history && minutes >= 15 ? "late" : ""}>
                        <Clock3 size={14} />
                        {history ? time(o.served_at || o.created_at) : minutes + " min"}
                      </span>
                    </div>
                    <div className="row status-text">
                      <span>Pedido a las {time(o.created_at)}</span>
                      {euro(o.total)}
                    </div>
                    <TicketItems o={o} />
                    {id === "preparando" && (
                      <button
                        className="btn btn-outline send-alert"
                        disabled={busy.includes(o.id)}
                        aria-pressed={!!o.soon}
                        onClick={() => move(o, "preparando", !o.soon)}
                      >
                        {o.soon ? "Sala avisada · Cancelar" : "Avisar a sala"}
                      </button>
                    )}
                    {next && (
                      <div className="tools">
                        {i > 0 && (
                          <button
                            aria-label={"Volver a " + lanes[i - 1].label}
                            className="btn btn-outline"
                            disabled={busy.includes(o.id)}
                            onClick={() => move(o, lanes[i - 1].id)}
                          >
                            <Undo2 size={17} />
                          </button>
                        )}
                        <button
                          className="btn btn-primary"
                          disabled={busy.includes(o.id) || !o.order_items.length}
                          onClick={() => move(o, next)}
                        >
                          {action}
                        </button>
                      </div>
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
