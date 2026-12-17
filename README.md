# Domus · v2

## Probar la rama en un entorno independiente

Usa una copia de pruebas de Supabase que ya tenga la carta, la caja y los modificadores.
Comprueba que existen `orders.session_id` y el índice único parcial `table_sessions_open_unique`
de `supabase/migrations/20260203_add_cashier.sql`. El esquema inicial por sí solo no basta.

1. Aplica [la migración de pedidos](supabase/migrations/20261217000000_place_order.sql) en esa copia. Revoca la inserción directa de pedidos para anon y authenticated. No la apliques en una base compartida con clientes antiguos que dependan de esos permisos.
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
```

3) Prepara la base de pruebas como se indica arriba.

4) En Supabase Auth, habilita Email/Password y crea un usuario para cocina.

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
- `/login` login cocina
- `/menu.pdf` carta completa (referencia)

## Notas
- El cliente puede pedir sin iniciar sesión a través de /api/orders.
- El panel de cocina requiere login.
