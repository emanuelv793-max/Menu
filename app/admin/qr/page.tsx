"use client";
import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useRestaurant } from "../_components/Restaurant";

export default function QrPage() {
  const { slug, name } = useRestaurant();
  const [table, set] = useState("");
  const [message, notify] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = new URL("/r/" + encodeURIComponent(slug), window.location.origin);
  if (table.trim()) target.searchParams.set("table", table.trim());
  function download() {
    const a = document.createElement("a");
    a.href = canvas.current!.toDataURL();
    a.download = "mesa-" + (table.trim() || "carta") + ".png";
    a.click();
  }
  return (
    <main className="container">
      <section className="hero">
        <div className="hero-card">
          <h1 className="hero-title">Mesas QR</h1>
          <p className="hero-copy">
            Indica la mesa para que aparezca al abrir la carta. Déjala en blanco para crear un código general.
          </p>
          <label>
            Mesa
            <input
              className="input"
              placeholder="Ej. Terraza 4"
              value={table}
              onChange={(e) => {
                set(e.target.value);
                notify("");
              }}
            />
          </label>
          <div className="tools">
            <button className="btn btn-primary" onClick={download}>
              Descargar PNG
            </button>
            <button
              className="btn btn-outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(target.href);
                  notify("Enlace copiado");
                } catch {
                  notify("Copia el enlace desde la vista previa.");
                }
              }}
            >
              Copiar enlace
            </button>
          </div>
          <p role="status">{message}</p>
        </div>
        <div className="hero-card qr">
          <h2>{name}</h2>
          <QRCodeCanvas
            value={target.href}
            size={768}
            marginSize={4}
            ref={canvas}
            style={{ width: "min(100%,320px)", height: "auto" }}
          />
          <strong>{table.trim() ? "Mesa " + table.trim() : "Carta general"}</strong>
          <a target="_blank" href={target.href}>
            {target.href}
          </a>
        </div>
      </section>
    </main>
  );
}
