# Domus · v2

## Demo local sin credenciales

Con Node 20.9 o posterior, ejecuta `npm ci` y `npm run dev`. Visita [la demo](http://localhost:3000/demo).
Añade un plato y confirma el pedido simulado. Cambia a Cocina en la barra superior para prepararlo, marcarlo como listo y entregarlo. La demo conserva el carrito en el navegador. Los tickets de prueba se reinician al recargar la página.

## Primer restaurante

Lee [la guía para sala, cocina y caja](SERVICIO.md). Prueba [Sala en la demo local](http://localhost:3000/demo?view=sala).

Para un proyecto de Supabase **nuevo y vacío**, usa en orden `supabase/schema.sql`, `supabase/migrations/20261217000000_place_order.sql`, `supabase/migrations/20261217000100_record_payment.sql` y `supabase/migrations/20261217000200_sala.sql`. El esquema inicial actualizado ya incluye las columnas de caja y el índice de productos. No ejecutes también las migraciones históricas. Crea el registro de restaurante con su nombre y slug en `restaurants`. Configura usuarios, carta y variables como se indica abajo. Esta versión presupone un solo local por proyecto.

## Probar la rama en un entorno independiente

Usa una copia de pruebas de Supabase que ya tenga la carta, la caja y los modificadores.
Comprueba que existen `orders.session_id` y el índice único parcial `table_sessions_open_unique`
de `supabase/migrations/20260203_add_cashier.sql`. El esquema inicial por sí solo no basta.

1. Aplica [la migración de pedidos](supabase/migrations/20261217000000_place_order.sql) en esa copia. Revoca la inserción directa de pedidos para anon y authenticated. No la apliques en una base compartida con clientes antiguos que dependan de esos permisos.
   A continuación aplica [la migración de caja](supabase/migrations/20261217000100_record_payment.sql). Requiere la función `is_staff()` de la migración de roles de 20260205 y permisos de lectura y escritura del personal en las tablas de caja. Esta función registra un cobro ya realizado. No procesa tarjetas.
   Aplica también [los avisos de Sala](supabase/migrations/20261217000200_sala.sql) antes de usar los tableros. En instalaciones antiguas, revisa las políticas permisivas de acceso a pedidos y sesiones antes de conectar clientes reales.
2. Configura las dos variables públicas de Supabase y `SUPABASE_SERVICE_ROLE_KEY` solo en el servidor, todas del mismo entorno. Sin la clave de servidor la API devuelve 503. Nunca publiques la clave ni la guardes en Git.
3. Ejecuta `npm ci`, `npm test`, `npm run lint` y `npm run build`. Las pruebas usan PostgreSQL en memoria y datos ficticios.
4. Con `npm run dev`, abre `/r/<slug>`, pide dos platos con cambios distintos y comprueba su detalle en cocina y el total en caja.

La API acepta hasta 100 líneas y cantidades enteras de 1 a 999 por línea.
Antes de usar varios locales en producción, revisa las políticas de lectura y actualización del personal por restaurante.


App Next.js para restaurante con pedidos en mesa y panel de cocina en tiempo real.

## Funcionalidades
- Cliente: menú por categorías, carrito y envío de pedidos.
- Cocina: panel en tiempo real con estados (nuevo, preparando, listo).
- Login de cocina con Supabase Auth (email/password).

## Requisitos
- Cuenta de Supabase (gratuita).
- Node.js 20.9+.

## Configuración local
1) Instala dependencias:
```
npm install
```

2) Crea `.env.local` en la raíz con:
```
NEXT_PUBLIC_SUPABASE_URL=... 
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG=domus
```

3) Prepara la base de pruebas como se indica arriba.

4) En Supabase Auth, habilita Email/Password y crea un usuario para cocina. Asígnale el rol `staff` o `admin` en `user_roles`. El panel usa el restaurante indicado por `NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG` o el único restaurante disponible.

5) Ejecuta la app:
```
npm run dev
```

## Producción (Vercel)
- Agrega las mismas variables de entorno en Vercel:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (solo servidor)
- Despliega el repo.

## Rutas
- `/` presentación comercial
- `/r/[slug]` carta del restaurante
- `/admin` cocina (protegido)
- `/admin/sala` sala
- `/admin/cashier` caja
- `/login` acceso del personal
- `/menu.pdf` carta completa (referencia)

## Notas
- El cliente puede pedir sin iniciar sesión a través de /api/orders.
- El panel de cocina requiere login.

### Probar como dueño desde un móvil

Abre `/demo?view=owner` y pulsa **Guía**. No requiere credenciales. Prueba en una misma pestaña el recorrido Carta → Cocina → Sala → Dueño → Caja → Datos. Los cambios de precio y disponibilidad afectan solo a esta demo. El QR de prueba abre otra simulación si lo escaneas en otro dispositivo.

Para acceder al panel real, entra en `/login` con un usuario de Supabase que tenga rol `admin`. El panel abre en Cocina. El rol `staff` permite usar Cocina, Sala y Caja. La demo y los datos de producción están separados.
