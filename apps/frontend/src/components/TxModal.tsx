import { useState, useContext, useRef } from "react";
import type { CSSProperties } from "react";
import { Globe2, Landmark } from "lucide-react";
import { AppContext } from "../App";
import { Input, Btn, Alert, useC, CatIcon, CurrencyIcon } from "./UI";
import {
  CURRENCIES,
  uid,
  today,
  convertCurrency,
  fmtCurrency,
  fmtVES,
  fmtUSD,
  formatAmountInput,
  toVES,
  toUSD,
  transactionBalanceDelta,
  readableAccountColor,
} from "../store";
import type { Currency, Transaction } from "../types";
import { getErrorMessage } from "../lib/errors";

// Tecla del teclado numérico.
interface NumKeyProps {
  label: string;
  onPress: () => void;
  accent?: boolean;
  accentColor?: string;
  muted?: boolean;
  C: ReturnType<typeof useC>;
}

function NumKey({
  label,
  onPress,
  accent,
  accentColor,
  muted,
  C,
}: NumKeyProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      style={{
        height: 42,
        borderRadius: 12,
        border: "none",
        background: accent
          ? (accentColor ?? C.primary)
          : muted
            ? "transparent"
            : C.surface2,
        color: accent ? "#fff" : muted ? C.primary : C.text,
        fontSize: label.length > 1 ? 14 : 18,
        fontWeight: accent ? 700 : 600,
        fontFamily: C.numeric,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: accent ? `0 4px 16px ${accentColor ?? C.primary}55` : "none",
      }}
    >
      {label === "⌫" ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
          <line x1="18" y1="9" x2="12" y2="15" />
          <line x1="12" y1="9" x2="18" y2="15" />
        </svg>
      ) : label === "✓" ? (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        label
      )}
    </button>
  );
}

function fmtDateDisplay(dateStr: string): string {
  if (!dateStr) return "Hoy";
  const [y, m, d] = dateStr.split("-");
  const t = new Date(Number(y), Number(m) - 1, Number(d));
  const isToday = t.toDateString() === new Date().toDateString();
  if (isToday) return "Hoy";
  return t.toLocaleDateString("es-VE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const CHEVRON_RIGHT = (color: string) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2.2"
    strokeLinecap="round"
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
const CHEVRON_DOWN = (color: string) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2.2"
    strokeLinecap="round"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

// ─── Formulario de movimiento ─────────────────────────────────────────────────
export function TxModal({
  onClose,
  initialType = "expense",
  editTxId,
}: {
  onClose: () => void;
  initialType?: "income" | "expense";
  editTxId?: string;
}) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const dateRef = useRef<HTMLInputElement>(null);

  const existing = editTxId
    ? ctx.transactions.find((t) => t.id === editTxId)
    : undefined;

  const [type, setType] = useState<"income" | "expense">(
    existing
      ? existing.type === "transfer"
        ? "expense"
        : existing.type
      : initialType,
  );
  const [rawAmount, setRawAmount] = useState(
    existing ? String(existing.amount) : "0",
  );
  const [currency, setCurrency] = useState<Currency>(
    existing?.currency ?? "USD",
  );
  const [accountId, setAccountId] = useState(existing?.accountId ?? "");
  const [category, setCategory] = useState(existing?.category ?? "");
  const [subcategory, setSubcategory] = useState(existing?.subcategory ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [date, setDate] = useState(existing?.date ?? today());
  const [error, setError] = useState("");

  // Estado de apertura de los selectores.
  const [showAcctPicker, setShowAcctPicker] = useState(false);
  const [acctPickerScope, setAcctPickerScope] = useState<
    "nacional" | "internacional" | null
  >(null);
  const [showCatPicker, setShowCatPicker] = useState(false);
  const [showCommPicker, setShowCommPicker] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSubs, setNewCatSubs] = useState("");

  // Estado de la comisión (solo gastos en VES).
  const [commMode, setCommMode] = useState<"transferencia" | "pago_movil">(
    "transferencia",
  );
  const [commBank, setCommBank] = useState<"mismo" | "otro">("otro");
  const [commissionAmt, setCommissionAmt] = useState<number | null>(
    existing?.commission ?? null,
  );

  const userAccounts = ctx.accounts.filter(
    (a) => a.userId === ctx.user.id && a.currency === currency,
  );
  const nacionales = userAccounts.filter((a) => a.scope === "nacional");
  const internacionales = userAccounts.filter(
    (a) => !a.scope || a.scope === "internacional",
  );
  const acct = userAccounts.find((a) => a.id === accountId);
  const availableCategories = ctx.categories.filter(
    (cat) => !cat.type || cat.type === type,
  );
  const selectedCat = availableCategories.find((c) => c.name === category);
  const subcats = selectedCat?.subcategories ?? [];
  const numAmount = parseFloat(rawAmount) || 0;

  const showCommRow = currency === "VES" && type === "expense";
  function calcCommission(): number {
    if (commMode === "transferencia" && commBank === "mismo") return 0;
    const MIN = 14;
    if (numAmount <= 4666.67) return MIN;
    return Math.max(MIN, numAmount * 0.003);
  }
  const commResult = calcCommission();
  const currSym = CURRENCIES.find((c) => c.code === currency)?.symbol ?? "$";
  const typeColor = type === "expense" ? C.expense : C.income;
  const amtLen = rawAmount.replace(".", "").length;
  const amtFontSize = amtLen > 9 ? 32 : amtLen > 6 ? 44 : amtLen > 3 ? 56 : 68;

  function pressKey(k: string) {
    setRawAmount((prev) => {
      if (k === "⌫") return prev.length <= 1 ? "0" : prev.slice(0, -1);
      if (k === ".") {
        if (prev.includes(".")) return prev;
        return prev + ".";
      }
      if (k === "00") {
        if (prev === "0") return "0";
        if (prev.includes(".")) {
          const dec = prev.split(".")[1];
          if (dec.length >= 2) return prev;
          if (dec.length === 1) return prev + "0";
          return prev + "00";
        }
        return prev + "00";
      }
      if (prev === "0") return k;
      const dotIdx = prev.indexOf(".");
      if (dotIdx !== -1 && prev.length - dotIdx > 2) return prev;
      return prev + k;
    });
    setError("");
  }

  async function handleSave() {
    setError("");
    if (numAmount <= 0) {
      setError("El monto debe ser mayor a 0.");
      return;
    }
    if (!category) {
      setError("Selecciona una categoría.");
      return;
    }
    if (!accountId) {
      setError("Selecciona una cuenta.");
      return;
    }

    const selectedAccount = ctx.accounts.find((a) => a.id === accountId);
    if (!selectedAccount || selectedAccount.currency !== currency) {
      setError("La moneda del movimiento debe coincidir con la cuenta.");
      return;
    }

    const commission =
      type === "expense" && currency === "VES" ? (commissionAmt ?? 0) : 0;

    if (existing) {
      const updatedTransaction = {
        ...existing,
        type,
        amount: numAmount,
        currency,
        accountId,
        category,
        subcategory,
        description,
        date,
        commission: commission || undefined,
        commissionCurrency: commission ? currency : undefined,
      };
      const accountAfterRevert =
        selectedAccount.balance -
        transactionBalanceDelta(existing, selectedAccount.id);
      const newDelta = transactionBalanceDelta(
        updatedTransaction,
        selectedAccount.id,
      );
      if (newDelta < 0 && accountAfterRevert + newDelta < 0) {
        setError("Saldo insuficiente en la cuenta.");
        return;
      }
      try {
        await ctx.updateTransactions(
          ctx.transactions.map((transaction) =>
            transaction.id === editTxId ? updatedTransaction : transaction,
          ),
        );
      } catch (error) {
        setError(getErrorMessage(error, "No se pudo guardar el movimiento."));
        return;
      }
    } else {
      if (
        type === "expense" &&
        selectedAccount.balance < numAmount + commission
      ) {
        setError("Saldo insuficiente en la cuenta.");
        return;
      }

      const newTransaction = {
        id: uid(),
        userId: ctx.user.id,
        accountId,
        type,
        amount: numAmount,
        currency,
        category,
        subcategory,
        description,
        date,
        commission: commission || undefined,
        commissionCurrency: commission ? currency : undefined,
        createdAt: new Date().toISOString(),
      };
      try {
        await ctx.updateTransactions([newTransaction, ...ctx.transactions]);
      } catch (error) {
        setError(getErrorMessage(error, "No se pudo guardar el movimiento."));
        return;
      }
    }
    onClose();
    ctx.setView("dashboard");
  }

  async function handleAddCategory() {
    const name = newCatName.trim();
    if (!name) return;
    if (
      ctx.categories.some(
        (cat) => cat.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setError("Ya existe una categoría con ese nombre.");
      return;
    }
    const subs = newCatSubs
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((sub, index, values) => values.indexOf(sub) === index);
    const newCat = {
      id: uid(),
      name,
      type,
      subcategories: subs,
      isDefault: false,
      icon: "",
    };
    try {
      await ctx.updateCategories([...ctx.categories, newCat]);
    } catch (error) {
      setError(getErrorMessage(error, "No se pudo guardar la categoría."));
      return;
    }
    setCategory(name);
    setNewCatName("");
    setNewCatSubs("");
    setAddingCat(false);
  }

  const DIVIDER = (
    <div style={{ height: 1, background: C.border, margin: "0 14px" }} />
  );

  const rowBase: CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "13px 14px",
    cursor: "pointer",
    position: "relative",
    background: "transparent",
    border: "none",
    width: "100%",
    textAlign: "left",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: C.surface,
          borderRadius: 28,
          width: "100%",
          maxWidth: 480,
          height: "min(94vh, 780px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 8px 48px rgba(0,0,0,0.4)",
          position: "relative",
        }}
      >
        {/* ── Selector de categoría ── */}
        {showCatPicker && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              background: C.surface,
              borderRadius: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "14px 20px 10px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setShowCatPicker(false);
                  setAddingCat(false);
                }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 12,
                  background: C.surface2,
                  border: "none",
                  color: C.muted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: C.display,
                  color: C.text,
                }}
              >
                Categoría
              </h3>
            </div>

            <div
              style={{ flex: 1, overflowY: "auto", padding: "6px 16px 16px" }}
            >
              {!addingCat ? (
                <>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: 10,
                    }}
                  >
                    {availableCategories.map((cat) => {
                      const isSelected = category === cat.name;
                      return (
                        <button
                          type="button"
                          key={cat.id}
                          onClick={() => {
                            setCategory(cat.name);
                            setSubcategory("");
                            setShowCatPicker(false);
                          }}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            padding: "16px 8px",
                            borderRadius: 16,
                            border: "none",
                            background: isSelected
                              ? `${C.primary}18`
                              : C.surface2,
                            outline: isSelected
                              ? `2px solid ${C.primary}`
                              : `1px solid ${C.border}`,
                            cursor: "pointer",
                            gap: 8,
                            transition: "all 0.12s",
                          }}
                        >
                          <div style={{ fontSize: 26, lineHeight: 1 }}>
                            <CatIcon
                              name={cat.name}
                              icon={cat.icon}
                              size={28}
                            />
                          </div>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: isSelected ? 700 : 500,
                              color: isSelected ? C.primary : C.text,
                              textAlign: "center",
                              lineHeight: 1.3,
                            }}
                          >
                            {cat.name}
                          </span>
                          {isSelected && (
                            <div
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: 2,
                                background: C.primary,
                              }}
                            />
                          )}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setAddingCat(true)}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        padding: "16px 8px",
                        borderRadius: 16,
                        background: "transparent",
                        cursor: "pointer",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 12,
                          background: `${C.primary}15`,
                          color: C.primary,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 20,
                        }}
                      >
                        +
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          color: C.muted,
                          textAlign: "center",
                        }}
                      >
                        Nueva
                      </span>
                    </button>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                    padding: "8px 4px",
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: 15,
                      fontWeight: 700,
                      color: C.text,
                      fontFamily: C.display,
                    }}
                  >
                    Nueva categoría
                  </p>
                  <Input
                    label="Nombre"
                    type="text"
                    placeholder="Ej. Mascota"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                  />
                  <Input
                    label="Subcategorías (separadas por coma)"
                    type="text"
                    placeholder="Ej. Veterinario, Comida"
                    value={newCatSubs}
                    onChange={(e) => setNewCatSubs(e.target.value)}
                  />
                  <div style={{ display: "flex", gap: 8 }}>
                    <Btn size="sm" onClick={handleAddCategory}>
                      Guardar
                    </Btn>
                    <Btn
                      size="sm"
                      variant="ghost"
                      onClick={() => setAddingCat(false)}
                    >
                      Cancelar
                    </Btn>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Selector de cuenta ── */}
        {showAcctPicker && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              background: C.surface,
              borderRadius: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "14px 20px 10px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (currency === "USD" && acctPickerScope !== null) {
                    setAcctPickerScope(null);
                  } else {
                    setShowAcctPicker(false);
                    setAcctPickerScope(null);
                  }
                }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 12,
                  background: C.surface2,
                  border: "none",
                  color: C.muted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: C.display,
                  color: C.text,
                }}
              >
                {currency === "USD" && acctPickerScope === null
                  ? "Tipo de cuenta"
                  : "Selecciona cuenta"}
              </h3>
            </div>

            {currency === "USD" && acctPickerScope === null ? (
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "8px 16px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {[
                  {
                    scope: "nacional" as const,
                    icon: <Landmark size={26} />,
                    label: "Nacionales",
                    sub: "Cuentas en bancos venezolanos",
                  },
                  {
                    scope: "internacional" as const,
                    icon: <Globe2 size={26} />,
                    label: "Internacionales",
                    sub: "Zelle, Binance, Zinli, etc.",
                  },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.scope}
                    onClick={() => setAcctPickerScope(opt.scope)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 16,
                      padding: "16px 18px",
                      borderRadius: 18,
                      border: "none",
                      background: C.surface2,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span style={{ color: C.primary }}>{opt.icon}</span>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 16,
                          fontWeight: 700,
                          color: C.text,
                          fontFamily: C.display,
                        }}
                      >
                        {opt.label}
                      </p>
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: 12,
                          color: C.muted,
                        }}
                      >
                        {opt.sub}
                      </p>
                    </div>
                    {CHEVRON_RIGHT(C.muted)}
                  </button>
                ))}
              </div>
            ) : (
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "6px 16px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {(() => {
                  const list =
                    currency === "USD"
                      ? acctPickerScope === "nacional"
                        ? nacionales
                        : internacionales
                      : userAccounts;
                  if (list.length === 0)
                    return (
                      <p style={{ color: C.muted, fontSize: 14, padding: 16 }}>
                        No tienes cuentas de este tipo.
                      </p>
                    );
                  return list.map((a) => {
                    const isSelected = accountId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setAccountId(a.id);
                          setShowAcctPicker(false);
                          setAcctPickerScope(null);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 14,
                          padding: "14px 16px",
                          borderRadius: 18,
                          border: "none",
                          background: isSelected
                            ? `${C.primary}14`
                            : C.surface2,
                          outline: isSelected
                            ? `2px solid ${C.primary}`
                            : `1px solid ${C.border}`,
                          cursor: "pointer",
                          textAlign: "left",
                          transition: "all 0.12s",
                        }}
                      >
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 14,
                            flexShrink: 0,
                            background: readableAccountColor(a.color) + "28",
                            color: readableAccountColor(a.color),
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <CurrencyIcon code={a.currency} size={22} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p
                            style={{
                              margin: 0,
                              fontSize: 15,
                              fontWeight: 700,
                              color: C.text,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              fontFamily: C.display,
                            }}
                          >
                            {a.name}
                          </p>
                          <p
                            style={{
                              margin: "3px 0 0",
                              fontSize: 13,
                              color: C.muted,
                            }}
                          >
                            <span style={{ fontFamily: C.numeric }}>
                              {fmtCurrency(a.balance, a.currency)}
                            </span>
                          </p>
                        </div>
                        {isSelected && (
                          <div
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 12,
                              background: C.primary,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                            }}
                          >
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="3"
                              strokeLinecap="round"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </div>
                        )}
                      </button>
                    );
                  });
                })()}
              </div>
            )}
          </div>
        )}

        {/* ── Selector de comisión ── */}
        {showCommPicker && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              background: C.surface,
              borderRadius: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "14px 20px 10px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setShowCommPicker(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 12,
                  background: C.surface2,
                  border: "none",
                  color: C.muted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: C.display,
                  color: C.text,
                }}
              >
                Comisión bancaria
              </h3>
            </div>

            <div
              style={{ flex: 1, overflowY: "auto", padding: "8px 20px 28px" }}
            >
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 11,
                  color: C.muted,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Tipo de operación
              </p>
              <div
                style={{
                  display: "flex",
                  background: C.surface2,
                  borderRadius: 14,
                  padding: 4,
                  gap: 4,
                  marginBottom: 20,
                }}
              >
                {(["transferencia", "pago_movil"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCommMode(m)}
                    style={{
                      flex: 1,
                      padding: "11px 0",
                      borderRadius: 11,
                      border: "none",
                      background: commMode === m ? C.surface : "transparent",
                      color: commMode === m ? C.text : C.muted,
                      fontSize: 14,
                      fontWeight: commMode === m ? 700 : 500,
                      fontFamily: C.display,
                      cursor: "pointer",
                      transition: "all 0.15s",
                      boxShadow:
                        commMode === m ? "0 2px 8px rgba(0,0,0,0.12)" : "none",
                    }}
                  >
                    {m === "transferencia" ? "Transferencia" : "Pago Móvil"}
                  </button>
                ))}
              </div>

              {commMode === "transferencia" && (
                <>
                  <p
                    style={{
                      margin: "0 0 8px",
                      fontSize: 11,
                      color: C.muted,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.07em",
                    }}
                  >
                    Banco destino
                  </p>
                  <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
                    {(["mismo", "otro"] as const).map((b) => (
                      <button
                        type="button"
                        key={b}
                        onClick={() => setCommBank(b)}
                        style={{
                          flex: 1,
                          padding: "13px 0",
                          borderRadius: 14,
                          border: "none",
                          background:
                            commBank === b
                              ? b === "mismo"
                                ? `${C.income}18`
                                : `${C.expense}18`
                              : C.surface2,
                          color:
                            commBank === b
                              ? b === "mismo"
                                ? C.income
                                : C.expense
                              : C.muted,
                          fontSize: 14,
                          fontWeight: commBank === b ? 700 : 500,
                          cursor: "pointer",
                          outline:
                            commBank === b
                              ? `2px solid ${b === "mismo" ? C.income : C.expense}50`
                              : `1px solid ${C.border}`,
                          transition: "all 0.12s",
                        }}
                      >
                        {b === "mismo" ? "Mismo banco" : "Otro banco"}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div
                style={{
                  background: C.surface2,
                  borderRadius: 12,
                  padding: "12px 16px",
                  marginBottom: 20,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: 13, color: C.muted }}>
                  Monto del gasto
                </span>
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: C.text,
                    fontFamily: C.numeric,
                  }}
                >
                  Bs.{" "}
                  {numAmount.toLocaleString("es-VE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              <div
                style={{
                  background: C.surface2,
                  borderRadius: 18,
                  padding: "20px 24px",
                  textAlign: "center",
                }}
              >
                <p style={{ margin: "0 0 6px", fontSize: 12, color: C.muted }}>
                  Monto de comisión
                </p>
                {commMode === "transferencia" && commBank === "mismo" ? (
                  <p
                    style={{
                      margin: "0 0 16px",
                      fontSize: 36,
                      fontWeight: 800,
                      fontFamily: C.display,
                      color: C.income,
                    }}
                  >
                    Gratis
                  </p>
                ) : (
                  <p
                    style={{
                      margin: "0 0 4px",
                      fontSize: 36,
                      fontWeight: 800,
                      fontFamily: C.numeric,
                      color: C.expense,
                    }}
                  >
                    Bs.{" "}
                    {commResult.toLocaleString("es-VE", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                )}
                {commResult > 0 && (
                  <p
                    style={{ margin: "0 0 16px", fontSize: 12, color: C.muted }}
                  >
                    {numAmount > 4666.67
                      ? `0,30% de Bs. ${numAmount.toLocaleString("es-VE", { minimumFractionDigits: 2 })}`
                      : "Mínimo establecido"}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (commMode === "transferencia" && commBank === "mismo") {
                      setCommissionAmt(0);
                    } else {
                      setCommissionAmt(commResult);
                    }
                    setShowCommPicker(false);
                  }}
                  style={{
                    padding: "11px 28px",
                    borderRadius: 14,
                    background: C.primaryGrad,
                    border: "none",
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: C.display,
                    boxShadow: `0 4px 14px ${C.primary}40`,
                  }}
                >
                  {commMode === "transferencia" && commBank === "mismo"
                    ? "Aplicar (sin costo)"
                    : "Usar este monto"}
                </button>
              </div>

              <p
                style={{
                  margin: "14px 0 0",
                  fontSize: 11,
                  color: C.muted,
                  textAlign: "center",
                  lineHeight: 1.5,
                }}
              >
                Piso mínimo:{" "}
                <strong style={{ color: C.text }}>Bs. 14,00</strong> · Por
                encima de{" "}
                <strong style={{ color: C.text }}>Bs. 4.666,67</strong> se cobra{" "}
                <strong style={{ color: C.text }}>0,30%</strong>
              </p>
            </div>
          </div>
        )}

        {/* ── Control visual de arrastre ── */}
        <div
          style={{
            padding: "10px 0 0",
            display: "flex",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 36,
              height: 4,
              borderRadius: 2,
              background: C.border,
            }}
          />
        </div>

        {/* ── Encabezado ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 20px 0",
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 12,
              background: C.surface2,
              border: "none",
              color: C.muted,
              fontSize: 18,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ×
          </button>

          <div
            style={{
              display: "flex",
              background: C.surface2,
              borderRadius: 14,
              padding: 3,
              gap: 2,
            }}
          >
            {(["expense", "income"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => {
                  setType(t);
                  setCategory("");
                  setSubcategory("");
                }}
                style={{
                  padding: "7px 20px",
                  borderRadius: 14,
                  border: "none",
                  background:
                    type === t
                      ? t === "expense"
                        ? "#ef444420"
                        : "#10b98120"
                      : "transparent",
                  color:
                    type === t
                      ? t === "expense"
                        ? C.expense
                        : C.income
                      : C.muted,
                  fontSize: 14,
                  fontWeight: 700,
                  fontFamily: C.display,
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                {t === "expense" ? "Gasto" : "Ingreso"}
              </button>
            ))}
          </div>
          <div style={{ width: 32 }} />
        </div>

        {/* ── Selectores de moneda ── */}
        <div
          style={{
            display: "flex",
            gap: 6,
            padding: "14px 20px 0",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {CURRENCIES.filter(
            (c) => c.code === "USD" || c.code === "VES",
          ).map((cur) => (
            <button
              key={cur.code}
              type="button"
              onClick={() => {
                setCurrency(cur.code as Currency);
                setAccountId("");
                setCommissionAmt(null);
              }}
              style={{
                padding: "6px 22px",
                borderRadius: 14,
                border: `1px solid ${currency === cur.code ? C.primary : C.border}`,
                background:
                  currency === cur.code ? `${C.primary}20` : "transparent",
                color: currency === cur.code ? C.primary : C.muted,
                fontSize: 14,
                fontWeight: 600,
                fontFamily: C.body,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {cur.symbol} {cur.code}
            </button>
          ))}
        </div>

        {/* ── Importe principal ── */}
        <div
          style={{
            textAlign: "center",
            padding: "18px 24px 10px",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                fontSize: amtFontSize * 0.5,
                fontWeight: 700,
                fontFamily: C.numeric,
                color: typeColor,
                opacity: 0.75,
                lineHeight: 1,
              }}
            >
              {currSym}
            </span>
            <span
              style={{
                fontSize: amtFontSize,
                fontWeight: 800,
                fontFamily: C.numeric,
                color: typeColor,
                letterSpacing: "-0.03em",
                lineHeight: 1,
                transition: "font-size 0.12s ease",
              }}
            >
              {formatAmountInput(rawAmount)}
            </span>
          </div>
          <div
            style={{
              height: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 4,
            }}
          >
            {currency !== "VES" && numAmount > 0 && (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: C.muted,
                  fontFamily: C.numeric,
                }}
              >
                ≈ {fmtVES(toVES(numAmount, currency, ctx.rates))}
              </p>
            )}
            {currency === "VES" && numAmount > 0 && (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: C.muted,
                  fontFamily: C.numeric,
                }}
              >
                ≈ {fmtUSD(toUSD(numAmount, currency, ctx.rates))}
              </p>
            )}
          </div>
        </div>

        {/* ── Selector de cuenta ── */}
        <div style={{ padding: "0 20px 10px", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setShowAcctPicker(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              width: "100%",
              background: C.surface2,
              borderRadius: 14,
              padding: "10px 14px",
              border: `1px solid ${accountId ? C.primary + "50" : C.border}`,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            {acct ? (
              <>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: readableAccountColor(acct.color) + "28",
                    color: readableAccountColor(acct.color),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CurrencyIcon code={acct.currency} size={17} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      fontWeight: 600,
                      color: C.text,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {acct.name}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 11,
                      color: C.muted,
                      fontFamily: C.numeric,
                    }}
                  >
                    {fmtCurrency(acct.balance, acct.currency)}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: C.border,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={C.muted}
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                  </svg>
                </div>
                <p style={{ margin: 0, fontSize: 14, color: C.muted, flex: 1 }}>
                  Selecciona cuenta
                </p>
              </>
            )}
            {CHEVRON_RIGHT(C.muted)}
          </button>
        </div>

        {/* ── Detalles desplazables ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 6px" }}>
          <div
            style={{
              background: C.surface2,
              borderRadius: 14,
              overflow: "hidden",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke={C.muted}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              <input
                type="text"
                placeholder="Descripción del movimiento..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{
                  flex: 1,
                  background: "none",
                  border: "none",
                  outline: "none",
                  color: C.text,
                  fontSize: 14,
                  fontFamily: C.body,
                }}
              />
            </div>
          </div>

          <div
            style={{
              background: C.surface2,
              borderRadius: 14,
              overflow: "hidden",
              marginBottom: 8,
            }}
          >
            <button
              type="button"
              onClick={() => setShowCatPicker(true)}
              style={{ ...rowBase, borderBottom: `1px solid ${C.border}` }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  flexShrink: 0,
                  background: category ? `${C.primary}18` : C.border,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CatIcon
                  name={category}
                  icon={
                    ctx.categories.find((cat) => cat.name === category)?.icon
                  }
                  size={17}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: C.muted,
                    fontWeight: 500,
                  }}
                >
                  Categoría
                </p>
                <p
                  style={{
                    margin: "1px 0 0",
                    fontSize: 14,
                    fontWeight: category ? 600 : 400,
                    color: category ? C.text : C.muted,
                  }}
                >
                  {category || "Seleccionar"}
                </p>
              </div>
              {CHEVRON_RIGHT(C.muted)}
            </button>

            {subcats.length > 0 && (
              <div
                style={{
                  padding: "10px 14px",
                  borderBottom: `1px solid ${C.border}`,
                }}
              >
                <p
                  style={{
                    margin: "0 0 8px",
                    fontSize: 11,
                    color: C.muted,
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  Subcategoría
                </p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setSubcategory("")}
                    style={{
                      padding: "5px 12px",
                      borderRadius: 14,
                      border: "none",
                      background: !subcategory ? `${C.primary}22` : C.surface,
                      color: !subcategory ? C.primary : C.muted,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      outline: !subcategory
                        ? `1px solid ${C.primary}50`
                        : `1px solid ${C.border}`,
                    }}
                  >
                    Ninguna
                  </button>
                  {subcats.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setSubcategory(s)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: 14,
                        border: "none",
                        background:
                          subcategory === s ? `${C.primary}22` : C.surface,
                        color: subcategory === s ? C.primary : C.text,
                        fontSize: 12,
                        fontWeight: subcategory === s ? 700 : 500,
                        cursor: "pointer",
                        outline:
                          subcategory === s
                            ? `1px solid ${C.primary}50`
                            : `1px solid ${C.border}`,
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showCommRow && (
              <>
                {DIVIDER}
                <button
                  type="button"
                  onClick={() => numAmount > 0 && setShowCommPicker(true)}
                  style={{
                    ...rowBase,
                    opacity: numAmount > 0 ? 1 : 0.4,
                    cursor: numAmount > 0 ? "pointer" : "not-allowed",
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      flexShrink: 0,
                      background:
                        commissionAmt !== null ? `${C.expense}18` : C.border,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={commissionAmt !== null ? C.expense : C.muted}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2" y="3" width="20" height="14" rx="2" />
                      <path d="M8 21h8M12 17v4" />
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 12,
                        color: C.muted,
                        fontWeight: 500,
                      }}
                    >
                      Comisión
                    </p>
                    <p
                      style={{
                        margin: "1px 0 0",
                        fontSize: 14,
                        fontWeight: commissionAmt !== null ? 600 : 400,
                        color: commissionAmt !== null ? C.expense : C.muted,
                        fontFamily: C.numeric,
                      }}
                    >
                      {commissionAmt === null
                        ? "Calcular comisión"
                        : commissionAmt === 0
                          ? "Sin costo (mismo banco)"
                          : `Bs. ${commissionAmt.toLocaleString("es-VE", { minimumFractionDigits: 2 })}`}
                    </p>
                  </div>
                  {commissionAmt !== null && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCommissionAmt(null);
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        color: C.muted,
                        cursor: "pointer",
                        padding: "4px 6px",
                        borderRadius: 6,
                        fontSize: 16,
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  )}
                  {commissionAmt === null && CHEVRON_RIGHT(C.muted)}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                if (dateRef.current?.showPicker) {
                  dateRef.current.showPicker();
                } else {
                  dateRef.current?.focus();
                }
              }}
              style={rowBase}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  flexShrink: 0,
                  background: `${C.primary}18`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={C.primary}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: C.muted,
                    fontWeight: 500,
                  }}
                >
                  Fecha
                </p>
                <p
                  style={{
                    margin: "1px 0 0",
                    fontSize: 14,
                    fontWeight: 600,
                    color: C.text,
                  }}
                >
                  {fmtDateDisplay(date)}
                </p>
              </div>
              {CHEVRON_RIGHT(C.muted)}
              <input
                ref={dateRef}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  position: "absolute",
                  opacity: 0,
                  pointerEvents: "none",
                  width: 1,
                  height: 1,
                }}
              />
            </button>
          </div>

          {error && (
            <div style={{ marginBottom: 6 }}>
              <Alert msg={error} />
            </div>
          )}
        </div>

        {/* ── Teclado numérico personalizado ── */}
        <div style={{ padding: "4px 14px 14px", flexShrink: 0 }}>
          {[
            [["7", "8", "9"], "⌫"],
            [["4", "5", "6"], "✓"],
            [["1", "2", "3"], null],
            [[".", "0", "00"], null],
          ].map((row, ri) => {
            const digits = row[0] as string[];
            const special = row[1] as string | null;
            return (
              <div
                key={ri}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 5,
                  marginBottom: ri < 3 ? 5 : 0,
                }}
              >
                {digits.map((k) => (
                  <NumKey key={k} label={k} onPress={() => pressKey(k)} C={C} />
                ))}
                {special === "⌫" && (
                  <NumKey label="⌫" onPress={() => pressKey("⌫")} C={C} muted />
                )}
                {special === "✓" && (
                  <NumKey
                    label="✓"
                    onPress={handleSave}
                    C={C}
                    accent
                    accentColor={typeColor}
                  />
                )}
                {special === null && <div />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Formulario de transferencia ───

function AccountList({
  accounts,
  selectedId,
  onSelect,
  C,
}: {
  accounts: {
    id: string;
    currency: string;
    color: string;
    name: string;
    balance: number;
  }[];
  selectedId: string;
  onSelect: (id: string) => void;
  C: ReturnType<typeof useC>;
}) {
  if (accounts.length === 0)
    return (
      <p style={{ color: C.muted, fontSize: 14, padding: 16 }}>
        No tienes cuentas creadas.
      </p>
    );
  return (
    <>
      {accounts.map((a) => {
        const isSel = selectedId === a.id;
        return (
          <button
            type="button"
            key={a.id}
            onClick={() => onSelect(a.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 16px",
              borderRadius: 18,
              border: "none",
              background: isSel ? `${C.primary}14` : C.surface2,
              outline: isSel
                ? `2px solid ${C.primary}`
                : `1px solid ${C.border}`,
              cursor: "pointer",
              textAlign: "left",
              transition: "all 0.12s",
              marginBottom: 10,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                flexShrink: 0,
                background: readableAccountColor(a.color) + "28",
                color: readableAccountColor(a.color),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CurrencyIcon code={a.currency} size={22} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 700,
                  color: C.text,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontFamily: C.display,
                }}
              >
                {a.name}
              </p>
              <p
                style={{
                  margin: "3px 0 0",
                  fontSize: 13,
                  color: C.muted,
                  fontFamily: C.numeric,
                }}
              >
                {fmtCurrency(a.balance, a.currency as Currency)}
              </p>
            </div>
            {isSel && (
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 12,
                  background: C.primary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="3"
                  strokeLinecap="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
            )}
          </button>
        );
      })}
    </>
  );
}

export function TransferModal({ onClose }: { onClose: () => void }) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const dateRef = useRef<HTMLInputElement>(null);

  const [rawAmount, setRawAmount] = useState("0");
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [commission, setCommission] = useState("");
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const userAccounts = ctx.accounts.filter((a) => a.userId === ctx.user.id);
  const fromAcct = userAccounts.find((a) => a.id === fromId);
  const toAcct = userAccounts.find((a) => a.id === toId);
  const numAmount = parseFloat(rawAmount) || 0;
  const commissionNum = parseFloat(commission) || 0;
  const convertedAmount =
    fromAcct && toAcct && numAmount > 0
      ? convertCurrency(
          numAmount,
          fromAcct.currency,
          toAcct.currency,
          ctx.rates,
        )
      : 0;
  const differentCurrencies =
    fromAcct && toAcct && fromAcct.currency !== toAcct.currency;
  const receivedAmount = differentCurrencies
    ? convertedAmount
    : Math.max(0, convertedAmount - commissionNum);

  const currSym = fromAcct
    ? (CURRENCIES.find((c) => c.code === fromAcct.currency)?.symbol ?? "$")
    : "$";
  const amtLen = rawAmount.replace(".", "").length;
  const amtFontSize = amtLen > 9 ? 32 : amtLen > 6 ? 44 : amtLen > 3 ? 56 : 68;

  function pressKey(k: string) {
    setRawAmount((prev) => {
      if (k === "⌫") return prev.length <= 1 ? "0" : prev.slice(0, -1);
      if (k === ".") {
        if (prev.includes(".")) return prev;
        return prev + ".";
      }
      if (k === "00") {
        if (prev === "0") return "0";
        if (prev.includes(".")) {
          const dec = prev.split(".")[1];
          if (dec.length >= 2) return prev;
          if (dec.length === 1) return prev + "0";
          return prev + "00";
        }
        return prev + "00";
      }
      if (prev === "0") return k;
      const dotIdx = prev.indexOf(".");
      if (dotIdx !== -1 && prev.length - dotIdx > 2) return prev;
      return prev + k;
    });
    setError("");
  }

  async function handleTransfer() {
    setError("");
    if (numAmount <= 0) {
      setError("El monto debe ser mayor a 0.");
      return;
    }
    if (!fromId) {
      setError("Selecciona la cuenta origen.");
      return;
    }
    if (!toId) {
      setError("Selecciona la cuenta destino.");
      return;
    }
    if (fromId === toId) {
      setError("Las cuentas deben ser diferentes.");
      return;
    }
    if (!fromAcct || fromAcct.balance < numAmount + commissionNum) {
      setError("Saldo insuficiente en la cuenta origen.");
      return;
    }

    const newTransaction: Transaction = {
      id: uid(),
      userId: ctx.user.id,
      accountId: fromId,
      type: "transfer",
      amount: numAmount,
      currency: fromAcct.currency,
      category: "Transferencia",
      subcategory: undefined,
      description: description || "Transferencia entre cuentas",
      date,
      toAccountId: toId,
      toAmount: convertedAmount,
      commission: commissionNum || undefined,
      commissionCurrency: commissionNum ? fromAcct.currency : undefined,
      createdAt: new Date().toISOString(),
    };

    try {
      await ctx.updateTransactions([newTransaction, ...ctx.transactions]);
    } catch (error) {
      setError(
        getErrorMessage(error, "No se pudo guardar la transferencia."),
      );
      return;
    }
    onClose();
    ctx.setView("dashboard");
  }

  const rowBase: CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "13px 14px",
    cursor: "pointer",
    position: "relative",
    background: "transparent",
    border: "none",
    width: "100%",
    textAlign: "left",
  };
  const DIVIDER = (
    <div style={{ height: 1, background: C.border, margin: "0 14px" }} />
  );

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: C.surface,
          borderRadius: 28,
          width: "100%",
          maxWidth: 480,
          height: "min(94vh, 780px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 8px 48px rgba(0,0,0,0.4)",
          position: "relative",
        }}
      >
        {/* ── Selector de cuenta origen ── */}
        {showFromPicker && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              background: C.surface,
              borderRadius: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "14px 20px 10px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setShowFromPicker(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 12,
                  background: C.surface2,
                  border: "none",
                  color: C.muted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: C.display,
                  color: C.text,
                }}
              >
                Cuenta origen
              </h3>
            </div>
            <div
              style={{ flex: 1, overflowY: "auto", padding: "6px 16px 24px" }}
            >
              <AccountList
                accounts={userAccounts}
                selectedId={fromId}
                onSelect={(id) => {
                  setFromId(id);
                  if (id === toId) setToId("");
                  setShowFromPicker(false);
                }}
                C={C}
              />
            </div>
          </div>
        )}

        {/* ── Selector de cuenta destino ── */}
        {showToPicker && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              background: C.surface,
              borderRadius: 28,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "14px 20px 10px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => setShowToPicker(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 12,
                  background: C.surface2,
                  border: "none",
                  color: C.muted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <h3
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: C.display,
                  color: C.text,
                }}
              >
                Cuenta destino
              </h3>
            </div>
            <div
              style={{ flex: 1, overflowY: "auto", padding: "6px 16px 24px" }}
            >
              <AccountList
                accounts={userAccounts.filter((a) => a.id !== fromId)}
                selectedId={toId}
                onSelect={(id) => {
                  setToId(id);
                  setShowToPicker(false);
                }}
                C={C}
              />
            </div>
          </div>
        )}

        {/* ── Control visual de arrastre ── */}
        <div
          style={{
            padding: "10px 0 0",
            display: "flex",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 36,
              height: 4,
              borderRadius: 2,
              background: C.border,
            }}
          />
        </div>

        {/* ── Encabezado ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 20px 0",
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 12,
              background: C.surface2,
              border: "none",
              color: C.muted,
              fontSize: 18,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ×
          </button>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "7px 18px",
              borderRadius: 14,
              background: `${C.primary}18`,
              border: `1px solid ${C.primary}40`,
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke={C.primary}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="17 1 21 5 17 9" />
              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
              <polyline points="7 23 3 19 7 15" />
              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
            </svg>
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: C.primary,
                fontFamily: C.display,
              }}
            >
              Transferencia
            </span>
          </div>
          <div style={{ width: 32 }} />
        </div>

        {/* ── Importe principal ── */}
        <div
          style={{
            textAlign: "center",
            padding: "20px 24px 12px",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <span
              style={{
                fontSize: amtFontSize * 0.5,
                fontWeight: 700,
                fontFamily: C.numeric,
                color: C.primary,
                opacity: 0.75,
                lineHeight: 1,
              }}
            >
              {currSym}
            </span>
            <span
              style={{
                fontSize: amtFontSize,
                fontWeight: 800,
                fontFamily: C.numeric,
                color: C.primary,
                letterSpacing: "-0.03em",
                lineHeight: 1,
                transition: "font-size 0.12s ease",
              }}
            >
              {formatAmountInput(rawAmount)}
            </span>
          </div>
          <div
            style={{
              height: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 4,
            }}
          >
            {fromAcct &&
              toAcct &&
              numAmount > 0 &&
              (differentCurrencies || commissionNum > 0) && (
                <p style={{ margin: 0, fontSize: 12, color: C.muted }}>
                  El destino recibirá{" "}
                  <strong
                    style={{
                      color: C.primary,
                      fontFamily: C.numeric,
                    }}
                  >
                    {differentCurrencies
                      ? fmtCurrency(receivedAmount, toAcct.currency)
                      : fmtCurrency(
                          numAmount - commissionNum,
                          fromAcct.currency,
                        )}
                  </strong>
                </p>
              )}
          </div>
        </div>

        {/* ── Selectores de cuenta origen y destino ── */}
        <div
          style={{
            padding: "0 20px 10px",
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={() => setShowFromPicker(true)}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: C.surface2,
              borderRadius: 14,
              padding: "9px 12px",
              border: `1px solid ${fromId ? C.primary + "50" : C.border}`,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            {fromAcct ? (
              <>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    background: readableAccountColor(fromAcct.color) + "28",
                    color: readableAccountColor(fromAcct.color),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CurrencyIcon code={fromAcct.currency} size={14} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 11, color: C.muted }}>
                    Origen
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 13,
                      fontWeight: 600,
                      color: C.text,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {fromAcct.name}
                  </p>
                </div>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: C.muted }}>
                Cuenta origen
              </p>
            )}
          </button>

          <div style={{ flexShrink: 0, color: C.primary }}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </div>

          <button
            type="button"
            onClick={() => setShowToPicker(true)}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: C.surface2,
              borderRadius: 14,
              padding: "9px 12px",
              border: `1px solid ${toId ? C.primary + "50" : C.border}`,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            {toAcct ? (
              <>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    background: readableAccountColor(toAcct.color) + "28",
                    color: readableAccountColor(toAcct.color),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CurrencyIcon code={toAcct.currency} size={14} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 11, color: C.muted }}>
                    Destino
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 13,
                      fontWeight: 600,
                      color: C.text,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {toAcct.name}
                  </p>
                </div>
              </>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: C.muted }}>
                Cuenta destino
              </p>
            )}
          </button>
        </div>

        {/* ── Detalles desplazables ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 6px" }}>
          <div
            style={{
              background: C.surface2,
              borderRadius: 14,
              overflow: "hidden",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
                borderBottom: `1px solid ${C.border}`,
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke={C.muted}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              <input
                type="text"
                placeholder="Descripción (opcional)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{
                  flex: 1,
                  background: "none",
                  border: "none",
                  outline: "none",
                  color: C.text,
                  fontSize: 14,
                  fontFamily: C.body,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
                borderBottom: `1px solid ${C.border}`,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  flexShrink: 0,
                  background: commissionNum > 0 ? `${C.expense}18` : C.border,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={commissionNum > 0 ? C.expense : C.muted}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <path d="M8 21h8M12 17v4" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: C.muted,
                    fontWeight: 500,
                  }}
                >
                  Comisión
                </p>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00 (opcional)"
                  value={commission}
                  onChange={(e) => setCommission(e.target.value)}
                  style={{
                    background: "none",
                    border: "none",
                    outline: "none",
                    color: commissionNum > 0 ? C.expense : C.text,
                    fontSize: 14,
                    fontWeight: commissionNum > 0 ? 600 : 400,
                    fontFamily: C.numeric,
                    width: "100%",
                    padding: 0,
                    marginTop: 1,
                  }}
                />
              </div>
              {commissionNum > 0 && toAcct && (
                <span style={{ fontSize: 11, color: C.muted, flexShrink: 0 }}>
                  {fromAcct?.currency}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (dateRef.current?.showPicker) {
                  dateRef.current.showPicker();
                } else {
                  dateRef.current?.focus();
                }
              }}
              style={rowBase}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  flexShrink: 0,
                  background: `${C.primary}18`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={C.primary}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: C.muted,
                    fontWeight: 500,
                  }}
                >
                  Fecha
                </p>
                <p
                  style={{
                    margin: "1px 0 0",
                    fontSize: 14,
                    fontWeight: 600,
                    color: C.text,
                  }}
                >
                  {fmtDateDisplay(date)}
                </p>
              </div>
              {CHEVRON_RIGHT(C.muted)}
              <input
                ref={dateRef}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{
                  position: "absolute",
                  opacity: 0,
                  pointerEvents: "none",
                  width: 1,
                  height: 1,
                }}
              />
            </button>
          </div>

          {error && (
            <div style={{ marginBottom: 6 }}>
              <Alert msg={error} />
            </div>
          )}
        </div>

        {/* ── Teclado numérico ── */}
        <div style={{ padding: "4px 14px 14px", flexShrink: 0 }}>
          {[
            [["7", "8", "9"], "⌫"],
            [["4", "5", "6"], "✓"],
            [["1", "2", "3"], null],
            [[".", "0", "00"], null],
          ].map((row, ri) => {
            const digits = row[0] as string[];
            const special = row[1] as string | null;
            return (
              <div
                key={ri}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 5,
                  marginBottom: ri < 3 ? 5 : 0,
                }}
              >
                {digits.map((k) => (
                  <NumKey key={k} label={k} onPress={() => pressKey(k)} C={C} />
                ))}
                {special === "⌫" && (
                  <NumKey label="⌫" onPress={() => pressKey("⌫")} C={C} muted />
                )}
                {special === "✓" && (
                  <NumKey
                    label="✓"
                    onPress={handleTransfer}
                    C={C}
                    accent
                    accentColor={C.primary}
                  />
                )}
                {special === null && <div />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Botón de acción flotante ─────────────────────────────────────────────────
export function FAB({
  onNewTx,
  onTransfer,
}: {
  onNewTx: (type: "income" | "expense") => void;
  onTransfer: () => void;
}) {
  const C = useC();
  const [open, setOpen] = useState(false);

  const ITEMS = [
    {
      label: "Nueva transferencia",
      subtitle: "Mover entre cuentas",
      action: () => {
        onTransfer();
        setOpen(false);
      },
      icon: (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      ),
    },
    {
      label: "Nuevo movimiento",
      subtitle: "Registrar ingreso o gasto",
      action: () => {
        onNewTx("expense");
        setOpen(false);
      },
      icon: (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      ),
    },
  ];

  return (
    <>
      {open && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 39 }}
          onClick={() => setOpen(false)}
        />
      )}
      <div
        style={{
          position: "fixed",
          bottom: 110,
          right: 16,
          zIndex: 40,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 10,
        }}
      >
        {open && (
          <div
            style={{
              background: C.surface,
              borderRadius: 18,
              overflow: "hidden",
              boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
              minWidth: 240,
            }}
          >
            {ITEMS.map((item, i) => (
              <button
                type="button"
                key={item.label}
                onClick={item.action}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  width: "100%",
                  padding: "14px 18px",
                  background: "transparent",
                  border: "none",
                  borderBottom:
                    i < ITEMS.length - 1 ? `1px solid ${C.border}` : "none",
                  cursor: "pointer",
                  textAlign: "left",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = C.surface2)
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "transparent")
                }
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    flexShrink: 0,
                    background: `${C.primary}18`,
                    color: C.primary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      fontWeight: 600,
                      color: C.text,
                    }}
                  >
                    {item.label}
                  </p>
                  <p
                    style={{ margin: "2px 0 0", fontSize: 12, color: C.muted }}
                  >
                    {item.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          style={{
            width: 54,
            height: 54,
            borderRadius: 14,
            background: C.primaryGrad,
            border: "none",
            color: "#fff",
            cursor: "pointer",
            boxShadow: `0 4px 24px ${C.primary}60`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: open ? "rotate(45deg)" : "rotate(0deg)",
            transition: "transform 0.2s",
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
    </>
  );
}
