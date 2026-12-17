"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Kitchen, { type Ticket } from "./_components/Kitchen";
import { useRestaurant } from "./_components/Restaurant";

export default function AdminPage() {
  const { id } = useRestaurant();
  const [orders, setOrders] = useState<Ticket[]>([]);
  const [sync, setSync] = useState(0);
  const [revision, refresh] = useState(0);
  const [error, report] = useState("");
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true,
      pending = false,
      queued = false;
    const load = async () => {
      if (!active) return;
      if (pending) {
        queued = true;
        return;
      }
      pending = true;
      try {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const { data, error } = await client
          .from("orders")
          .select(
            "id,table_number,status,created_at,served_at,total,order_items(id,quantity,note,products(name),order_item_modifiers(label,type))",
          )
          .eq("restaurant_id", id)
          .or(
            "status.neq.entregado,served_at.gte." +
              start.toISOString() +
              ",created_at.gte." +
              start.toISOString(),
          )
          .order("created_at");
        if (error) throw error;
        if (active) {
          setOrders(data as unknown as Ticket[]);
          setSync(Date.now());
          report("");
        }
      } catch {
        if (active) report("Sin conexión con cocina. Los pedidos visibles pueden estar desactualizados.");
      } finally {
        pending = false;
        if (queued && active) {
          queued = false;
          void load();
        }
      }
    };
    void load();
    const channel = client
      .channel("kitchen-" + id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: "restaurant_id=eq." + id,
        },
        () => void load(),
      )
      .subscribe();
    const timer = setInterval(load, 10000);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
      void client.removeChannel(channel);
    };
  }, [id, revision]);
  return (
    <>
      {error && (
        <div role="alert" className="toast error">
          {error}
        </div>
      )}
      <Kitchen
        orders={orders}
        sync={sync}
        refresh={() => refresh((n) => n + 1)}
        update={async (o, status) => {
          if (!supabase) throw Error();
          const served_at = status === "entregado" ? new Date().toISOString() : null;
          const { error } = await supabase
            .from("orders")
            .update({ status, served_at })
            .eq("id", o.id)
            .eq("restaurant_id", id)
            .eq("status", o.status)
            .select("id")
            .single();
          if (error) throw error;
          setOrders((prev) => prev.map((t) => (t.id === o.id ? { ...t, status, served_at } : t)));
          refresh((n) => n + 1);
        }}
      />
    </>
  );
}
