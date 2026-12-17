"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Menu from "@/app/_menu/Menu";
import type { Product, Restaurant } from "@/app/_menu/catalog";

export default function RestaurantPage() {
  const { slug } = useParams<{ slug: string }>();
  const params = useSearchParams();
  const id = params.get("restaurantId")?.trim();
  const table = (params.get("table") || params.get("mesa") || "").trim();
  const key = id || slug;
  const [catalog, setCatalog] = useState<{ key: string; restaurant: Restaurant; products: Product[] }>();
  const [error, setError] = useState("");
  useEffect(() => {
    const db = supabase;
    if (!db) return;
    let active = true;
    async function load() {
      const { data: restaurant, error } = await db!
        .from("restaurants")
        .select("id,name,slug,logo_url")
        .eq(id ? "id" : "slug", key)
        .single();
      if (error || !restaurant) throw Error("No se pudo abrir esta carta. Comprueba el código QR.");
      const result = await db!
        .from("products")
        .select("id,restaurant_id,name,description,price,image_url,category,extras,excludes")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true)
        .order("category")
        .order("name");
      if (result.error) throw Error("No se pudieron cargar los platos.");
      if (active) {
        setError("");
        setCatalog({ key, restaurant, products: result.data });
      }
    }
    load().catch((e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, [key, id]);
  if (!supabase || error)
    return (
      <main className="notice">
        <h1>Carta no disponible</h1>
        <p>{error || "Falta configurar la conexión con el restaurante."}</p>
        <button className="btn btn-primary" onClick={() => location.reload()}>
          Reintentar
        </button>
      </main>
    );
  if (catalog?.key !== key)
    return (
      <main className="notice" role="status">
        Cargando la carta…
      </main>
    );
  return (
    <Menu
      key={key + ":" + table}
      restaurant={catalog.restaurant}
      products={catalog.products}
      storageKey={key}
      table={table}
    />
  );
}
