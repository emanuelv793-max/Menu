"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import LeadForm from "./LeadForm";

type Lang = "es" | "en";

type LandingProps = {
  demoHref: string;
  initialLang?: Lang;
};

const LANG_KEY = "domus_lang";

import { ArrowRight, ArrowUpRight, Check, ChefHat, QrCode, ReceiptText } from "lucide-react";
import Brand from "./Brand";
import { translations } from "./copy";
const isLang = (value?: string | null): value is Lang => value === "es" || value === "en";

const readCookie = (name: string) => {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split(";").map((part) => part.trim());
  const found = parts.find((part) => part.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.split("=")[1]) : null;
};

const subscribeLang = (notify: () => void) => {
  window.addEventListener("storage", notify);
  window.addEventListener("domus-language", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("domus-language", notify);
  };
};

const readLang = () => {
  const stored = window.localStorage.getItem(LANG_KEY);
  const cookie = readCookie(LANG_KEY);
  return isLang(stored) ? stored : isLang(cookie) ? cookie : null;
};

export default function Landing({ demoHref, initialLang }: LandingProps) {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => null) ?? initialLang ?? "es";

  const updateLang = (nextLang: Lang) => {
    window.localStorage.setItem(LANG_KEY, nextLang);
    document.cookie = LANG_KEY + "=" + nextLang + "; path=/; max-age=31536000";
    window.dispatchEvent(new Event("domus-language"));
  };

  const t = translations[lang];

  const es = lang === "es";
  const demo = "/demo";
  return (
    <div className="home" lang={lang}>
      <header className="wrap">
        <Brand />
        <nav>
          <a href="#como">{t.nav.how}</a>
          <a href="#precios">{t.nav.pricing}</a>
          <a href="#faq">{es ? "Preguntas" : "FAQ"}</a>
        </nav>
        <button aria-label={es ? "English" : "Español"} onClick={() => updateLang(es ? "en" : "es")}>
          {es ? "EN" : "ES"}
        </button>
        <Link className="btn btn-outline" href="/login">
          {es ? "Acceder" : "Log in"}
          <ArrowUpRight size={17} />
        </Link>
      </header>
      <main>
        <section className="intro wrap" data-enter>
          <div>
            <small>{es ? "Carta QR para restaurantes" : "QR menus for restaurants"}</small>
            <h1>
              {es ? "De la mesa" : "From table"}
              <br />
              <em>{es ? "a la cocina." : "to kitchen."}</em>
            </h1>
            <p>
              {es
                ? "Tus clientes escanean el QR, eligen sus platos y envían el pedido. Tu equipo lo recibe al instante con la mesa y cada detalle."
                : "Guests scan the QR code, choose their dishes and order. The kitchen sees the table number and every request as it comes in."}
            </p>
            <div className="tools">
              <Link className="btn btn-primary" href={demo}>
                {es ? "Probar la demo" : "Try the demo"}
                <ArrowRight size={19} />
              </Link>
              <a className="btn btn-outline" href="#piloto">
                {es ? "Empezar gratis" : "Start free"}
              </a>
            </div>
            <div className="trial">
              <Check size={17} />
              {es ? "15 días gratis · Sin tarjeta" : "15 days free · No card needed"}
            </div>
          </div>
          <div className="showcase">
            <Image priority src="/sample/table.webp" fill sizes="(max-width: 760px) 100vw, 50vw" alt="" />
            <Link className="phone" href={demo}>
              <div className="notch" />
              <div className="row">
                <b>Oliva</b>
                <span>{es ? "Mesa" : "Table"} 08</span>
              </div>
              <Image src="/sample/pizza.webp" alt="" width={300} height={180} />
              <strong>Pizza della casa</strong>
              <p>Mozzarella, {es ? "tomate asado y pepperoni" : "roast tomatoes and pepperoni"}</p>
              <div className="row">
                <b>14,50 €</b>
                <span>−　1　+</span>
              </div>
              <div className="btn btn-primary">
                {es ? "Ver carta" : "View menu"}
                <ArrowRight size={16} />
              </div>
            </Link>
            <Link className="ping" href="/demo?view=kitchen">
              <ChefHat />
              <div>
                <b>{es ? "Nuevo pedido" : "New order"}</b>
                <span>{es ? "Mesa 08 · Cocina" : "Table 08 · Kitchen"}</span>
              </div>
              <Check size={17} />
            </Link>
          </div>
        </section>
        <section id="como" className="band">
          <div className="wrap">
            <h2>{es ? "Un pedido, tres pasos." : "One order, three steps."}</h2>
            <div className="steps">
              {[QrCode, ChefHat, ReceiptText].map((Icon, i) => (
                <div key={i}>
                  <Icon size={34} strokeWidth={1.5} />
                  <h3>
                    {
                      (es
                        ? ["Escanear la carta", "Preparar los platos", "Cerrar la mesa"]
                        : ["Scan the menu", "Prepare the dishes", "Settle the bill"])[i]
                    }
                  </h3>
                  <p>
                    {
                      (es
                        ? [
                            "Cada QR identifica la mesa. El cliente elige los extras y deja sus notas desde el móvil.",
                            "Cocina recibe las comandas en orden y marca cada una cuando está lista para servir.",
                            "Caja reúne los pedidos y permite dividir la cuenta. Puedes exportar las ventas a CSV.",
                          ]
                        : [
                            "Each code identifies the table. Guests choose extras and leave notes on their phones.",
                            "Orders reach the kitchen in sequence. Staff mark each one ready for service.",
                            "See all orders at checkout, split the bill and export sales to CSV.",
                          ])[i]
                    }
                  </p>
                </div>
              ))}
            </div>
            <Link className="btn" href="/demo?view=kitchen">
              {es ? "Probar cocina" : "Try the kitchen"}
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
        <section className="wrap split" id="precios">
          <div>
            <small>{t.nav.pricing}</small>
            <h2>{es ? "Elige tu plan" : "Choose a plan"}</h2>
            <p>{t.pricing.note}</p>
            <a href="/domus_hoja_comercial.pdf" download>
              {t.pricing.pdf} ↓
            </a>
          </div>
          <div>
            {["Menu", "Pro"].map((name, i) => (
              <div className="plan" key={name}>
                <div className="row">
                  <h3>Domus {name}</h3>
                  <b>
                    {i ? 39 : 15} €/{es ? "mes" : "mo"}
                  </b>
                </div>
                <p>{i ? t.pricing.featuredCopy : t.pricing.anchorCopy}</p>
              </div>
            ))}
            <a className="btn btn-primary" href="#piloto">
              {t.pricing.ctaPrimary}
            </a>
          </div>
        </section>
        <section id="faq" className="wrap split">
          <h2>{es ? "Preguntas frecuentes" : "Common questions"}</h2>
          <div>
            {t.faq.items.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="wrap split" id="piloto">
          <div>
            <small>Domus Pro</small>
            <h2>{es ? "Pruébalo 15 días en tu restaurante." : "Try it for 15 days at your restaurant."}</h2>
            <p>{t.pricing.badge}</p>
          </div>
          <LeadForm copy={t.leadForm} />
        </section>
      </main>
      <footer className="wrap">
        <Brand />
        <Link href={process.env.NEXT_PUBLIC_SUPABASE_URL ? demoHref : demo}>
          {es ? "Ver carta del local" : "Restaurant menu"} ↗
        </Link>
      </footer>
    </div>
  );
}
