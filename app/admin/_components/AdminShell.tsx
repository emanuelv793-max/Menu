"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { hasSupabaseConfig, supabase } from "@/lib/supabaseClient";

import {
  ConciergeBell,
  ChefHat,
  Wallet,
  BookOpen,
  ChartColumn,
  QrCode,
  LogOut,
  ArrowUpRight,
} from "lucide-react";
import Brand from "@/app/_components/Brand";
import { RestaurantContext, type Restaurant } from "./Restaurant";

const sections = [
  ["/admin", "Cocina", ChefHat],
  ["/admin/sala", "Sala", ConciergeBell],
  ["/admin/cashier", "Caja", Wallet],
  ["/admin/products", "Productos", BookOpen],
  ["/admin/qr", "Mesas QR", QrCode],
  ["/admin/metrics", "Datos", ChartColumn],
] as const;

export default function AdminShell({ children }: { children: ReactNode }) {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [authChecked, setAuthChecked] = useState(false);
  const [userRole, setUserRole] = useState<"admin" | "staff" | "none">("none");
  const [globalError, setGlobalError] = useState<string | null>(null);
  const lastErrorRef = useRef<string>("");
  const clearTimerRef = useRef<number | null>(null);

  const reportError = useCallback((message: string, detail?: string) => {
    if (!message) return;
    if (message === lastErrorRef.current) return;
    lastErrorRef.current = message;
    setGlobalError(message);
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => setGlobalError(null), 6000);

    fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        source: "admin-ui",
        level: "error",
        message,
        detail,
        url: typeof window === "undefined" ? "" : window.location.href,
      }),
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace("/login");
        return;
      }
      const { data: roleRow, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.session.user.id)
        .maybeSingle();
      if (roleError) {
        reportError("No se pudo cargar el rol del usuario.", roleError.message);
        if (mounted) setUserRole("none");
      } else {
        const role = roleRow?.role === "admin" ? "admin" : roleRow?.role === "staff" ? "staff" : "none";
        if (mounted) setUserRole(role);
      }
      const result = await supabase.from("restaurants").select("id,name,slug").order("name");
      if (!mounted) return;
      const list = result.data ?? [];
      const slug = process.env.NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG ?? "domus";
      setRestaurant(list.find((r) => r.slug === slug) ?? (list.length === 1 ? list[0] : null));
      setAuthChecked(true);
    };
    void checkSession();
    const listener = supabase?.auth.onAuthStateChange((event, session) => {
      if (!session) {
        setAuthChecked(false);
        router.replace("/login");
      } else if (event === "SIGNED_IN") window.setTimeout(checkSession, 0);
    });
    return () => {
      mounted = false;
      listener?.data.subscription.unsubscribe();
    };
  }, [router, reportError]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      reportError(event.message || "Error no controlado", event.error?.stack);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason =
        typeof event.reason === "string" ? event.reason : event.reason?.message || "Promesa rechazada";
      reportError(reason, event.reason?.stack);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    };
  }, [reportError]);

  const allowed = sections.filter(
    ([href]) => userRole === "admin" || ["/admin", "/admin/sala", "/admin/cashier"].includes(href),
  );
  const restricted =
    userRole === "staff" &&
    !allowed.some(([href]) => pathname === href || (href !== "/admin" && pathname.startsWith(href + "/")));
  useEffect(() => {
    if (restricted) router.replace("/admin");
  }, [restricted, router]);
  if (!hasSupabaseConfig)
    return (
      <main className="notice">
        <Brand />
        <h1>Panel sin configurar</h1>
        <Link className="btn btn-primary" href="/demo?view=kitchen">
          Probar cocina
        </Link>
      </main>
    );
  if (!authChecked || restricted)
    return (
      <main role="status" className="notice">
        Comprobando acceso…
      </main>
    );
  return (
    <div className="workspace">
      <aside>
        <Brand />
        <strong>{restaurant?.name}</strong>
        <nav aria-label="Administración">
          {allowed.map(([href, title, Icon]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                pathname === href || (pathname.startsWith(href + "/") && href !== "/admin")
                  ? "page"
                  : undefined
              }
            >
              <Icon size={20} />
              {title}
            </Link>
          ))}
        </nav>
        {restaurant && (
          <Link href={"/r/" + restaurant.slug} target="_blank">
            <ArrowUpRight size={18} />
            Ver carta
          </Link>
        )}
        <button
          onClick={async () => {
            await supabase?.auth.signOut();
            router.replace("/login");
          }}
        >
          <LogOut size={18} />
          Salir
        </button>
      </aside>
      <div className="desk">
        {globalError && (
          <div role="alert" className="toast error">
            {globalError}
          </div>
        )}
        {userRole === "none" || !restaurant ? (
          <main className="notice">
            {userRole === "none"
              ? "Tu usuario aún no tiene un rol asignado."
              : "No se pudo identificar el restaurante. Revisa el slug configurado."}
          </main>
        ) : (
          <RestaurantContext.Provider value={restaurant}>{children}</RestaurantContext.Provider>
        )}
      </div>
    </div>
  );
}
