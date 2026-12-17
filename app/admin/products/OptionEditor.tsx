import type { PriceOption } from "@/app/_menu/catalog";
import { euro } from "@/app/_menu/catalog";

type Props = { title: string; options: PriceOption[]; change: (next: PriceOption[]) => void };
export default function OptionEditor({ title, options, change }: Props) {
  return (
    <section className="options">
      <h3>{title}</h3>
      {options.map((o, i) => (
        <div className="row" key={o.label}>
          <span>
            {o.label} · {euro(o.price)}
          </span>
          <button
            className="btn btn-outline btn-small"
            onClick={() => change(options.filter((_, idx) => idx !== i))}
          >
            Quitar
          </button>
        </div>
      ))}
      <form
        className="tools"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const label = String(data.get("label")).trim();
          const price = Number(data.get("price"));
          if (!label || !Number.isFinite(price) || price < 0) return;
          const next = options.filter((o) => o.label.toLowerCase() !== label.toLowerCase());
          change([...next, { label, price }]);
          e.currentTarget.reset();
        }}
      >
        <input
          className="input"
          name="label"
          placeholder="Nombre"
          required
          aria-label={"Nombre · " + title}
        />
        <input
          className="input"
          name="price"
          type="number"
          step="0.01"
          min="0"
          placeholder="Precio en €"
          aria-label={"Precio · " + title}
        />
        <button className="btn btn-outline">Añadir o actualizar</button>
      </form>
    </section>
  );
}
