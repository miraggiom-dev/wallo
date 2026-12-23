import { useState, useContext, useMemo } from "react";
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
import { fmtCurrency, fmtDate } from "../store";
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

  const selectedCat = ctx.categories.find((c) => c.name === filterCat);
  const subcats = selectedCat?.subcategories ?? [];

  const filtered = useMemo(() => {
    return userTxs.filter((tx) => {
      if (filterType && tx.type !== filterType) return false;
      if (filterCat && tx.category !== filterCat) return false;
      if (filterSubcat && tx.subcategory !== filterSubcat) return false;
      if (filterCurrency && tx.currency !== filterCurrency) return false;
      if (filterAccount && tx.accountId !== filterAccount) return false;
      if (filterFrom && tx.date < filterFrom) return false;
      if (filterTo && tx.date > filterTo) return false;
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
  ]);

  const hasFilters =
    filterType ||
    filterCat ||
    filterSubcat ||
    filterCurrency ||
    filterAccount ||
    filterFrom ||
    filterTo;

  function clearFilters() {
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
    <div style={{ padding: "20px 16px 16px", maxWidth: 680, margin: "0 auto" }}>
      {/* Encabezado */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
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
            {filtered.length} registros
          </p>
        </div>
        <button
          onClick={() => setShowFilters((p) => !p)}
          style={{
            background: hasFilters ? `${C.primary}20` : C.surface2,
            border: `1px solid ${hasFilters ? C.primary : C.border}`,
            borderRadius: 10,
            padding: "8px 14px",
            color: hasFilters ? C.primary : C.muted,
            fontSize: 13,
            cursor: "pointer",
            fontFamily: C.body,
            fontWeight: 500,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="8" y1="12" x2="16" y2="12" />
            <line x1="11" y1="18" x2="13" y2="18" />
          </svg>
          {hasFilters ? "Filtros activos" : "Filtrar"}
        </button>
      </div>

      {/* Panel de filtros */}
      {showFilters && (
        <div
          style={{
            background: C.surface,
            border: `1px solid ${C.border}`,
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
              <option value="USDT">USDT ($)</option>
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
                  border: `1px solid ${C.border}`,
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
                  border: `1px solid ${C.border}`,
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
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.map((tx) => (
            <TxRow
              key={tx.id}
              tx={tx}
              onEdit={() => setEditId(tx.id)}
              onDelete={() => setDeleteId(tx.id)}
            />
          ))}
        </div>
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
              border: `1px solid ${C.border}`,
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
function TxRow({
  tx,
  onEdit,
  onDelete,
}: {
  tx: Transaction;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [hover, setHover] = useState(false);
  const acct = ctx.accounts.find((a) => a.id === tx.accountId);
  const toAcct = tx.toAccountId
    ? ctx.accounts.find((a) => a.id === tx.toAccountId)
    : null;
  const cat = ctx.categories.find((c) => c.name === tx.category);
  const isIncome = tx.type === "income";
  const isTransfer = tx.type === "transfer";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        background: hover ? C.surface2 : C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: 16,
        padding: "12px 14px",
        transition: "background 0.15s",
        cursor: "default",
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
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
          <TxDirIcon type="transfer" size={18} />
        ) : (
          <CatIcon
            name={tx.category}
            icon={
              ctx.categories.find((category) => category.name === tx.category)
                ?.icon
            }
            size={18}
          />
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
          {tx.description || tx.category}
        </p>
        <p style={{ margin: "2px 0 0", fontSize: 11, color: C.muted }}>
          {tx.category}
          {tx.subcategory ? ` › ${tx.subcategory}` : ""}
          {" · "}
          {acct?.name}
          {isTransfer && toAcct ? ` → ${toAcct.name}` : ""}
          {" · "}
          {fmtDate(tx.date)}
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
            fontFamily: C.display,
            color: isTransfer ? C.muted : isIncome ? C.income : C.expense,
          }}
        >
          {isTransfer ? "↔" : isIncome ? "+" : "−"}
          {fmtCurrency(tx.amount, tx.currency)}
        </p>
        <div style={{ display: "flex", gap: 4 }}>
          {tx.type !== "transfer" && (
            <button
              onClick={onEdit}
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
            onClick={onDelete}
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
