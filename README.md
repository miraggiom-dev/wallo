# Wallo

## Gestor de finanzas personales

Wallo es una aplicación web para registrar ingresos, gastos y transferencias entre cuentas en distintas monedas. El dashboard convierte los balances a USD y VES usando tasas de prueba, mientras que cada movimiento actualiza el saldo de su cuenta.

> Estado actual: prototipo local. Los datos se guardan en el navegador mediante `localStorage` y las tasas de cambio están hardcodeadas para pruebas.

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

### 4. Autenticación de demostración

- Registro e inicio de sesión local.
- Cambio y recuperación de contraseña para pruebas.
- Tema claro y oscuro.

La autenticación actual no está diseñada para producción: las credenciales se almacenan localmente. La migración prevista es Supabase Auth y una base de datos con reglas RLS.

## Arquitectura

```text
src/
├── components/   Componentes visuales reutilizables y modales
├── views/        Pantallas de autenticación, dashboard y gestión
├── assets/       Logos e imágenes
├── App.tsx       Estado global, sesión y navegación
├── store.ts      Persistencia local, conversiones y reglas de saldo
├── types.ts      Tipos del dominio
└── main.tsx      Punto de entrada de React
```

El flujo principal es:

```text
Vista React -> AppContext -> estado React -> localStorage
```

Las reglas financieras compartidas están en `src/store.ts`, especialmente `transactionBalanceDelta`, que calcula el efecto de una transacción sobre una cuenta.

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
pnpm dev         # servidor de desarrollo
pnpm typecheck   # comprobación de TypeScript
pnpm test        # pruebas unitarias
pnpm build       # compilación de producción
pnpm preview     # vista previa de producción
pnpm format      # formateo con oxfmt
```

Antes de subir cambios:

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm format
```

## Usuario demo

La primera ejecución crea un usuario de demostración:

```text
Correo: demo@wallo.app
Contraseña: wallo123
```

Estas credenciales son únicamente para desarrollo y deben eliminarse o sustituirse antes de publicar una versión real.

## Variables de entorno

Actualmente no son necesarias. Se incluye `.env.example` para preparar la futura integración con Supabase:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

No subas nunca un archivo `.env` con valores reales.

## Próxima migración a producción

- Reemplazar la autenticación local por Supabase Auth.
- Guardar usuarios, cuentas y movimientos en Supabase.
- Aplicar políticas RLS por `user_id`.
- Obtener tasas desde una API mediante una función de servidor.
- No guardar contraseñas ni sesiones sensibles en `localStorage`.
- Añadir migraciones y validación de esquema para los datos existentes.

## Licencia

Proyecto privado en desarrollo.
