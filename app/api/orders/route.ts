import { NextResponse } from "next/server";
import { supabaseService } from "@/lib/supabaseService";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const slug = typeof body?.restaurantSlug === "string" && body.restaurantSlug.trim();
  const table = typeof body?.table === "string" && body.table.trim();
  if (!slug || !table || !Array.isArray(body.items) || !body.items.length) {
    return NextResponse.json({ message: "Faltan datos del pedido." }, { status: 400 });
  }

  if (!supabaseService) {
    return NextResponse.json({ message: "Pedidos temporalmente fuera de servicio." }, { status: 503 });
  }

  const { data: orderId, error } = await supabaseService.rpc("place_order_v2", {
    p_slug: slug,
    p_table: table,
    p_items: body.items,
  });

  if (error || !orderId) {
    if (error?.code.startsWith("22")) {
      return NextResponse.json(
        { message: "Revisa las cantidades y opciones del pedido. La carta puede haber cambiado." },
        { status: 400 }
      );
    }
    console.error("[orders] place_order_v2", error?.code);
    return NextResponse.json(
      { message: "No se pudo confirmar el pedido. Consulta con el personal antes de repetirlo." },
      { status: 503 }
    );
  }
  return NextResponse.json({ orderId }, { status: 201 });
}
