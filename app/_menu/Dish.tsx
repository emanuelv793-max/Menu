import { useState } from "react";
import { Minus, Plus, Utensils } from "lucide-react";
import type { CartLine } from "@/lib/cart";
import { euro, options, priceLine, type Product } from "./catalog";

export function Photo({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="dish-photo">
      {product.image_url && !failed ? (
        // Restaurant owners can supply external image URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" loading="lazy" src={product.image_url} onError={() => setFailed(true)} />
      ) : (
        <Utensils size={32} strokeWidth={1.3} />
      )}
    </div>
  );
}

export function Stepper({ qty, change }: { qty: number; change: (n: number) => void }) {
  return (
    <div className="stepper">
      <button aria-label="Quitar una unidad" disabled={qty <= 1} onClick={() => change(qty - 1)}>
        <Minus size={16} />
      </button>
      <strong>{qty}</strong>
      <button aria-label="Sumar una unidad" disabled={qty >= 999} onClick={() => change(qty + 1)}>
        <Plus size={16} />
      </button>
    </div>
  );
}

export function Dish({
  product,
  initial,
  save,
}: {
  product: Product;
  initial?: CartLine;
  save: (line: CartLine) => void;
}) {
  const [line, setLine] = useState<CartLine>(initial ?? { id: "", productId: product.id, qty: 1 });
  const priced = priceLine(product, line);
  return (
    <>
      <Photo product={product} />
      <div className="sheet-body">
        <h2>{product.name}</h2>
        <p>{product.description}</p>
        {(["extra", "remove"] as const).map((type) => {
          const choices = options(product).filter((o) => o.type === type);
          const key = type === "extra" ? "selectedExtras" : "selectedExcludes";
          const selected = line[key] ?? [];
          return (
            choices.length > 0 && (
              <fieldset key={type}>
                <legend>{type === "extra" ? "Añadir extras" : "Quitar ingredientes"}</legend>
                {choices.map(({ label, price }) => (
                  <label className="option" key={label}>
                    <input
                      type="checkbox"
                      checked={selected.includes(label)}
                      onChange={(e) =>
                        setLine({
                          ...line,
                          [key]: e.target.checked
                            ? [...selected, label]
                            : selected.filter((s) => s !== label),
                        })
                      }
                    />
                    {label} {price > 0 && <span>+ {euro(price)}</span>}
                  </label>
                ))}
              </fieldset>
            )
          );
        })}
        <label>
          Nota para cocina
          <textarea
            className="input"
            placeholder="Ej. Salsa aparte"
            value={line.note ?? ""}
            onChange={(e) => setLine({ ...line, note: e.target.value })}
          />
        </label>
      </div>
      <div className="sheet-actions">
        <Stepper qty={line.qty} change={(qty) => setLine({ ...line, qty })} />
        <button
          className="btn btn-primary"
          onClick={() =>
            save({
              ...line,
              id: line.id || crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join("-"),
              selectedExtras: priced.modifiers.filter((m) => m.type === "extra").map((m) => m.label),
              selectedExcludes: priced.modifiers.filter((m) => m.type === "remove").map((m) => m.label),
            })
          }
        >
          {initial ? "Guardar" : "Añadir"} · {euro(priced.subtotal)}
        </button>
      </div>
    </>
  );
}
