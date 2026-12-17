import type { CartLine } from "@/lib/cart";

export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
};

type OptionInput =
  | string
  | {
      label?: string | null;
      price?: number | string | null;
    };

export type PriceOption = {
  label: string;
  price: number;
};

export type Product = {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string | null;
  extras?: OptionInput[] | null;
  excludes?: OptionInput[] | null;
  is_active?: boolean;
};

export const normalizeOptions = (raw?: OptionInput[] | null): PriceOption[] => {
  const entries = Array.isArray(raw) ? raw : [];
  const map = new Map<string, PriceOption>();
  entries.forEach((entry) => {
    if (typeof entry === "string") {
      const label = entry.trim();
      if (!label) return;
      map.set(label, { label, price: 0 });
      return;
    }
    if (entry && typeof entry === "object") {
      const label = String(entry.label ?? "").trim();
      if (!label) return;
      const price = Number(entry.price ?? 0);
      const safePrice = Number.isFinite(price) && price >= 0 ? price : 0;
      map.set(label, { label, price: safePrice });
    }
  });
  return Array.from(map.values());
};

export const euro = (value: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(value);

export const options = (product: Product) => [
  ...normalizeOptions(product.extras).map((o) => ({ ...o, type: "extra" as const })),
  ...normalizeOptions(product.excludes).map((o) => ({ ...o, type: "remove" as const })),
];

export function priceLine(product: Product, line: CartLine) {
  const modifiers = options(product).filter((o) =>
    (o.type === "extra" ? line.selectedExtras : line.selectedExcludes)?.includes(o.label),
  );
  const cents = modifiers.reduce(
    (sum, m) => sum + Math.round(m.price * 100),
    Math.round(product.price * 100),
  );
  const stale =
    modifiers.length !== (line.selectedExtras?.length ?? 0) + (line.selectedExcludes?.length ?? 0);
  return { ...line, modifiers, stale, name: product.name, subtotal: (cents * line.qty) / 100 };
}

export type PricedLine = ReturnType<typeof priceLine>;
export const searchKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
