"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRestaurant } from "@/app/admin/_components/Restaurant";
import { supabase } from "@/lib/supabaseClient";

import { normalizeOptions, type PriceOption, type Product } from "@/app/_menu/catalog";
import OptionEditor from "./OptionEditor";

type EditorState = {
  id?: string;
  restaurant_id: string;
  name: string;
  description: string;
  price: string;
  image_url: string;
  category: string;
  extras: PriceOption[];
  excludes: PriceOption[];
  is_active: boolean;
};

const emptyEditor = (restaurantId: string): EditorState => ({
  restaurant_id: restaurantId,
  name: "",
  description: "",
  price: "0.00",
  image_url: "",
  category: "",
  extras: [],
  excludes: [],
  is_active: true,
});

export default function ProductsAdminPage() {
  const [token, setToken] = useState<string>("");
  const { id: restaurantId } = useRestaurant();
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [categoryQ, setCategoryQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [editor, setEditor] = useState<EditorState>(emptyEditor(restaurantId));
  const fetchAdmin = async (input: RequestInfo, init?: RequestInit) => {
    if (!token) throw new Error("Sesión inválida. Vuelve a iniciar sesión.");
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token ?? "";
      if (mounted) setToken(accessToken);
    };
    load();
    const { data: listener } = supabase
      ? supabase.auth.onAuthStateChange((_event, session) => {
          setToken(session?.access_token ?? "");
        })
      : { data: undefined };
    return () => {
      mounted = false;
      listener?.subscription.unsubscribe();
    };
  }, []);

  const loadProducts = async () => {
    if (!restaurantId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("restaurantId", restaurantId);
      if (q.trim()) params.set("q", q.trim());
      if (categoryQ.trim()) params.set("category", categoryQ.trim());
      const res = await fetchAdmin(`/api/admin/products?${params.toString()}`);
      const payload = (await res.json()) as { message?: string; products?: Product[] };
      if (!res.ok) throw new Error(payload.message || "No se pudieron cargar productos.");
      setProducts((payload.products ?? []) as Product[]);
    } catch (err) {
      setToast({ kind: "error", text: (err as Error).message || "Error cargando productos." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || !restaurantId) return;
    loadProducts().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, restaurantId]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [products]);

  const openEdit = (p: Product) => {
    setEditor({
      id: p.id,
      restaurant_id: p.restaurant_id,
      name: p.name,
      description: p.description ?? "",
      price: Number(p.price).toFixed(2),
      image_url: p.image_url ?? "",
      category: p.category ?? "",
      extras: normalizeOptions(p.extras),
      excludes: normalizeOptions(p.excludes),
      is_active: p.is_active ?? true,
    });
  };

  const save = async () => {
    setLoading(true);
    setToast(null);
    try {
      if (!/^\d+([.,]\d{1,2})?$/.test(editor.price.trim()))
        throw Error("Introduce un precio válido en euros.");
      const priceNumber = Number(editor.price.replace(",", "."));
      const payload = {
        id: editor.id,
        restaurant_id: editor.restaurant_id,
        name: editor.name,
        description: editor.description || null,
        price: priceNumber,
        image_url: editor.image_url || null,
        category: editor.category || null,
        extras: editor.extras,
        excludes: editor.excludes,
        is_active: editor.is_active,
      };

      const res = await fetchAdmin("/api/admin/products", {
        method: editor.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message || "No se pudo guardar el producto.");
      setEditor(emptyEditor(restaurantId));
      document.getElementById("list")?.scrollIntoView();
      setToast({ kind: "ok", text: editor.id ? "Producto actualizado." : "Producto creado." });
      await loadProducts();
    } catch (err) {
      setToast({ kind: "error", text: (err as Error).message || "No se pudo guardar." });
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar este producto?")) return;
    setLoading(true);
    setToast(null);
    try {
      const res = await fetchAdmin(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { message?: string; softDeleted?: boolean };
      if (!res.ok) throw new Error(data.message || "No se pudo eliminar.");
      setToast({
        kind: "ok",
        text: data.message || (data.softDeleted ? "Producto desactivado." : "Producto eliminado."),
      });
      await loadProducts();
    } catch (err) {
      setToast({ kind: "error", text: (err as Error).message || "No se pudo eliminar." });
    } finally {
      setLoading(false);
    }
  };

  const setActive = async (id: string, value: boolean) => {
    setLoading(true);
    setToast(null);
    try {
      const res = await fetchAdmin("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, is_active: value }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message || "No se pudo actualizar el estado.");
      setToast({
        kind: "ok",
        text: value ? "Producto reactivado." : "Producto desactivado.",
      });
      await loadProducts();
    } catch (err) {
      setToast({
        kind: "error",
        text: (err as Error).message || "No se pudo actualizar el estado.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <main className="container">
        <section className="hero products" style={{ alignItems: "start" }}>
          <div className="hero-card">
            <h1 className="hero-title">Productos</h1>
            <p className="hero-copy">Edita los platos o ponlos en pausa cuando se agoten.</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setEditor(emptyEditor(restaurantId));
                  document.getElementById("editor")?.scrollIntoView();
                }}
              >
                Nuevo producto
              </button>
              <Link className="btn btn-outline btn-small" href="/admin/products/import">
                Importar carta inicial
              </Link>
            </div>
            <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
              <label style={{ fontSize: 13, color: "#6f5b4c" }}>Buscar</label>
              <input
                className="input"
                placeholder="Carpaccio, postre, bebida..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") loadProducts().catch(() => undefined);
                }}
              />
              <label style={{ fontSize: 13, color: "#6f5b4c" }}>Categoría</label>
              <input
                className="input"
                placeholder="Ej. Pizzas de la casa"
                value={categoryQ}
                onChange={(e) => setCategoryQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") loadProducts().catch(() => undefined);
                }}
              />
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  className="btn btn-outline btn-small"
                  onClick={() => loadProducts().catch(() => undefined)}
                  disabled={loading}
                >
                  {loading ? "Cargando..." : "Buscar"}
                </button>
              </div>
              {categories.length > 0 ? (
                <div className="pill">Categorías detectadas: {categories.join(", ")}</div>
              ) : null}
            </div>
          </div>

          <div className="hero-card" id="list" style={{ overflowX: "auto" }}>
            {toast ? (
              <div className={`toast ${toast.kind === "error" ? "error" : ""}`} style={{ marginBottom: 12 }}>
                {toast.text}
              </div>
            ) : null}

            {products.length === 0 ? (
              <p className="status-text">{loading ? "Cargando..." : "No hay productos todavía."}</p>
            ) : (
              <table className="data-table" aria-label="Listado de productos">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Estado</th>
                    <th style={{ width: 210 }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        {p.description ? <div className="status-text">{p.description}</div> : null}
                      </td>
                      <td>{p.category ?? <span className="status-text">—</span>}</td>
                      <td className="menu-price">
                        {new Intl.NumberFormat("es-ES", {
                          style: "currency",
                          currency: "EUR",
                        }).format(Number(p.price))}
                      </td>
                      <td>
                        <span className={p.is_active === false ? "badge badge-prep" : "badge"}>
                          {p.is_active === false ? "Inactivo" : "Activo"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button
                            className="btn btn-outline btn-small"
                            onClick={() => {
                              openEdit(p);
                              document.getElementById("editor")?.scrollIntoView({ block: "start" });
                            }}
                          >
                            Editar
                          </button>
                          {p.is_active === false ? (
                            <button
                              className="btn btn-outline btn-small"
                              onClick={() => setActive(p.id, true)}
                            >
                              Reactivar
                            </button>
                          ) : (
                            <button
                              className="btn btn-outline btn-small"
                              onClick={() => setActive(p.id, false)}
                            >
                              Pausar
                            </button>
                          )}
                          <button className="btn btn-outline btn-small" onClick={() => remove(p.id)}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="hero-card" id="editor" style={{ alignSelf: "stretch" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <h2 className="section-title" style={{ margin: 0 }}>
                {editor.id ? "Editar producto" : "Nuevo producto"}
              </h2>
            </div>
            <div className="table-input" style={{ marginTop: 10 }}>
              <label>Nombre</label>
              <input
                className="input"
                value={editor.name}
                onChange={(e) => setEditor((p) => ({ ...p, name: e.target.value }))}
              />
              <label>Descripción</label>
              <textarea
                className="input"
                style={{ minHeight: 90 }}
                value={editor.description}
                onChange={(e) => setEditor((p) => ({ ...p, description: e.target.value }))}
              />
              <label>Categoría</label>
              <input
                className="input"
                placeholder="Entrantes, Pastas, Postres..."
                value={editor.category}
                onChange={(e) => setEditor((p) => ({ ...p, category: e.target.value }))}
              />
              <label>Precio (EUR)</label>
              <input
                className="input"
                inputMode="decimal"
                value={editor.price}
                onChange={(e) => setEditor((p) => ({ ...p, price: e.target.value }))}
              />
              <label>Imagen (URL)</label>
              <input
                className="input"
                placeholder="https://..."
                value={editor.image_url}
                onChange={(e) => setEditor((p) => ({ ...p, image_url: e.target.value }))}
              />
              <label>Estado</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input
                  type="checkbox"
                  checked={editor.is_active}
                  onChange={(e) => setEditor((p) => ({ ...p, is_active: e.target.checked }))}
                />
                <span className="status-text">
                  {editor.is_active ? "Visible en carta" : "Oculto en carta"}
                </span>
              </div>
            </div>
            {toast?.kind === "error" && (
              <p role="alert" className="toast error">
                {toast.text}
              </p>
            )}
            <OptionEditor
              key={"extras" + editor.id}
              title="Extras"
              options={editor.extras}
              change={(extras) => setEditor({ ...editor, extras })}
            />
            <OptionEditor
              key={"remove" + editor.id}
              title="Ingredientes que se pueden quitar"
              options={editor.excludes}
              change={(excludes) => setEditor({ ...editor, excludes })}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
              <button
                className="btn btn-outline"
                onClick={() => setEditor(emptyEditor(restaurantId))}
                disabled={loading}
              >
                Limpiar
              </button>
              <button className="btn btn-primary" onClick={save} disabled={loading || !editor.name.trim()}>
                {loading ? "Guardando..." : editor.id ? "Guardar cambios" : "Crear producto"}
              </button>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
