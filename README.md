# Wallo

## 1. Descripción del proyecto

Wallo es una aplicación web de finanzas personales para organizar cuentas, ingresos, gastos y transferencias en distintas monedas. Cada usuario administra su propia información financiera y puede consultar balances y movimientos desde un panel central.

La aplicación utiliza Supabase para la autenticación y el almacenamiento de los datos. Las tasas de cambio se mantienen en la base de datos para que las conversiones reflejen los valores configurados para Wallo.

## 2. Objetivos del sistema

- Centralizar la información de cuentas y movimientos personales.
- Facilitar el seguimiento de ingresos, gastos y transferencias.
- Mostrar balances en distintas monedas y sus equivalencias.
- Mantener un historial financiero asociado a cada usuario.
- Proteger los datos mediante autenticación y controles de acceso en la base de datos.

## 3. Tecnologías utilizadas

| Tecnología | Aplicación dentro del sistema |
| --- | --- |
| React | Interfaz de usuario de la aplicación web. |
| TypeScript | Tipado estático de la interfaz y la lógica de la aplicación. |
| Vite | Herramienta de construcción del frontend. |
| Tailwind CSS | Estilos y presentación visual. |
| Supabase Auth | Autenticación y administración de sesiones. |
| Supabase / PostgreSQL | Persistencia de cuentas, movimientos, categorías y tasas. |
| PostgreSQL RPC | Operaciones financieras que actualizan movimientos y balances de forma transaccional. |
| Vitest | Pruebas automatizadas de la lógica del frontend. |
| Vercel | Plataforma prevista para publicar la aplicación web. |

## 4. Arquitectura general

Wallo se compone de una aplicación web y servicios administrados por Supabase:

- **Frontend:** presenta las vistas de autenticación, el panel financiero y las herramientas para administrar cuentas y movimientos.
- **Autenticación:** Supabase Auth administra el registro, el inicio de sesión, la recuperación de contraseña y la sesión del usuario.
- **Persistencia:** PostgreSQL almacena los datos financieros y las tasas de cambio.
- **Operaciones financieras:** las funciones RPC ejecutan las operaciones que requieren actualizar movimientos y balances de forma coordinada.
- **Control de acceso:** las políticas RLS restringen el acceso a la información según el usuario autenticado.

## 5. Funcionalidades principales

### 5.1. Autenticación y perfil

- Registro e inicio de sesión.
- Recuperación y actualización de contraseña.
- Administración de la sesión mediante Supabase Auth.
- Perfil asociado a la identidad del usuario.

### 5.2. Cuentas

- Creación y administración de cuentas personales.
- Cuentas en VES, USD, EUR y P2P.
- Balance, nombre y color asociados a cada cuenta.
- Consulta de movimientos relacionados con una cuenta.

### 5.3. Ingresos y gastos

- Registro de ingresos y gastos.
- Asociación de movimientos con cuentas y categorías.
- Edición y eliminación de movimientos.
- Actualización del balance de la cuenta según cada movimiento.
- Validación de saldo disponible y registro de comisiones aplicables.

### 5.4. Transferencias

- Transferencias entre cuentas del mismo usuario.
- Conversión entre monedas según las tasas configuradas.
- Registro de la cuenta de origen, cuenta de destino y monto recibido.
- Actualización coordinada de los balances involucrados.

### 5.5. Categorías

- Categorías para organizar ingresos y gastos.
- Administración de categorías personalizadas por usuario.
- Uso de categorías en el historial y los resúmenes financieros.

### 5.6. Panel y tasas de cambio

- Resumen de cuentas y actividad financiera.
- Consulta de balances y equivalencias entre monedas.
- Tasas de USD, EUR y P2P expresadas en VES y almacenadas en Supabase.
- P2P se maneja como una moneda independiente, con una tasa propia.

## 6. Reglas de negocio

- Cada cuenta y movimiento financiero pertenece a un usuario.
- Los datos financieros se cargan desde Supabase; no se usan cuentas, transacciones ni tasas de demostración.
- Los ingresos y gastos afectan el balance de la cuenta asociada.
- Una transferencia actualiza la cuenta de origen y la cuenta de destino como parte de la misma operación financiera.
- Las conversiones utilizan las tasas configuradas en la base de datos.
- VES, USD, EUR y P2P son códigos de moneda distintos; P2P no equivale automáticamente a USD.
- La preferencia visual del tema se conserva localmente en el navegador; los datos financieros y la sesión se administran mediante Supabase.

## 7. Seguridad y privacidad

- Supabase Auth identifica al usuario y administra su sesión.
- Las políticas de seguridad a nivel de fila (RLS) limitan el acceso a los datos del usuario autenticado.
- Las operaciones financieras críticas se ejecutan mediante funciones de base de datos.
- El acceso a las tasas de cambio se restringe a usuarios autenticados.
- El frontend utiliza la clave publicable de Supabase; las credenciales privilegiadas no forman parte de la aplicación cliente.

## 8. Servicios e infraestructura

- **Supabase Auth:** autenticación, recuperación de contraseña y sesiones.
- **Supabase Database:** almacenamiento de los datos financieros y tasas de cambio.
- **Supabase RPC:** operaciones transaccionales para movimientos y transferencias.
- **Vercel:** plataforma de publicación prevista para el frontend.
