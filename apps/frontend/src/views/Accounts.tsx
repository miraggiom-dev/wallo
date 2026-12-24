import { useState, useContext } from "react";
import type { FormEvent } from "react";
import { AppContext } from "../App";
import {
  useC,
  Input,
  Select,
  Btn,
  Alert,
  ColorPicker,
  Empty,
  Card,
  CurrencyIcon,
  CatIcon,
  TxDirIcon,
} from "../components/UI";
import {
  CURRENCIES,
  ACCOUNT_COLORS,
  uid,
  fmtCurrency,
  fmtDate,
  transactionDisplayAmount,
  readableAccountColor,
} from "../store";
import type { Currency, Account } from "../types";

// Vista de lista de cuentas.
export function AccountsView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [showCreate, setShowCreate] = useState(false);
  const [editAcct, setEditAcct] = useState<Account | null>(null);
  const [deleteAcct, setDeleteAcct] = useState<Account | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const userAccounts = ctx.accounts.filter((a) => a.userId === ctx.user.id);

  async function handleDelete(acct: Account) {
    const hasTxs = ctx.transactions.some(
      (t) => t.accountId === acct.id || t.toAccountId === acct.id,
    );
    if (hasTxs) {
      setDeleteError(
        "No puedes eliminar esta cuenta porque tiene transacciones asociadas.",
      );
      return;
    }
    try {
      await ctx.updateAccounts(ctx.accounts.filter((a) => a.id !== acct.id));
      setDeleteAcct(null);
      setDeleteError("");
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "No se pudo eliminar la cuenta.",
      );
    }
  }

  return (
    <div style={{ padding: "20px 16px 16px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: 24,
              fontWeight: 800,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            Mis cuentas
          </h2>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: C.muted }}>
            {userAccounts.length} cuenta{userAccounts.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Btn size="sm" onClick={() => setShowCreate(true)}>
          + Nueva
        </Btn>
      </div>

      {userAccounts.length === 0 ? (
        <Empty
          icon={
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          }
          title="Sin cuentas"
          subtitle='Crea tu primera cuenta con el botón "+ Nueva".'
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {userAccounts.map((acct) => {
            const txs = ctx.transactions.filter(
              (t) => t.userId === ctx.user.id && t.accountId === acct.id,
            );
            const income = txs
              .filter((t) => t.type === "income")
              .reduce((s, t) => s + transactionDisplayAmount(t), 0);
            const expense = txs
              .filter((t) => t.type === "expense")
              .reduce((s, t) => s + transactionDisplayAmount(t), 0);
            return (
              <div
                key={acct.id}
                style={{
                  background: C.surface,
                  borderRadius: 20,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: 4,
                    background: readableAccountColor(acct.color),
                  }}
                />
                <div style={{ padding: 20 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 12 }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 14,
                          background: readableAccountColor(acct.color) + "22",
                          color: readableAccountColor(acct.color),
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <CurrencyIcon code={acct.currency} size={24} />
                      </div>
                      <div>
                        <p
                          style={{
                            margin: 0,
                            fontWeight: 700,
                            fontSize: 16,
                            color: C.text,
                          }}
                        >
                          {acct.name}
                        </p>
                        <p
                          style={{
                            margin: "2px 0 0",
                            fontSize: 12,
                            color: C.muted,
                          }}
                        >
                          {acct.currency} · Creada{" "}
                          {fmtDate(acct.createdAt.slice(0, 10))}
                        </p>
                      </div>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 20,
                        fontWeight: 800,
                        fontFamily: C.numeric,
                        color: readableAccountColor(acct.color),
                      }}
                    >
                      {fmtCurrency(acct.balance, acct.currency)}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      paddingTop: 14,
                      borderTop: `1px solid ${C.border}`,
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: "0 0 2px",
                          fontSize: 11,
                          color: C.muted,
                        }}
                      >
                        Ingresos
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 14,
                          fontWeight: 600,
                          fontFamily: C.numeric,
                          color: C.income,
                        }}
                      >
                        +{fmtCurrency(income, acct.currency)}
                      </p>
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: "0 0 2px",
                          fontSize: 11,
                          color: C.muted,
                        }}
                      >
                        Gastos
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 14,
                          fontWeight: 600,
                          fontFamily: C.numeric,
                          color: C.expense,
                        }}
                      >
                        −{fmtCurrency(expense, acct.currency)}
                      </p>
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: "0 0 2px",
                          fontSize: 11,
                          color: C.muted,
                        }}
                      >
                        Movimientos
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 14,
                          fontWeight: 600,
                          color: C.text,
                        }}
                      >
                        {txs.length}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                    <button
                      type="button"
                      onClick={() => ctx.setSelectedAccountId(acct.id)}
                      style={{
                        flex: 1,
                        background: C.surface2,
                        border: "none",
                        borderRadius: 10,
                        padding: "8px 0",
                        color: C.muted,
                        fontSize: 13,
                        cursor: "pointer",
                        fontFamily: C.body,
                      }}
                    >
                      Ver historial
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditAcct(acct)}
                      style={{
                        flex: 1,
                        background: C.surface2,
                        border: "none",
                        borderRadius: 10,
                        padding: "8px 0",
                        color: C.muted,
                        fontSize: 13,
                        cursor: "pointer",
                        fontFamily: C.body,
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteAcct(acct);
                        setDeleteError("");
                      }}
                      style={{
                        background: C.surface2,
                        border: "none",
                        borderRadius: 10,
                        padding: "8px 12px",
                        color: C.expense,
                        fontSize: 13,
                        cursor: "pointer",
                        fontFamily: C.body,
                      }}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <CreateAccountModal onClose={() => setShowCreate(false)} />
      )}

      {editAcct && (
        <EditAccountModal
          account={editAcct}
          onClose={() => setEditAcct(null)}
        />
      )}

      {deleteAcct && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div
            style={{
              background: C.surface,
              borderRadius: 20,
              padding: 28,
              maxWidth: 360,
              width: "100%",
            }}
          >
            <p
              style={{
                margin: "0 0 8px",
                fontSize: 18,
                fontWeight: 700,
                fontFamily: C.display,
                color: C.text,
              }}
            >
              ¿Eliminar "{deleteAcct.name}"?
            </p>
            <p style={{ margin: "0 0 16px", fontSize: 14, color: C.muted }}>
              Solo se pueden eliminar cuentas sin transacciones asociadas.
            </p>
            {deleteError && <Alert msg={deleteError} />}
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <Btn
                variant="danger"
                onClick={() => handleDelete(deleteAcct)}
                style={{ flex: 1 }}
              >
                Eliminar
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => {
                  setDeleteAcct(null);
                  setDeleteError("");
                }}
                style={{ flex: 1 }}
              >
                Cancelar
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Vista de detalle de cuenta ───────────────────────────────────────────────
export function AccountDetailView({ accountId }: { accountId: string }) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const acct = ctx.accounts.find((a) => a.id === accountId);

  if (!acct || acct.userId !== ctx.user.id) return null;

  const txs = ctx.transactions
    .filter((t) => t.accountId === acct.id || t.toAccountId === acct.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={{ padding: "20px 16px 16px", margin: "0 auto" }}>
      <button
        type="button"
        onClick={() => ctx.setSelectedAccountId(null)}
        style={{
          background: "none",
          border: "none",
          color: C.primary,
          fontSize: 14,
          cursor: "pointer",
          fontFamily: C.body,
          marginBottom: 16,
          padding: 0,
        }}
      >
        ← Volver a Cuentas
      </button>

      <Card
        style={{
          marginBottom: 20,
          borderLeft: `4px solid ${readableAccountColor(acct.color)}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: readableAccountColor(acct.color) + "22",
              color: readableAccountColor(acct.color),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CurrencyIcon code={acct.currency} size={26} />
          </div>
          <div>
            <p
              style={{
                margin: 0,
                fontWeight: 700,
                fontSize: 18,
                color: C.text,
              }}
            >
              {acct.name}
            </p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted }}>
              {acct.currency} · Creada {fmtDate(acct.createdAt.slice(0, 10))}
            </p>
          </div>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: 32,
            fontWeight: 800,
            fontFamily: C.numeric,
            color: readableAccountColor(acct.color),
          }}
        >
          {fmtCurrency(acct.balance, acct.currency)}
        </p>
      </Card>

      <p
        style={{
          margin: "0 0 12px",
          fontSize: 15,
          fontWeight: 700,
          fontFamily: C.display,
          color: C.text,
        }}
      >
        Historial ({txs.length})
      </p>
      {txs.length === 0 ? (
        <Empty
          icon={
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <circle cx="3" cy="6" r="1" fill="currentColor" />
              <circle cx="3" cy="12" r="1" fill="currentColor" />
              <circle cx="3" cy="18" r="1" fill="currentColor" />
            </svg>
          }
          title="Sin movimientos"
          subtitle="Esta cuenta no tiene transacciones aún."
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {txs.map((tx) => {
            const cat = ctx.categories.find((c) => c.name === tx.category);
            const isIncome = tx.type === "income";
            const isTransfer = tx.type === "transfer";
            const isIncoming = isTransfer && tx.toAccountId === acct.id;
            const displayAmount = isIncoming
              ? (tx.toAmount ?? tx.amount)
              : transactionDisplayAmount(tx);
            const displayCurrency = isIncoming ? acct.currency : tx.currency;
            return (
              <div
                key={tx.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  background: C.surface,
                  borderRadius: 14,
                  padding: "12px 14px",
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: C.surface2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    color: isTransfer
                      ? isIncoming
                        ? C.income
                        : C.expense
                      : C.muted,
                  }}
                >
                  {isTransfer ? (
                    <TxDirIcon
                      type={isIncoming ? "income" : "expense"}
                      size={16}
                    />
                  ) : (
                    <CatIcon
                      name={tx.category}
                      icon={
                        ctx.categories.find(
                          (category) => category.name === tx.category,
                        )?.icon
                      }
                      size={16}
                    />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 13,
                      fontWeight: 600,
                      color: C.text,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {tx.description || tx.category}
                  </p>
                  <p
                    style={{ margin: "2px 0 0", fontSize: 11, color: C.muted }}
                  >
                    {fmtDate(tx.date)}
                  </p>
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: C.numeric,
                    flexShrink: 0,
                    color: isTransfer
                      ? isIncoming
                        ? C.income
                        : C.expense
                      : isIncome
                        ? C.income
                        : C.expense,
                  }}
                >
                  {isTransfer ? (isIncoming ? "+" : "−") : isIncome ? "+" : "−"}
                  {fmtCurrency(displayAmount, displayCurrency)}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Modal para crear una cuenta ───────────────────────────────────────────────
function CreateAccountModal({ onClose }: { onClose: () => void }) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [scope, setScope] = useState<"nacional" | "internacional">(
    "internacional",
  );
  const [balance, setBalance] = useState("");
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [error, setError] = useState("");

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("El nombre es requerido.");
      return;
    }
    const newAcct: Account = {
      id: uid(),
      userId: ctx.user.id,
      name: name.trim(),
      currency,
      balance: parseFloat(balance) || 0,
      createdAt: new Date().toISOString(),
      color,
      ...(currency === "USD" ? { scope } : {}),
    };
    try {
      await ctx.updateAccounts([...ctx.accounts, newAcct]);
      onClose();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "No se pudo crear la cuenta.",
      );
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: C.surface,
          borderRadius: "24px 24px 0 0",
          width: "100%",
          maxWidth: 480,
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{ display: "flex", justifyContent: "center", paddingTop: 12 }}
        >
          <div
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              background: C.border,
            }}
          />
        </div>
        <div style={{ padding: "12px 24px 28px" }}>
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
              Nueva cuenta
            </h3>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: C.surface2,
                border: "none",
                color: C.muted,
                width: 32,
                height: 32,
                borderRadius: 10,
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
          <form
            onSubmit={handleCreate}
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            <Input
              label="Nombre de la cuenta"
              type="text"
              placeholder="Ej. Banco Venezuela"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Select
              label="Moneda"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
            >
              {CURRENCIES.filter(
                (c) => c.code === "USD" || c.code === "VES",
              ).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.label}
                </option>
              ))}
            </Select>
            {currency === "USD" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: C.muted,
                  }}
                >
                  Tipo de cuenta USD
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  {(
                    [
                      ["nacional", "Nacional"],
                      ["internacional", "Internacional"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setScope(val)}
                      style={{
                        flex: 1,
                        padding: "10px 8px",
                        borderRadius: 12,
                        border: "none",
                        background:
                          scope === val ? `${C.primary}18` : C.surface2,
                        outline:
                          scope === val
                            ? `2px solid ${C.primary}`
                            : `1px solid ${C.border}`,
                        color: scope === val ? C.primary : C.text,
                        fontSize: 13,
                        fontWeight: scope === val ? 700 : 500,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Input
              label="Saldo inicial (opcional)"
              type="number"
              placeholder="0.00"
              step="0.01"
              min="0"
              style={{ fontFamily: C.numeric }}
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: C.muted,
                }}
              >
                Color
              </label>
              <ColorPicker
                colors={[...ACCOUNT_COLORS]}
                value={color}
                onChange={setColor}
              />
            </div>
            {error && <Alert msg={error} />}
            <Btn type="submit" fullWidth>
              Crear cuenta
            </Btn>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Modal para editar una cuenta ─────────────────────────────────────────────
function EditAccountModal({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [name, setName] = useState(account.name);
  const [balance, setBalance] = useState(String(account.balance));
  const [color, setColor] = useState(readableAccountColor(account.color));
  const [error, setError] = useState("");

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("El nombre es requerido.");
      return;
    }
    const updatedBalance = Number(balance);
    if (!Number.isFinite(updatedBalance) || updatedBalance < 0) {
      setError("El saldo debe ser un número igual o mayor que 0.");
      return;
    }
    try {
      await ctx.updateAccounts(
        ctx.accounts.map((a) =>
          a.id === account.id
            ? {
                ...a,
                name: name.trim(),
                balance: updatedBalance,
                color,
              }
            : a,
        ),
      );
      onClose();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "No se pudo guardar la cuenta.",
      );
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: C.surface,
          borderRadius: 20,
          padding: 28,
          maxWidth: 400,
          width: "100%",
        }}
      >
        <p
          style={{
            margin: "0 0 20px",
            fontSize: 18,
            fontWeight: 700,
            fontFamily: C.display,
            color: C.text,
          }}
        >
          Editar cuenta
        </p>
        <form
          onSubmit={handleSave}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <Input
            label="Nombre"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Saldo actual"
            type="number"
            step="0.01"
            min="0"
            style={{ fontFamily: C.numeric }}
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            required
          />
          <p style={{ margin: "-8px 0 0", fontSize: 12, color: C.muted }}>
            Cambiar el saldo no modifica el historial de movimientos.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label
              style={{
                fontSize: 11,
                fontWeight: 500,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: C.muted,
              }}
            >
              Color
            </label>
            <ColorPicker
              colors={[...ACCOUNT_COLORS]}
              value={color}
              onChange={setColor}
            />
          </div>
          {error && <Alert msg={error} />}
          <div style={{ display: "flex", gap: 10 }}>
            <Btn type="submit" style={{ flex: 1 }}>
              Guardar
            </Btn>
            <Btn variant="ghost" onClick={onClose} style={{ flex: 1 }}>
              Cancelar
            </Btn>
          </div>
        </form>
      </div>
    </div>
  );
}
