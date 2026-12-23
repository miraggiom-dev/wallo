import { useContext } from "react";
import type { ReactNode } from "react";
import type { AppView } from "../types";
import { useC, ThemeContext } from "./UI";
import {
  LayoutDashboard,
  ArrowRightLeft,
  CreditCard,
  Settings,
  Tags,
  Sun,
  Moon,
} from "lucide-react";
import walloLogo from "@/assets/wallo-logo-letter.JPG";

interface NavItem {
  id: AppView;
  label: string;
  icon: ReactNode;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: "dashboard", label: "Inicio", icon: <LayoutDashboard size={20} /> },
  {
    id: "transactions",
    label: "Movimientos",
    icon: <ArrowRightLeft size={20} />,
  },
  { id: "accounts", label: "Cuentas", icon: <CreditCard size={20} /> },
  { id: "categories", label: "Categorías", icon: <Tags size={20} /> },
  { id: "settings", label: "Ajustes", icon: <Settings size={20} /> },
];

function ThemeToggle({ small = false }: { small?: boolean }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const C = useC();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Modo claro" : "Modo oscuro"}
      style={{
        width: small ? 32 : 36,
        height: small ? 32 : 36,
        borderRadius: "50%",
        border: `1px solid ${C.border}`,
        background: C.surface2,
        color: C.muted,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        transition: "all 0.2s",
      }}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

interface LayoutProps {
  children: ReactNode;
  view: AppView;
  setView: (view: AppView) => void;
  userEmail: string;
  userName: string;
}

export function Layout({
  children,
  view,
  setView,
  userEmail,
  userName,
}: LayoutProps) {
  const C = useC();
  const { theme } = useContext(ThemeContext);

  const navView: AppView = (
    [
      "dashboard",
      "transactions",
      "accounts",
      "categories",
      "settings",
    ] as AppView[]
  ).includes(view)
    ? view
    : "dashboard";

  const surfaceBg = theme === "dark" ? "#0F0C1A" : "#FAF7FD";
  const userInitial = (userName || userEmail || "U")[0].toUpperCase();

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: C.bg,
        width: "100%",
      }}
    >
      {/* Barra lateral para escritorio */}
      <aside
        className="hidden md:flex flex-col shrink-0 sticky top-0 h-screen z-20"
        style={{
          width: 232,
          background: surfaceBg,
          borderRight: `1px solid ${C.border}`,
        }}
      >
        <div
          style={{
            padding: "24px 20px 28px",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <img
            src={walloLogo}
            alt="wallo"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              objectFit: "cover",
            }}
          />
          <span
            style={{
              fontSize: 20,
              fontWeight: 700,
              fontFamily: C.display,
              fontStyle: "italic",
              color: C.text,
            }}
          >
            wallo
          </span>
        </div>

        <nav
          style={{
            flex: 1,
            padding: "0 12px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {NAV_ITEMS.map((item) => {
            const active = navView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: "none",
                  cursor: "pointer",
                  width: "100%",
                  textAlign: "left",
                  background: active ? `${C.primary}18` : "transparent",
                  color: active ? C.primary : C.muted,
                  fontSize: 14,
                  fontWeight: 600,
                  fontFamily: C.body,
                  transition: "all 0.2s",
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          style={{
            borderTop: `1px solid ${C.border}`,
            margin: "12px 12px 0",
            padding: "16px 8px 20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: `${C.primary}22`,
                color: C.primary,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {userInitial}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 600,
                  color: C.text,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {userName || userEmail}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: 11,
                  color: C.muted,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {userEmail}
              </p>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Área principal de contenido */}
      <main className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Encabezado para móviles */}
        <header
          className="flex md:hidden items-center justify-between sticky top-0 z-10"
          style={{
            padding: "14px 20px",
            background: surfaceBg,
            borderBottom: `1px solid ${C.border}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img
              src={walloLogo}
              alt="wallo"
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                objectFit: "cover",
              }}
            />
            <span
              style={{
                fontSize: 18,
                fontWeight: 700,
                fontFamily: C.display,
                fontStyle: "italic",
                color: C.text,
              }}
            >
              wallo
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ThemeToggle small />
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: `${C.primary}22`,
                color: C.primary,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {userInitial}
            </div>
          </div>
        </header>

        <div className="flex-1 p-6 pb-24 md:pb-6 box-border max-w-full">
          {children}
        </div>

        {/* Navegación flotante inferior para móviles */}
        <nav
          className="flex md:hidden fixed z-20"
          style={{
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            width: "calc(100% - 40px)",
            maxWidth: 420,
            background:
              theme === "dark"
                ? "rgba(21, 15, 34, 0.72)"
                : "rgba(244, 238, 250, 0.82)",
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            border: `1px solid rgba(162, 89, 196, ${theme === "dark" ? "0.18" : "0.25"})`,
            borderRadius: 999,
            padding: "6px",
            boxShadow:
              theme === "dark"
                ? "0 8px 32px rgba(0,0,0,0.45), 0 1px 0 rgba(255,255,255,0.04) inset"
                : "0 8px 32px rgba(162,89,196,0.15), 0 1px 0 rgba(255,255,255,0.7) inset",
          }}
        >
          {NAV_ITEMS.map((item) => {
            const active = navView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 4,
                  padding: "8px 4px",
                  border: "none",
                  borderRadius: 999,
                  cursor: "pointer",
                  background: active
                    ? "rgba(162, 89, 196, 0.22)"
                    : "transparent",
                  color: active ? C.primary : C.mutedDark,
                  fontSize: 11,
                  fontWeight: active ? 600 : 500,
                  fontFamily: C.body,
                  transition: "all 0.2s ease",
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </main>
    </div>
  );
}
