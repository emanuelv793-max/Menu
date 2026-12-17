export const translations = {
  es: {
    nav: {
      ariaLabel: "Secciones principales",
      how: "Cómo funciona",
      include: "Qué incluye",
      pricing: "Precios",
      faq: "FAQ",
    },
    pricing: {
      title: "Precios",
      badge: "Piloto gratis 15 días (sin tarjeta)",
      featuredLabel: "Plan destacado",
      featuredName: "Domus Pro — 39 €/mes",
      featuredCopy: "Todo incluido: menú + pedidos + cocina + caja",
      anchorLabel: "Plan ancla",
      anchorName: "Domus Menu — 15 €/mes",
      anchorCopy: "Solo menú QR (sin pedidos)",
      ctaPrimary: "Activar piloto gratis 15 días",
      ctaSecondary: "Ver demo",
      pdf: "Descargar PDF",
      note: "Domus funciona de forma independiente. No sustituye tu TPV actual y no requiere integraciones para empezar.",
    },
    faq: {
      title: "FAQ",
      items: [
        {
          q: "¿Necesito WiFi?",
          a: "Recomendado, pero el cliente puede usar datos.",
        },
        {
          q: "¿Se integra con POS?",
          a: "Por ahora funciona independiente; integraciones bajo demanda.",
        },
        {
          q: "¿Cuánto tarda en estar listo?",
          a: "Rápido si ya tienes la carta.",
        },
        {
          q: "¿Puedo cambiar productos y precios?",
          a: "Sí, desde el panel.",
        },
        {
          q: "¿Qué pasa si no me convence?",
          a: "Cancelas antes del día 15.",
        },
      ],
    },
    leadForm: {
      labels: {
        name: "Nombre",
        restaurant: "Restaurante",
        city: "Ciudad",
        whatsapp: "WhatsApp",
        tables: "Nº de mesas (aprox.)",
      },
      placeholders: {
        name: "Tu nombre",
        restaurant: "Nombre del restaurante",
        city: "Ciudad",
        whatsapp: "+34 600 000 000",
        tables: "Ej. 18",
      },
      submit: "Activar piloto gratis 15 días",
      helper: "Al enviar se abrirá WhatsApp con el mensaje pre-rellenado.",
      message: (state: {
        name: string;
        restaurant: string;
        city: string;
        whatsapp: string;
        tables: string;
      }) =>
        `Hola, soy ${state.name}. Restaurante: ${state.restaurant} (Ciudad: ${state.city}). Mesas: ${state.tables}. Quiero activar el piloto gratis 15 días de Domus.`,
    },
    toggle: {
      label: "Idioma",
      es: "ES",
      en: "EN",
    },
  },
  en: {
    nav: {
      ariaLabel: "Main sections",
      how: "How it works",
      include: "What's included",
      pricing: "Pricing",
      faq: "FAQ",
    },
    pricing: {
      title: "Pricing",
      badge: "15-day free pilot (no card)",
      featuredLabel: "Featured plan",
      featuredName: "Domus Pro — €39 / month",
      featuredCopy: "All-in: menu + ordering + kitchen + cashier",
      anchorLabel: "Anchor plan",
      anchorName: "Domus Menu — €15 / month",
      anchorCopy: "QR menu only (no ordering)",
      ctaPrimary: "Activate 15-day free pilot",
      ctaSecondary: "View demo",
      pdf: "Download PDF",
      note: "Domus runs independently. It doesn’t replace your POS and doesn’t require integrations to start.",
    },
    faq: {
      title: "FAQ",
      items: [
        {
          q: "Do I need WiFi?",
          a: "Recommended, but guests can use mobile data.",
        },
        {
          q: "Does it integrate with POS?",
          a: "For now it works independently; integrations on request.",
        },
        {
          q: "How long until it’s ready?",
          a: "Fast if you already have the menu.",
        },
        {
          q: "Can I change products and prices?",
          a: "Yes, from the dashboard.",
        },
        {
          q: "What if I’m not convinced?",
          a: "Cancel before day 15.",
        },
      ],
    },
    leadForm: {
      labels: {
        name: "Name",
        restaurant: "Restaurant",
        city: "City",
        whatsapp: "WhatsApp",
        tables: "Tables (approx.)",
      },
      placeholders: {
        name: "Your name",
        restaurant: "Restaurant name",
        city: "City",
        whatsapp: "+34 600 000 000",
        tables: "e.g. 18",
      },
      submit: "Activate 15-day free pilot",
      helper: "Submitting will open WhatsApp with a pre-filled message.",
      message: (state: {
        name: string;
        restaurant: string;
        city: string;
        whatsapp: string;
        tables: string;
      }) =>
        `Hi, I'm ${state.name}. Restaurant: ${state.restaurant} (City: ${state.city}). Tables: ${state.tables}. I want to activate the 15-day free pilot of Domus.`,
    },
    toggle: {
      label: "Language",
      es: "ES",
      en: "EN",
    },
  },
} as const;
