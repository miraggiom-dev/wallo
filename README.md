# Wallo

## Gestor de finanzas personales

Wallo es una aplicación web para registrar ingresos, gastos y transferencias entre cuentas en distintas monedas. El dashboard convierte los balances a USD y VES con tasas guardadas en Supabase, mientras que cada movimiento actualiza el saldo de su cuenta.

> Los datos financieros están en Supabase. La app usa `localStorage` solo para la preferencia visual; Supabase Auth conserva la sesión.

## Características principales

### 1. Cuentas y monedas

- Cuentas en VES, USD, EUR y P2P.
- Saldos iniciales y colores personalizados.
- Conversión entre monedas con tasas configuradas en Supabase.
- Historial por cuenta.

### 2. Movimientos

- Registro de ingresos y gastos.
- Categorías y subcategorías personalizadas.
- Edición y eliminación con actualización del saldo.
- Validación de saldo insuficiente.
- Comisiones bancarias para gastos en VES.

### 3. Transferencias

- Transferencias entre cuentas del usuario.
- Conversión automática entre monedas.
- Registro de cuenta origen, cuenta destino e importe recibido.
- Validación de saldo disponible.

### 4. Autenticación

- Registro e inicio de sesión con Supabase Auth.
- Recuperación y cambio de contraseña con enlaces de Supabase.
- La sesión se administra con el cliente de Supabase; la aplicación no guarda contraseñas.
- Tema claro y oscuro.

Las cuentas, categorías y movimientos se cargan desde Supabase para el usuario autenticado. Los movimientos y transferencias se guardan con funciones RPC que actualizan los saldos en la misma operación. Las tasas de conversión son globales y se leen de `exchange_rates`; la app no usa valores de prueba ni tasas predeterminadas.

## Arquitectura

```text
apps/frontend/src/
├── components/   Componentes visuales reutilizables y modales
├── views/        Pantallas de autenticación, dashboard y gestión
├── App.tsx       Estado global, sesión y navegación
├── store.ts      Formato, conversiones y reglas de saldo
├── types.ts      Tipos del dominio
└── lib/          Servicios de Supabase Auth, cuentas, categorías y movimientos
```

La autenticación, las cuentas y el resto de datos financieros siguen flujos distintos:

```text
Formularios -> Supabase Auth -> sesión de Supabase
Vistas -> AppContext -> cuentas -> Supabase
Vistas -> AppContext -> movimientos/categorías -> Supabase
Supabase -> RPCs transaccionales -> movimientos/transferencias y saldos
```

El workspace solo contiene `apps/frontend`; no hay un servidor backend Node local. El frontend se conecta directamente a Supabase para Auth, base de datos y RPCs. `supabase/config.toml` configura Supabase CLI, pero no inicia un proyecto local por sí solo.

Las reglas financieras compartidas están en `apps/frontend/src/store.ts`, especialmente `transactionBalanceDelta`, que calcula el efecto de una transacción sobre una cuenta.

## Supabase y migraciones

La configuración local de Supabase vive en `supabase/config.toml`; las migraciones crean las tablas financieras, las políticas RLS, las RPCs de movimientos y transferencias, y la tabla `exchange_rates`.

La migración `20261223000000_exchange_rates.sql` crea tasas globales para USD, EUR y P2P expresadas en VES, con lectura para usuarios autenticados y sin tasas ficticias iniciales. Después aplica `20261223010000_rename_currency_to_p2p.sql` para actualizar el esquema y los registros que todavía usen el código anterior. Registra o actualiza las tres tasas desde Supabase; la app muestra un error si falta alguna o no es positiva.

La base remota ya tiene tablas creadas manualmente. Antes de aplicar cambios, compara el esquema remoto con `20261205020000_create_financial_schema.sql`. Para extender la base existente, revisa y ejecuta `20261205021000_secure_financial_data.sql` desde el SQL Editor de Supabase; agrega las columnas de comisión que faltan, actualiza la vista, siembra categorías y crea las políticas y RPCs. Si ya aplicaste esa migración, aplica después `20261205022000_fix_transfer_rate_trigger.sql` para que la validación de tasas pueda leer los movimientos creados por la RPC bajo RLS. Aplica también `20261223000000_exchange_rates.sql`, luego `20261223010000_rename_currency_to_p2p.sql`, y registra en `exchange_rates` las tasas actuales de USD, EUR y P2P expresadas en VES. No ejecutes la migración inicial sobre una base que ya contiene esas tablas.

## Tecnologías

- React 19
- TypeScript
- Vite
- Tailwind CSS
- lucide-react
- Vitest
- pnpm

## Requisitos

- Node.js 22 o superior
- pnpm 10 o superior

## Instalación

```bash
pnpm install
pnpm dev
```

La aplicación estará disponible en `http://localhost:5173`.

## Comandos

```bash
pnpm dev:frontend
pnpm typecheck
pnpm test
pnpm build
```

Antes de subir cambios:

```bash
pnpm typecheck
pnpm test
pnpm build
```

## Variables de entorno

Configura estas variables en `apps/frontend/.env` para conectar el cliente:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

Puedes crear el archivo desde PowerShell con `Copy-Item apps\frontend\.env.example apps\frontend\.env`, completar los valores desde la configuración API de tu proyecto Supabase y reiniciar `pnpm dev`. Usa la clave publicable/anon, nunca la `service_role`. `.env` está excluido de Git.
Añade `http://localhost:5173` y la URL de producción a las redirecciones permitidas de Supabase Auth para los enlaces de confirmación y recuperación.

## Próximos pasos

- Aplicar y verificar las migraciones en Supabase antes de probar escrituras.
- Probar registros, movimientos, categorías y transferencias con dos usuarios para confirmar el aislamiento RLS.
- Obtener tasas desde una API mediante una función de servidor.
- Añadir migraciones y validación de esquema para los datos existentes.
- Implementar la eliminación permanente del usuario mediante una función segura del servidor.

## Licencia

Proyecto privado en desarrollo.
