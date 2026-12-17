"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Brand from "../_components/Brand";
import Link from "next/link";
import { hasSupabaseConfig, supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        router.replace("/admin");
      }
    };

    checkSession();
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    if (!supabase) {
      setError("Faltan variables de entorno de Supabase.");
      setLoading(false);
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError("Credenciales inválidas o usuario no autorizado.");
      setLoading(false);
      return;
    }

    router.replace("/admin");
  };

  return (
    <main className="login">
      <section>
        <Brand />
        <small>Área de personal</small>
        <h1>Iniciar sesión</h1>
        <form onSubmit={handleSubmit}>
          <label>
            Correo electrónico
            <input
              className="input"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Contraseña
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <div className="toast error" role="alert">
              {error}
            </div>
          )}
          {hasSupabaseConfig ? (
            <button className="btn btn-primary" disabled={loading}>
              {loading ? "Entrando…" : "Entrar al panel"}
            </button>
          ) : (
            <p>Falta conectar Supabase para iniciar sesión.</p>
          )}
          <Link href="/demo?view=owner">Probar como dueño sin iniciar sesión →</Link>
          <Link href="/demo?view=kitchen">Explorar la cocina de prueba →</Link>
        </form>
      </section>
    </main>
  );
}
