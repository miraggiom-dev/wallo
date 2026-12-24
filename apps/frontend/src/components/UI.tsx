import { createContext, useContext, forwardRef, useId, useState } from "react";

import type {
  ReactNode,
  CSSProperties,
  InputHTMLAttributes,
  SelectHTMLAttributes,
} from "react";

import {
  UtensilsCrossed,
  Car,
  HeartPulse,
  Tv,
  Zap,
  Wallet,
  Laptop,
  ArrowRightLeft,
  CircleDot,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  AlertTriangle,
  ShoppingCart,
  House,
  BookOpen,
  GraduationCap,
  Plane,
  Gift,
  BriefcaseBusiness,
  PawPrint,
  Coffee,
  Shirt,
  Dumbbell,
  Music,
  Smartphone,
  PiggyBank,
  Banknote,
  Wrench,
  Fuel,
  Bus,
  Bike,
  Clapperboard,
  Baby,
  CircleDollarSign,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { readableAccountColor } from "../store";

export type Theme = "dark" | "light";

export interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

export const CDark = {
  bg: "#0B0914",
  surface: "#150F22",
  surface2: "#1E1630",
  border: "#3A2B56",
  primary: "#A259C4",
  primaryGrad: "linear-gradient(135deg, #A259C4 0%, #7C3AED 100%)",
  text: "#F0EAF8",
  muted: "#A697C4",
  mutedDark: "#7A6996",
  income: "#10B981",
  expense: "#EF4444",
  display: "'Outfit', sans-serif",
  body: "'Plus Jakarta Sans', sans-serif",
  numeric: "'Manrope', sans-serif",
};

export const CLight = {
  bg: "#F4EEFA",
  surface: "#FFFFFF",
  surface2: "#EDE5F5",
  border: "#D8CAE8",
  primary: "#A259C4",
  primaryGrad: "linear-gradient(135deg, #A259C4 0%, #7C3AED 100%)",
  text: "#1C0A32",
  muted: "#6A5580",
  mutedDark: "#8C7A9E",
  income: "#059669",
  expense: "#DC2626",
  display: "'Outfit', sans-serif",
  body: "'Plus Jakarta Sans', sans-serif",
  numeric: "'Manrope', sans-serif",
};

export const C = CDark;

export function useC() {
  const { theme } = useContext(ThemeContext);
  return theme === "light" ? CLight : CDark;
}

// ─── Iconos ────────────────────────────────────────────────────────────────────

export const CATEGORY_ICON_OPTIONS: readonly {
  id: string;
  label: string;
  Icon: LucideIcon;
}[] = [
  { id: "utensils", label: "Comida", Icon: UtensilsCrossed },
  { id: "car", label: "Auto", Icon: Car },
  { id: "health", label: "Salud", Icon: HeartPulse },
  { id: "tv", label: "Entretenimiento", Icon: Tv },
  { id: "services", label: "Servicios", Icon: Zap },
  { id: "wallet", label: "Billetera", Icon: Wallet },
  { id: "laptop", label: "Tecnología", Icon: Laptop },
  { id: "home", label: "Hogar", Icon: House },
  { id: "shopping", label: "Compras", Icon: ShoppingCart },
  { id: "books", label: "Educación", Icon: BookOpen },
  { id: "graduation", label: "Estudios", Icon: GraduationCap },
  { id: "travel", label: "Viajes", Icon: Plane },
  { id: "gift", label: "Regalos", Icon: Gift },
  { id: "work", label: "Trabajo", Icon: BriefcaseBusiness },
  { id: "pets", label: "Mascotas", Icon: PawPrint },
  { id: "coffee", label: "Café", Icon: Coffee },
  { id: "clothing", label: "Ropa", Icon: Shirt },
  { id: "fitness", label: "Ejercicio", Icon: Dumbbell },
  { id: "music", label: "Música", Icon: Music },
  { id: "phone", label: "Teléfono", Icon: Smartphone },
  { id: "savings", label: "Ahorros", Icon: PiggyBank },
  { id: "cash", label: "Efectivo", Icon: Banknote },
  { id: "repairs", label: "Reparaciones", Icon: Wrench },
  { id: "fuel", label: "Combustible", Icon: Fuel },
  { id: "bus", label: "Autobús", Icon: Bus },
  { id: "bike", label: "Bicicleta", Icon: Bike },
  { id: "movies", label: "Cine", Icon: Clapperboard },
  { id: "baby", label: "Familia", Icon: Baby },
  { id: "donations", label: "Donaciones", Icon: CircleDollarSign },
] as const;

const CATEGORY_ICONS: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICON_OPTIONS.map(({ id, Icon }) => [id, Icon]),
);

export function CatIcon({
  name,
  icon,
  size = 18,
}: {
  name: string;
  icon?: string;
  size?: number;
}) {
  const SelectedIcon = icon ? CATEGORY_ICONS[icon] : undefined;
  if (SelectedIcon) return <SelectedIcon size={size} />;

  switch (name) {
    case "Comida":
      return <UtensilsCrossed size={size} />;
    case "Transporte":
      return <Car size={size} />;
    case "Salud":
      return <HeartPulse size={size} />;
    case "Entretenimiento":
      return <Tv size={size} />;
    case "Servicios":
      return <Zap size={size} />;
    case "Salario":
      return <Wallet size={size} />;
    case "Freelance":
      return <Laptop size={size} />;
    case "Transferencia":
      return <ArrowRightLeft size={size} />;
    default:
      return <CircleDot size={size} />;
  }
}

export function CurrencyIcon({
  code,
  size = 18,
}: {
  code: string;
  size?: number;
}) {
  const C = useC();
  const isDark = C === CDark;

  const base: CSSProperties = {
    width: size,
    height: size,
    borderRadius: Math.max(4, size * 0.24),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: size * 0.42,
    fontWeight: 700,
    flexShrink: 0,
    fontFamily: "'Outfit', sans-serif",
    letterSpacing: "-0.02em",
  };

  switch (code) {
    case "USD":
      return (
        <span
          style={{
            ...base,
            background: "#16a34a22",
            color: isDark ? "#4ade80" : "#15803d",
          }}
        >
          $
        </span>
      );
    case "EUR":
      return (
        <span
          style={{
            ...base,
            background: "#2563eb22",
            color: isDark ? "#60a5fa" : "#1d4ed8",
          }}
        >
          €
        </span>
      );
    case "P2P":
      return (
        <span
          style={{
            ...base,
            background: "#16a34a22",
            color: isDark ? "#4ade80" : "#15803d",
          }}
        >
          P2P
        </span>
      );
    default:
      return (
        <span
          style={{
            ...base,
            background: "#A259C422",
            color: "#A259C4",
            fontSize: size * 0.32,
          }}
        >
          Bs.
        </span>
      );
  }
}

export function TxDirIcon({
  type,
  incoming = false,
  size = 20,
}: {
  type: string;
  incoming?: boolean;
  size?: number;
}) {
  const C = useC();
  if (type === "transfer") return <ArrowRightLeft size={size} />;
  if (type === "income" || incoming)
    return <ArrowDownLeft size={size} color={C.income} />;
  return <ArrowUpRight size={size} color={C.expense} />;
}

// ─── Elementos de formulario ──────────────────────────────────────────────────

export function Field({
  label,
  children,
  error,
  htmlFor,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  htmlFor?: string;
}) {
  const C = useC();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        width: "100%",
      }}
    >
      <label
        htmlFor={htmlFor}
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          color: C.muted,
          cursor: htmlFor ? "pointer" : undefined,
        }}
      >
        {label}
      </label>
      {children}
      {error && (
        <p style={{ fontSize: 12, color: C.expense, margin: 0 }}>{error}</p>
      )}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  suffix?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, suffix, style, onFocus, onBlur, id, ...props }, ref) => {
    const C = useC();
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <Field label={label} error={error} htmlFor={inputId}>
        <div style={{ position: "relative", width: "100%" }}>
          <input
            ref={ref}
            id={inputId}
            {...props}
            style={{
              background: error ? `${C.expense}12` : C.surface2,
              border: "none",
              borderRadius: 12,
              padding: "12px 16px",
              color: C.text,
              fontSize: 14,
              fontFamily: C.body,
              width: "100%",
              outline: "none",
              boxSizing: "border-box",
              transition: "background-color 0.2s",
              ...(suffix ? { paddingRight: 40 } : {}),
              ...style,
            }}
            onFocus={(e) => {
              if (!error) e.currentTarget.style.background = C.surface;
              onFocus?.(e);
            }}
            onBlur={(e) => {
              if (!error) e.currentTarget.style.background = C.surface2;
              onBlur?.(e);
            }}
          />
          {suffix && (
            <div
              style={{
                position: "absolute",
                right: 14,
                top: "50%",
                transform: "translateY(-50%)",
                color: C.muted,
                display: "flex",
              }}
            >
              {suffix}
            </div>
          )}
        </div>
      </Field>
    );
  },
);
Input.displayName = "Input";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  children: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, children, style, onFocus, onBlur, id, ...props }, ref) => {
    const C = useC();
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <Field label={label} error={error} htmlFor={selectId}>
        <select
          ref={ref}
          id={selectId}
          {...props}
          style={{
            background: error ? `${C.expense}12` : C.surface2,
            border: "none",
            borderRadius: 12,
            padding: "12px 16px",
            color: C.text,
            fontSize: 14,
            fontFamily: C.body,
            width: "100%",
            outline: "none",
            boxSizing: "border-box",
            appearance: "none",
            cursor: "pointer",
            ...style,
          }}
          onFocus={(e) => {
            if (!error) e.currentTarget.style.background = C.surface;
            onFocus?.(e);
          }}
          onBlur={(e) => {
            if (!error) e.currentTarget.style.background = C.surface2;
            onBlur?.(e);
          }}
        >
          {children}
        </select>
      </Field>
    );
  },
);
Select.displayName = "Select";

// ─── Componentes interactivos y visuales ──────────────────────────────────────

export interface BtnProps {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
  fullWidth?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  style?: CSSProperties;
}

export function Btn({
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  disabled = false,
  onClick,
  type = "button",
  style,
}: BtnProps) {
  const C = useC();

  const bg = disabled
    ? C.border
    : variant === "primary"
      ? C.primaryGrad
      : variant === "danger"
        ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
        : variant === "secondary"
          ? C.surface2
          : "transparent";

  const color = disabled
    ? C.mutedDark
    : variant === "ghost"
      ? C.primary
      : variant === "secondary"
        ? C.text
        : "#fff";

  const border = variant === "ghost" ? `1px solid ${C.border}` : "none";

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      style={{
        background: bg,
        color,
        border,
        borderRadius: 12,
        padding: size === "sm" ? "8px 14px" : "13px 20px",
        fontSize: size === "sm" ? 13 : 14,
        fontWeight: 600,
        fontFamily: C.display,
        cursor: disabled ? "not-allowed" : "pointer",
        width: fullWidth ? "100%" : "auto",
        boxSizing: "border-box",
        transition: "opacity 0.2s",
        opacity: disabled ? 0.6 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const C = useC();
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        boxSizing: "border-box",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: C.surface,
          border: "none",
          borderRadius: 24,
          width: "100%",
          maxWidth: wide ? 640 : 480,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 12px 48px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{ padding: "20px 24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 20,
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 700,
                fontFamily: C.display,
                color: C.text,
              }}
            >
              {title}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar modal"
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: C.surface2,
                border: "none",
                color: C.muted,
                fontSize: 20,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ×
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  const C = useC();
  return (
    <div
      style={{
        background: C.surface,
        borderRadius: 20,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Empty({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
}) {
  const C = useC();
  return (
    <div style={{ textAlign: "center", padding: "48px 24px", color: C.muted }}>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginBottom: 16,
          color: C.mutedDark,
        }}
      >
        {icon}
      </div>
      <p style={{ margin: 0, fontWeight: 600, color: C.text, fontSize: 16 }}>
        {title}
      </p>
      {subtitle && (
        <p style={{ margin: "6px 0 0", fontSize: 14 }}>{subtitle}</p>
      )}
    </div>
  );
}

export function Alert({
  msg,
  type = "error",
}: {
  msg: string;
  type?: "error" | "success";
}) {
  const C = useC();
  if (!msg) return null;

  const color = type === "error" ? C.expense : C.income;

  return (
    <div
      style={{
        background: `${color}18`,
        border: `1px solid ${color}40`,
        borderRadius: 12,
        padding: "12px 16px",
        fontSize: 14,
        color,
      }}
    >
      {msg}
    </div>
  );
}

export function ErrorMarker({
  message,
  right = 12,
  top = 42,
}: {
  message?: string;
  right?: number;
  top?: number | string;
}) {
  const C = useC();
  const [open, setOpen] = useState(false);
  if (!message) return null;

  return (
    <span
      role="img"
      aria-label={message}
      tabIndex={0}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      style={{
        position: "absolute",
        right,
        top,
        transform: "translateY(-50%)",
        color: C.expense,
        display: "flex",
        cursor: "help",
        outline: "none",
      }}
    >
      <AlertTriangle size={17} strokeWidth={2.2} />
      {open && (
        <span
          role="tooltip"
          style={{
            position: "absolute",
            right: 0,
            bottom: "calc(100% + 8px)",
            width: "max-content",
            maxWidth: 260,
            padding: "8px 10px",
            borderRadius: 8,
            background: C.surface,
            border: `1px solid ${C.expense}70`,
            color: C.text,
            fontSize: 12,
            lineHeight: 1.35,
            fontWeight: 500,
            boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
            zIndex: 5,
            pointerEvents: "none",
          }}
        >
          {message}
        </span>
      )}
    </span>
  );
}

export function TxTypeToggle({
  value,
  onChange,
}: {
  value: "income" | "expense";
  onChange: (value: "income" | "expense") => void;
}) {
  const C = useC();
  return (
    <div
      style={{
        display: "flex",
        background: C.surface2,
        borderRadius: 12,
        padding: 4,
        gap: 4,
      }}
    >
      {(["expense", "income"] as const).map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onChange(t)}
          style={{
            flex: 1,
            borderRadius: 8,
            padding: "10px 0",
            fontSize: 14,
            fontWeight: 600,
            border: "none",
            cursor: "pointer",
            transition: "all 0.2s",
            background:
              value === t
                ? t === "expense"
                  ? "#f8717120"
                  : "#34d39920"
                : "transparent",
            color:
              value === t ? (t === "expense" ? C.expense : C.income) : C.muted,
          }}
        >
          {t === "expense" ? "− Gasto" : "+ Ingreso"}
        </button>
      ))}
    </div>
  );
}

export function ColorPicker({
  colors,
  value,
  onChange,
}: {
  colors: string[];
  value: string;
  onChange: (color: string) => void;
}) {
  const C = useC();
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          style={{
            width: 32,
            height: 32,
            borderRadius: 9,
            background: color,
            border: "none",
            cursor: "pointer",
            boxShadow:
              value === color
                ? `0 0 0 2px ${C.surface}, 0 0 0 4px ${color}`
                : "none",
            transform: value === color ? "scale(1.1)" : "scale(1)",
            transition: "all 0.2s",
          }}
        />
      ))}
      <label
        title="Elegir un color personalizado"
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: 32,
          height: 32,
          borderRadius: 9,
          background: readableAccountColor(value),
          border: "none",
          cursor: "pointer",
          boxShadow: !colors.includes(value)
            ? `0 0 0 2px ${C.surface}, 0 0 0 4px ${readableAccountColor(value)}`
            : "none",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            color: "#fff",
            fontSize: 20,
            fontWeight: 700,
            lineHeight: 1,
            textShadow: "0 1px 3px #000",
            pointerEvents: "none",
          }}
        >
          +
        </span>
        <input
          type="color"
          aria-label="Elegir un color personalizado"
          value={value}
          onChange={(event) =>
            onChange(readableAccountColor(event.target.value))
          }
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: 0,
            cursor: "pointer",
          }}
        />
      </label>
    </div>
  );
}

export function EyeToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  const C = useC();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? "Ocultar" : "Mostrar"}
      style={{
        position: "absolute",
        right: 10,
        top: "50%",
        transform: "translateY(-50%)",
        background: "none",
        border: "none",
        borderRadius: 8,
        color: C.muted,
        padding: 4,
        cursor: "pointer",
        display: "flex",
      }}
    >
      {visible ? <Eye size={18} /> : <EyeOff size={18} />}
    </button>
  );
}

export function Divider({ text }: { text?: string }) {
  const C = useC();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        color: C.mutedDark,
        margin: "16px 0",
      }}
    >
      <div style={{ flex: 1, height: 1, background: C.border }} />
      {text && <span style={{ fontSize: 12, fontWeight: 500 }}>{text}</span>}
      <div style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}
