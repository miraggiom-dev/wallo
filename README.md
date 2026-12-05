# Wallo

## Gestor de finanzas personales

Wallo es una aplicación web para registrar ingresos, gastos y transferencias entre cuentas en distintas monedas. El dashboard convierte los balances a USD y VES usando tasas de prueba, mientras que cada movimiento actualiza el saldo de su cuenta.

> Estado actual: autenticación, cuentas, categorías, movimientos y transferencias usan Supabase. `localStorage` conserva una copia local y permite importar los datos antiguos del usuario; las tasas de cambio siguen hardcodeadas para pruebas.

## Características principales

### 1. Cuentas y monedas

- Cuentas en VES, USD, EUR y USDT.
- Saldos iniciales y colores personalizados.
- Conversión entre monedas con tasas configuradas localmente.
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

Las cuentas, categorías y movimientos se cargan por usuario autenticado. Los movimientos y transferencias se guardan con funciones RPC que actualizan los saldos en la misma operación. Al iniciar sesión, la app importa los movimientos locales que falten sin volver a aplicar sus cambios a los saldos ya migrados.

## Arquitectura

```text
apps/frontend/src/
├── components/   Componentes visuales reutilizables y modales
├── views/        Pantallas de autenticación, dashboard y gestión
├── App.tsx       Estado global, sesión y navegación
├── store.ts      Caché local, conversiones y reglas de saldo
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

Las reglas financieras compartidas están en `apps/frontend/src/store.ts`, especialmente `transactionBalanceDelta`, que calcula el efecto de una transacción sobre una cuenta.

## Supabase y migraciones

La configuración local de Supabase vive en `supabase/config.toml`; las migraciones crean las tablas financieras, las políticas RLS y las RPCs de movimientos y transferencias.

La base remota ya tiene tablas creadas manualmente. Antes de aplicar cambios, compara el esquema remoto con `20261205020000_create_financial_schema.sql`. Para extender la base existente, revisa y ejecuta `20261205021000_secure_financial_data.sql` desde el SQL Editor de Supabase; agrega las columnas de comisión que faltan, actualiza la vista, siembra categorías y crea las políticas y RPCs. Si ya aplicaste esa migración, aplica después `20261205022000_fix_transfer_rate_trigger.sql` para que la validación de tasas pueda leer los movimientos creados por la RPC bajo RLS. No ejecutes la migración inicial sobre una base que ya contiene esas tablas.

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
pnpm dev:frontend
```

La aplicación estará disponible en `http://localhost:5173`.

## Comandos

```bash
pnpm dev:frontend
pnpm --dir apps/frontend run typecheck
pnpm --dir apps/frontend run test
pnpm --dir apps/frontend run build
```

Antes de subir cambios:

```bash
pnpm --dir apps/frontend run typecheck
pnpm --dir apps/frontend run test
pnpm --dir apps/frontend run build
```

## Variables de entorno

Configura estas variables en `apps/frontend/.env` para conectar el cliente:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

No subas nunca un archivo `.env` con valores reales.
Añade `http://localhost:5173` y la URL de producción a las redirecciones permitidas de Supabase Auth para los enlaces de confirmación y recuperación.

## Próximos pasos

- Aplicar y verificar las migraciones en Supabase antes de probar escrituras.
- Probar registros, movimientos, categorías y transferencias con dos usuarios para confirmar el aislamiento RLS.
- Obtener tasas desde una API mediante una función de servidor.
- Añadir migraciones y validación de esquema para los datos existentes.
- Implementar la eliminación permanente del usuario mediante una función segura del servidor.

## Licencia

Proyecto privado en desarrollo.
