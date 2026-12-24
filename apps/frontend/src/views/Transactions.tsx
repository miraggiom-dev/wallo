import { useState, useContext, useMemo } from "react";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pencil,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { AppContext } from "../App";
import {
  useC,
  Empty,
  Btn,
  Alert,
  Select,
  CatIcon,
  TxDirIcon,
} from "../components/UI";
import { TxModal, TransferModal, FAB } from "../components/TxModal";
import {
  fmtCurrency,
  fmtDate,
  toUSD,
  transactionDisplayAmount,
} from "../store";
import type { Transaction } from "../types";
import { getErrorMessage } from "../lib/errors";

export function TransactionsView() {
  const C = useC();
  const ctx = useContext(AppContext)!;

  const [showTx, setShowTx] = useState(false);
  const [txInitType, setTxInitType] = useState<"income" | "expense">("expense");
  const [showTransfer, setShowTransfer] = useState(false);
  const [editId, setEditId] = useState<string | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [search, setSearch] = useState("");
  const [displayMonth, setDisplayMonth] = useState(() => new Date());

  // Filtros.
  const [filterType, setFilterType] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterSubcat, setFilterSubcat] = useState("");
  const [filterCurrency, setFilterCurrency] = useState("");
  const [filterAccount, setFilterAccount] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const userTxs = ctx.transactions.filter((t) => t.userId === ctx.user.id);
  const userAccounts = ctx.accounts.filter((a) => a.userId === ctx.user.id);
  const monthKey = `${displayMonth.getFullYear()}-${String(
    displayMonth.getMonth() + 1,
  ).padStart(2, "0")}`;
  const monthTransactions = userTxs.filter((tx) =>
    tx.date.startsWith(monthKey),
  );
  const monthIncome = monthTransactions
    .filter((tx) => tx.type === "income")
    .reduce(
      (total, tx) =>
        total + toUSD(transactionDisplayAmount(tx), tx.currency, ctx.rates),
      0,
    );
  const monthExpense = monthTransactions
    .filter((tx) => tx.type === "expense")
    .reduce(
      (total, tx) =>
        total + toUSD(transactionDisplayAmount(tx), tx.currency, ctx.rates),
      0,
    );

  const selectedCat = ctx.categories.find((c) => c.name === filterCat);
  const subcats = selectedCat?.subcategories ?? [];

  const filtered = useMemo(() => {
    return userTxs.filter((tx) => {
      if (!tx.date.startsWith(monthKey)) return false;
      if (filterType && tx.type !== filterType) return false;
      if (filterCat && tx.category !== filterCat) return false;
      if (filterSubcat && tx.subcategory !== filterSubcat) return false;
      if (filterCurrency && tx.currency !== filterCurrency) return false;
      if (filterAccount && tx.accountId !== filterAccount) return false;
      if (filterFrom && tx.date < filterFrom) return false;
      if (filterTo && tx.date > filterTo) return false;
      if (
        search &&
        !`${tx.description ?? ""} ${tx.category} ${tx.subcategory ?? ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [
    userTxs,
    filterType,
    filterCat,
    filterSubcat,
    filterCurrency,
    filterAccount,
    filterFrom,
    filterTo,
    search,
    monthKey,
  ]);

  const groupedTransactions = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const group = groups.get(tx.date) ?? [];
      group.push(tx);
      groups.set(tx.date, group);
    }
    for (const transactions of groups.values()) {
      transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return [...groups.entries()].sort(([dateA], [dateB]) =>
      dateB.localeCompare(dateA),
    );
  }, [filtered]);

  const hasFilters =
    search ||
    filterType ||
    filterCat ||
    filterSubcat ||
    filterCurrency ||
    filterAccount ||
    filterFrom ||
    filterTo;

  function clearFilters() {
    setSearch("");
    setFilterType("");
    setFilterCat("");
    setFilterSubcat("");
    setFilterCurrency("");
    setFilterAccount("");
    setFilterFrom("");
    setFilterTo("");
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleteError("");
    try {
      await ctx.updateTransactions(
        ctx.transactions.filter((transaction) => transaction.id !== deleteId),
      );
    } catch (error) {
      setDeleteError(getErrorMessage(error, "No se pudo eliminar el movimiento."));
      return;
    }

    setDeleteId(null);
  }

  return (
    <div style={{ padding: "20px 16px 16px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 18,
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
            Movimientos
          </h2>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: C.muted }}>
            Historial de tus movimientos
          </p>
        </div>
        <button
          onClick={() => setShowFilters((p) => !p)}
          style={{
            display: "grid",
            placeItems: "center",
            width: 42,
            height: 42,
            background: hasFilters ? `${C.primary}20` : C.surface,
            border: "none",
            borderRadius: 12,
            color: hasFilters ? C.primary : C.muted,
            cursor: "pointer",
          }}
          aria-label={hasFilters ? "Filtros activos" : "Filtrar movimientos"}
        >
          <SlidersHorizontal size={19} />
        </button>
      </div>

      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: C.surface,
          borderRadius: 18,
          padding: "12px 16px",
          marginBottom: 14,
          color: C.muted,
        }}
      >
        <Search size={19} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar movimiento..."
          aria-label="Buscar movimiento"
          style={{
            width: "100%",
            border: "none",
            outline: "none",
            background: "transparent",
            color: C.text,
            fontSize: 14,
            fontFamily: C.body,
          }}
        />
      </label>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: C.surface,
          borderRadius: 18,
          padding: 6,
          marginBottom: 14,
        }}
      >
        <button
          type="button"
          aria-label="Mes anterior"
          onClick={() =>
            setDisplayMonth(
              (month) => new Date(month.getFullYear(), month.getMonth() - 1, 1),
            )
          }
          style={{
            display: "grid",
            placeItems: "center",
            width: 38,
            height: 38,
            border: "none",
            borderRadius: 12,
            background: C.surface2,
            color: C.text,
            cursor: "pointer",
          }}
        >
          <ChevronLeft size={20} />
        </button>
        <span
          style={{
            color: C.text,
            fontSize: 15,
            fontWeight: 600,
            textTransform: "capitalize",
          }}
        >
          {displayMonth.toLocaleDateString("es-VE", { month: "long" })}{" "}
          {displayMonth.getFullYear()}
        </span>
        <button
          type="button"
          aria-label="Mes siguiente"
          onClick={() =>
            setDisplayMonth(
              (month) => new Date(month.getFullYear(), month.getMonth() + 1, 1),
            )
          }
          style={{
            display: "grid",
            placeItems: "center",
            width: 38,
            height: 38,
            border: "none",
            borderRadius: 12,
            background: C.surface2,
            color: C.text,
            cursor: "pointer",
          }}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 12,
          marginBottom: 22,
        }}
      >
        {[
          {
            label: "Ingresos",
            amount: monthIncome,
            color: C.income,
            icon: <ArrowUpRight size={19} />,
          },
          {
            label: "Egresos",
            amount: monthExpense,
            color: C.expense,
            icon: <ArrowDownRight size={19} />,
          },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              background: C.surface,
              borderRadius: 18,
              padding: "14px 16px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 7,
              }}
            >
              <span style={{ color: item.color }}>{item.icon}</span>
              <span style={{ color: C.muted, fontSize: 13 }}>{item.label}</span>
            </div>
            <strong
              style={{
                color: C.text,
                fontSize: 16,
                fontFamily: C.numeric,
              }}
            >
              {fmtCurrency(item.amount, "USD")}
            </strong>
          </div>
        ))}
      </div>

      {/* Panel de filtros */}
      {showFilters && (
        <div
          style={{
            background: C.surface,
            borderRadius: 18,
            padding: 18,
            marginBottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
            <Select
              label="Tipo"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="income">Ingresos</option>
              <option value="expense">Gastos</option>
              <option value="transfer">Transferencias</option>
            </Select>
            <Select
              label="Moneda"
              value={filterCurrency}
              onChange={(e) => setFilterCurrency(e.target.value)}
            >
              <option value="">Todas</option>
              <option value="VES">VES</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="P2P">P2P</option>
            </Select>
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
            <Select
              label="Categoría"
              value={filterCat}
              onChange={(e) => {
                setFilterCat(e.target.value);
                setFilterSubcat("");
              }}
            >
              <option value="">Todas</option>
              {ctx.categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Subcategoría"
              value={filterSubcat}
              onChange={(e) => setFilterSubcat(e.target.value)}
            >
              <option value="">Todas</option>
              {subcats.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <Select
            label="Cuenta"
            value={filterAccount}
            onChange={(e) => setFilterAccount(e.target.value)}
          >
            <option value="">Todas las cuentas</option>
            {userAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}
          >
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
                Desde
              </label>
              <input
                type="date"
                value={filterFrom}
                onChange={(e) => setFilterFrom(e.target.value)}
                style={{
                  background: C.surface2,
                  border: "none",
                  borderRadius: 12,
                  padding: "10px 14px",
                  color: C.text,
                  fontSize: 13,
                  fontFamily: C.body,
                  outline: "none",
                }}
              />
            </div>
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
                Hasta
              </label>
              <input
                type="date"
                value={filterTo}
                onChange={(e) => setFilterTo(e.target.value)}
                style={{
                  background: C.surface2,
                  border: "none",
                  borderRadius: 12,
                  padding: "10px 14px",
                  color: C.text,
                  fontSize: 13,
                  fontFamily: C.body,
                  outline: "none",
                }}
              />
            </div>
          </div>
          {hasFilters && (
            <button
              onClick={clearFilters}
              style={{
                background: "none",
                border: "none",
                color: C.primary,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: C.body,
                textAlign: "left",
                padding: 0,
              }}
            >
              × Limpiar filtros
            </button>
          )}
        </div>
      )}

      {/* Lista de movimientos */}
      {filtered.length === 0 ? (
        <Empty
          icon={<TxDirIcon type="expense" size={40} />}
          title="Sin resultados"
          subtitle={
            hasFilters
              ? "Ajusta los filtros."
              : "Registra tu primer movimiento."
          }
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {groupedTransactions.map(([date, transactions]) => {
            const income = transactions
              .filter((tx) => tx.type === "income")
              .reduce(
                (total, tx) =>
                  total +
                  toUSD(
                    transactionDisplayAmount(tx),
                    tx.currency,
                    ctx.rates,
                  ),
                0,
              );
            const expense = transactions
              .filter((tx) => tx.type === "expense")
              .reduce(
                (total, tx) =>
                  total +
                  toUSD(
                    transactionDisplayAmount(tx),
                    tx.currency,
                    ctx.rates,
                  ),
                0,
              );

            return (
              <section key={date}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 8,
                    color: C.muted,
                    fontSize: 12,
                  }}
                >
                  <span>{formatDayLabel(date)}</span>
                  <span style={{ display: "flex", gap: 10 }}>
                    {income > 0 && (
                      <span style={{ color: C.income, fontFamily: C.numeric }}>
                        {fmtCurrency(income, "USD")}
                      </span>
                    )}
                    {expense > 0 && (
                      <span style={{ color: C.expense, fontFamily: C.numeric }}>
                        {fmtCurrency(expense, "USD")}
                      </span>
                    )}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    background: C.surface,
                    borderRadius: 20,
                    padding: "4px 14px",
                  }}
                >
                  {transactions.map((tx) => (
                    <TxRow
                      key={tx.id}
                      tx={tx}
                      onSelect={() => setSelectedTx(tx)}
                      onEdit={() => setEditId(tx.id)}
                      onDelete={() => setDeleteId(tx.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {selectedTx && (
        <TransactionDetails
          tx={selectedTx}
          onClose={() => setSelectedTx(null)}
          onEdit={() => {
            setEditId(selectedTx.id);
            setSelectedTx(null);
          }}
          onDelete={() => {
            setDeleteId(selectedTx.id);
            setSelectedTx(null);
          }}
        />
      )}

      {/* Modal de edición */}
      {editId && (
        <TxModal editTxId={editId} onClose={() => setEditId(undefined)} />
      )}

      {/* Confirmación de eliminación */}
      {deleteId && (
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
              ¿Eliminar movimiento?
            </p>
            <p style={{ margin: "0 0 20px", fontSize: 14, color: C.muted }}>
              Esta acción revertirá el efecto sobre el saldo de la cuenta y no
              se puede deshacer.
            </p>
            {deleteError && <Alert msg={deleteError} />}
            <div style={{ display: "flex", gap: 10 }}>
              <Btn variant="danger" onClick={confirmDelete} style={{ flex: 1 }}>
                Eliminar
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => {
                  setDeleteId(null);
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

      <FAB
        onNewTx={(t) => {
          setTxInitType(t);
          setShowTx(true);
        }}
        onTransfer={() => setShowTransfer(true)}
      />
      {showTx && (
        <TxModal onClose={() => setShowTx(false)} initialType={txInitType} />
      )}
      {showTransfer && <TransferModal onClose={() => setShowTransfer(false)} />}
    </div>
  );
}

// ─── Fila de movimiento ───────────────────────────────────────────────────────
function formatDayLabel(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const dayKey = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;

  if (date === dayKey(today)) return "Hoy";
  if (date === dayKey(yesterday)) return "Ayer";
  return Number.isNaN(parsed.getTime()) ? date : fmtDate(date);
}

function TxRow({
  tx,
  onSelect,
  onEdit,
  onDelete,
}: {
  tx: Transaction;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const C = useC();
  const isIncome = tx.type === "income";
  const isTransfer = tx.type === "transfer";
  const time = new Date(tx.createdAt);
  const timeLabel = Number.isNaN(time.getTime())
    ? ""
    : time.toLocaleTimeString("es-VE", { hour: "numeric", minute: "2-digit" });
  const title =
    tx.description ||
    (isTransfer ? "Transferencia" : isIncome ? "Ingreso" : "Egreso");

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 0",
        cursor: "pointer",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          background: C.surface2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          color: isTransfer ? C.muted : isIncome ? C.income : C.expense,
        }}
      >
        {isTransfer ? (
          <ArrowLeftRight size={18} />
        ) : isIncome ? (
          <ArrowUpRight size={18} />
        ) : (
          <ArrowDownRight size={18} />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            margin: 0,
            fontSize: 14,
            fontWeight: 600,
            color: C.text,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </p>
        <p style={{ margin: "2px 0 0", fontSize: 11, color: C.muted }}>
          {timeLabel}
        </p>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 4,
          flexShrink: 0,
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 14,
            fontWeight: 700,
            fontFamily: C.numeric,
            color: isTransfer ? C.muted : isIncome ? C.income : C.expense,
          }}
        >
          {isTransfer ? "↔" : isIncome ? "+" : "−"}
          {fmtCurrency(tx.amount, tx.currency)}
        </p>
        <div style={{ display: "flex", gap: 4 }}>
          {tx.type !== "transfer" && (
            <button
              onClick={(event) => {
                event.stopPropagation();
                onEdit();
              }}
              type="button"
              aria-label={`Editar ${title}`}
              style={{
                background: "none",
                border: "none",
                color: C.muted,
                cursor: "pointer",
                padding: "2px 6px",
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
              }}
              title="Editar"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          )}
          <button
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            type="button"
            aria-label={`Eliminar ${title}`}
            style={{
              background: "none",
              border: "none",
              color: C.muted,
              cursor: "pointer",
              padding: "2px 6px",
              borderRadius: 6,
              display: "flex",
              alignItems: "center",
            }}
            title="Eliminar"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

function iconButtonStyle(color: string): React.CSSProperties {
  return {
    display: "grid",
    placeItems: "center",
    width: 34,
    height: 34,
    border: "none",
    borderRadius: 10,
    background: "transparent",
    color,
    cursor: "pointer",
  };
}

function TransactionDetails({
  tx,
  onClose,
  onEdit,
  onDelete,
}: {
  tx: Transaction;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const account = ctx.accounts.find((item) => item.id === tx.accountId);
  const destination = tx.toAccountId
    ? ctx.accounts.find((item) => item.id === tx.toAccountId)
    : null;
  const isIncome = tx.type === "income";
  const isTransfer = tx.type === "transfer";
  const color = isTransfer ? C.primary : isIncome ? C.income : C.expense;
  const time = new Date(tx.createdAt);
  const timeLabel = Number.isNaN(time.getTime())
    ? ""
    : time.toLocaleTimeString("es-VE", { hour: "numeric", minute: "2-digit" });
  const rows = [
    {
      label: "Cuándo",
      value: `${fmtDate(tx.date)}${timeLabel ? ` · ${timeLabel}` : ""}`,
      icon: <CalendarDays size={18} />,
    },
    {
      label: "Cuenta",
      value: account?.name ?? "Cuenta no disponible",
      icon: <WalletCards size={18} />,
    },
    {
      label: "Tipo",
      value: isTransfer ? "Transferencia" : isIncome ? "Ingreso" : "Egreso",
      icon: <ArrowLeftRight size={18} />,
    },
    {
      label: "Categoría",
      value: `${tx.category}${tx.subcategory ? ` · ${tx.subcategory}` : ""}`,
      icon: <Tag size={18} />,
    },
    ...(destination
      ? [
          {
            label: "Hacia",
            value: `${destination.name} · ${fmtCurrency(
              tx.toAmount ?? tx.amount,
              destination.currency,
            )}`,
            icon: <WalletCards size={18} />,
          },
        ]
      : []),
    ...(tx.commission
      ? [
          {
            label: "Comisión",
            value: fmtCurrency(
              tx.commission,
              tx.commissionCurrency ?? tx.currency,
            ),
            icon: <ArrowDownRight size={18} />,
          },
        ]
      : []),
    {
      label: "Nota",
      value: tx.description || "Sin nota",
      icon: <Clock3 size={18} />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-details-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 110,
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-end",
        padding: 12,
        background: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 680,
          maxHeight: "90vh",
          overflowY: "auto",
          padding: 20,
          borderRadius: 24,
          background: C.bg,
          color: C.text,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 22,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            style={iconButtonStyle(C.text)}
          >
            <X size={20} />
          </button>
          <h2
            id="transaction-details-title"
            style={{ margin: 0, fontSize: 18, fontWeight: 700 }}
          >
            Movimiento
          </h2>
          {isTransfer ? (
            <span style={{ width: 34 }} aria-hidden="true" />
          ) : (
            <button
              type="button"
              onClick={onEdit}
              aria-label="Editar movimiento"
              style={{ ...iconButtonStyle(C.text), background: C.primary }}
            >
              <Pencil size={18} />
            </button>
          )}
        </div>

        <div style={{ textAlign: "center", marginBottom: 26 }}>
          <div
            style={{
              display: "grid",
              placeItems: "center",
              width: 76,
              height: 76,
              margin: "0 auto 14px",
              borderRadius: 20,
              background: `${color}20`,
              color,
            }}
          >
            {isTransfer ? (
              <ArrowLeftRight size={30} />
            ) : isIncome ? (
              <ArrowUpRight size={30} />
            ) : (
              <ArrowDownRight size={30} />
            )}
          </div>
          <p
            style={{
              margin: "0 0 8px",
              color,
              fontSize: 30,
              fontWeight: 800,
              fontFamily: C.numeric,
            }}
          >
            {isTransfer ? "" : isIncome ? "+" : "−"}
            {fmtCurrency(tx.amount, tx.currency)}
          </p>
          <p style={{ margin: "0 0 12px", fontSize: 16 }}>
            {tx.description || tx.category}
          </p>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "8px 12px",
              borderRadius: 12,
              background: `${color}18`,
              color,
              fontSize: 13,
            }}
          >
            <CatIcon
              name={tx.category}
              icon={ctx.categories.find((item) => item.name === tx.category)?.icon}
              size={16}
            />
            {tx.category}
          </span>
        </div>

        <h3
          style={{
            margin: "0 0 10px 4px",
            color: C.muted,
            fontSize: 12,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          Detalles
        </h3>
        <div
          style={{
            padding: "4px 14px",
            borderRadius: 18,
            background: C.surface,
          }}
        >
          {rows.map((row, index) => (
            <div
              key={row.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                minHeight: 54,
                borderBottom:
                  index < rows.length - 1 ? `1px solid ${C.surface2}` : "none",
              }}
            >
              <span style={{ display: "flex", color: C.muted }}>{row.icon}</span>
              <span style={{ color: C.muted, fontSize: 13 }}>{row.label}</span>
              <span
                style={{
                  marginLeft: "auto",
                  maxWidth: "62%",
                  overflowWrap: "anywhere",
                  color: C.text,
                  fontSize: 13,
                  fontFamily: C.numeric,
                  textAlign: "right",
                }}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onDelete}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            margin: "14px 0 0 auto",
            padding: 10,
            border: "none",
            background: "transparent",
            color: C.expense,
            cursor: "pointer",
            fontFamily: C.body,
          }}
        >
          <Trash2 size={16} />
          Eliminar movimiento
        </button>
      </div>
    </div>
  );
}
