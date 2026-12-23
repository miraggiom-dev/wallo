import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("No se encontró el elemento raíz de Wallo.");
}

const root = ReactDOM.createRoot(rootElement);
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  root.render(
    <main
      role="alert"
      style={{
        maxWidth: 640,
        margin: "15vh auto",
        padding: 24,
        lineHeight: 1.6,
      }}
    >
      <h1>Falta configurar Supabase</h1>
      <p>
        Crea <code>apps/frontend/.env</code> a partir de{" "}
        <code>apps/frontend/.env.example</code> y completa{" "}
        <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>.
        Después reinicia el servidor con <code>pnpm dev</code>.
      </p>
    </main>,
  );
} else {
  void import("./App")
    .then(({ default: App }) => {
      root.render(
        <React.StrictMode>
          <App />
        </React.StrictMode>,
      );
    })
    .catch((error: unknown) => {
      console.error("No se pudo iniciar Wallo:", error);
      const message =
        error instanceof Error ? error.message : "Error de inicio inesperado.";
      root.render(
        <main role="alert" style={{ maxWidth: 640, margin: "15vh auto", padding: 24 }}>
          <h1>No se pudo iniciar Wallo</h1>
          <p>{message}</p>
        </main>,
      );
    });
}
