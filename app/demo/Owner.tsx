import { useState } from "react";
import {
  ConciergeBell,
  BookOpen,
  ChartColumn,
  ChevronRight,
  ChefHat,
  HelpCircle,
  QrCode,
  Wallet,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { euro, type Product } from "../_menu/catalog";
import type { Ticket } from "../admin/_components/Kitchen";
import Sheet from "../_menu/Sheet";

type Props = {
  account?: string;
  orders: Ticket[];
  products: Product[];
  edit: (p: Product[]) => void;
  paid: string[];
  pay: (ids: string[]) => void;
  open: (id: string) => void;
  chooseTable: (table: string) => void;
};
const sections = [
  ["Sala", "Servir pedidos y consultar mesas", ConciergeBell],
  ["Caja", "Ver cuentas y simular cobros", Wallet],
  ["Productos", "Cambiar precios y disponibilidad", BookOpen],
  ["Mesas QR", "Preparar la carta de una mesa", QrCode],
  ["Datos", "Consultar ventas y pedidos", ChartColumn],
  ["Cocina", "Seguir la preparación", ChefHat],
] as const;
const sum = (list: Ticket[]) => list.reduce((total, t) => total + t.total, 0);

export default function Owner({ account, orders, products, edit, paid, pay, open, chooseTable }: Props) {
  const [panel, set] = useState(account !== undefined ? "Caja" : "");
  const [focus, focusTable] = useState(account);
  const [table, number] = useState("8");
  const [message, notify] = useState("");
  const [selected, select] = useState<Product>();
  const pending = orders.filter((t) => !paid.includes(t.id));
  const settled = orders.filter((t) => paid.includes(t.id));
  const active = orders.filter((t) => t.status !== "entregado");
  const tables = [...new Set(pending.map((t) => t.table_number))];
  const link = new URL("/demo", window.location.origin);
  link.searchParams.set("table", table.trim());
  return (
    <main className="owner">
      <div className="row">
        <small>Vista de prueba · Dueño</small>
        <button className="btn btn-outline" onClick={() => set("Guía")}>
          <HelpCircle size={16} />
          Guía
        </button>
      </div>
      <h1>Trattoria Oliva</h1>
      <section className="balance">
        <span>Cobrado en la demo</span>
        <strong>{euro(sum(settled))}</strong>
        <div>
          <span>{tables.length} mesas abiertas</span>
          <span>{euro(sum(pending))} pendientes</span>
        </div>
      </section>
      <h2>Gestionar el restaurante</h2>
      <section className="owner-links">
        {sections.map(([title, subtitle, Icon]) => (
          <button
            key={title}
            aria-label={title}
            onClick={() => {
              notify("");
              focusTable(undefined);
              if (title === "Sala") open("sala");
              else if (title === "Cocina") open("kitchen");
              else set(title);
            }}
          >
            <Icon />
            <span>
              <b>{title}</b>
              {subtitle}
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </section>
      <p>
        Los cambios son de prueba. Recarga para restablecer las ventas, la carta y los pedidos. El carrito se
        guarda en este navegador.
      </p>
      {panel && (
        <Sheet
          title={panel}
          close={() => {
            set("");
            select(undefined);
          }}
        >
          <div className="sheet-body">
            <h2>{panel}</h2>
            {message && (
              <div className="toast" role="status">
                {message}
              </div>
            )}
            {panel === "Guía" && (
              <>
                <p>
                  Prueba todo el servicio en esta misma pestaña. Cierra esta guía con la X y usa los botones
                  de la barra superior.
                </p>
                <ol>
                  <li>
                    <b>Carta.</b> Elige la mesa 8 y una pizza. Marca parmesano y pulsa Añadir, Ver pedido,
                    Revisar pedido y Simular pedido.
                  </li>
                  <li>
                    <b>Cocina.</b> Busca la mesa 8. Pulsa Preparar y Avisar a sala. Al terminar el plato,
                    pulsa Marcar listo.
                  </li>
                  <li>
                    <b>Sala.</b> Revisa los platos listos, llévalos a la mesa y pulsa Marcar entregado. Abre
                    Ver cuenta para ir a Caja.
                  </li>
                  <li>
                    <b>Dueño → Caja.</b> Comprueba el total de la mesa y pulsa Simular cobro. No se mueve
                    dinero.
                  </li>
                  <li>
                    <b>Datos.</b> Comprueba cuánto has cobrado. En Productos puedes cambiar un precio o pausar
                    un plato y comprobar el cambio en Carta.
                  </li>
                  <li>
                    <b>Mesas QR.</b> Elige una mesa y prueba su carta. En otro móvil se abre una simulación
                    independiente.
                  </li>
                </ol>
                <p>
                  En el restaurante real, entra por Acceder con tu correo y contraseña. El rol admin habilita
                  todas las secciones. El personal con rol staff tiene cocina, sala y caja.
                </p>
              </>
            )}
            {panel === "Caja" && (
              <>
                <p>Solo se simula el registro del cobro. No se procesa ningún pago.</p>
                {!tables.length && <strong>Todas las cuentas están cerradas.</strong>}
                {focus && (
                  <button className="btn btn-outline" onClick={() => focusTable(undefined)}>
                    Ver todas las mesas
                  </button>
                )}
                {focus && !tables.includes(focus) && <p>Mesa {focus} sin saldo pendiente.</p>}
                {tables
                  .filter((n) => !focus || n === focus)
                  .map((n) => {
                    const tickets = pending.filter((t) => t.table_number === n);
                    return (
                      <article className="account" key={n}>
                        <div className="row">
                          <b>Mesa {n}</b>
                          <b>{euro(sum(tickets))}</b>
                        </div>
                        {tickets.flatMap((t) =>
                          t.order_items.map((i) => (
                            <p key={t.id + i.id}>
                              {i.quantity} × {i.products?.name}
                            </p>
                          )),
                        )}
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            pay([...paid, ...tickets.map((t) => t.id)]);
                            notify("Mesa " + n + " · Cobro simulado de " + euro(sum(tickets)));
                          }}
                        >
                          Simular cobro · Mesa {n}
                        </button>
                      </article>
                    );
                  })}
              </>
            )}
            {panel === "Datos" && (
              <>
                {Object.entries({
                  "Pedidos recibidos": orders.length,
                  "En cocina o por servir": active.length,
                  Entregados: orders.length - active.length,
                  Cobrado: euro(sum(settled)),
                  Pendiente: euro(sum(pending)),
                  "Total de pedidos": euro(sum(orders)),
                }).map(([k, v]) => (
                  <div className="row" key={k}>
                    {k}
                    <strong>{v}</strong>
                  </div>
                ))}
                <p>Estas cifras corresponden únicamente a esta simulación.</p>
              </>
            )}
            {panel === "Productos" &&
              (selected ? (
                <form
                  className="account"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const price = Number(
                      String(new FormData(e.currentTarget).get("price")).replace(",", "."),
                    );
                    edit(products.map((p) => (p.id === selected.id ? { ...p, price } : p)));
                    select(undefined);
                    notify("Precio guardado en la carta de prueba.");
                  }}
                >
                  <b>{selected.name}</b>
                  <label>
                    Precio en euros
                    <input
                      name="price"
                      className="input"
                      inputMode="decimal"
                      pattern="[0-9]{1,5}([.,][0-9]{1,2})?"
                      required
                      defaultValue={selected.price.toFixed(2)}
                    />
                  </label>
                  <button className="btn btn-primary">Guardar precio</button>
                  <button type="button" onClick={() => select(undefined)}>
                    Cancelar
                  </button>
                </form>
              ) : (
                products.map((p) => (
                  <article className="account" key={p.id}>
                    <div className="row">
                      <b>{p.name}</b>
                      {euro(p.price)}
                    </div>
                    <div className="tools">
                      <button
                        className="btn btn-outline"
                        onClick={() => {
                          notify("");
                          select(p);
                        }}
                      >
                        Editar precio
                      </button>
                      <button
                        className="btn btn-outline"
                        onClick={() => {
                          edit(
                            products.map((i) =>
                              i.id === p.id ? { ...i, is_active: i.is_active === false } : i,
                            ),
                          );
                          notify("");
                        }}
                      >
                        {p.is_active === false ? "Reactivar" : "Pausar"}
                      </button>
                    </div>
                  </article>
                ))
              ))}
            {panel === "Mesas QR" && (
              <>
                <label>
                  Número de mesa
                  <input
                    className="input"
                    value={table}
                    maxLength={32}
                    onChange={(e) => number(e.target.value)}
                  />
                </label>
                {table.trim() && (
                  <>
                    <QRCodeSVG value={link.href} size={208} marginSize={4} />
                    <button className="btn btn-primary" onClick={() => chooseTable(table.trim())}>
                      Abrir carta de la mesa {table.trim()}
                    </button>
                  </>
                )}
                <p>El QR abre la demo. Cada dispositivo tiene sus propios pedidos de prueba.</p>
              </>
            )}
          </div>
        </Sheet>
      )}
    </main>
  );
}
