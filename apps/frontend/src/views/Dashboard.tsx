import { useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Plus,
  ReceiptText,
  Tags,
  WalletCards,
  X,
} from "lucide-react";
import { AppContext } from "../App";
import {
  useC,
  Empty,
  CurrencyIcon,
  CatIcon,
  TxDirIcon,
} from "../components/UI";
import { TxModal, TransferModal, FAB } from "../components/TxModal";
import {
  toUSD,
  fmtCurrency,
  fmtUSD,
  fmtDate,
  transactionDisplayAmount,
  readableAccountColor,
} from "../store";
import type { Currency } from "../types";

type DashboardWidget =
  | "accounts"
  | "categories"
  | "transactions"
  | "transfer"
  | "income"
  | "expense";

export function DashboardView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [showTx, setShowTx] = useState(false);
  const [txInitType, setTxInitType] = useState<"income" | "expense">("expense");
  const [showTransfer, setShowTransfer] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [widgets, setWidgets] = useState<DashboardWidget[]>(() => {
    try {
      const saved = localStorage.getItem("wallo-dashboard-widgets");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (
          Array.isArray(parsed) &&
          parsed.every((widget) =>
            ["accounts", "categories", "transactions", "transfer", "income", "expense"].includes(
              widget,
            ),
          )
        ) {
          return parsed as DashboardWidget[];
        }
      }
    } catch (error) {
      console.error("No se pudieron cargar los widgets del dashboard.", error);
    }
    return ["accounts", "categories"];
  });

  const userAccounts = ctx.accounts.filter((a) => a.userId === ctx.user.id);
  const userTxs = ctx.transactions.filter((t) => t.userId === ctx.user.id);

  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Totales del dashboard.
  const { totalUSD, byCurrency, monthIncome, monthExpense } = useMemo(() => {
      const monthTxs = userTxs.filter((t) => t.date.startsWith(thisMonth));

      const totalUSD = userAccounts.reduce(
        (s, a) => s + toUSD(a.balance, a.currency, ctx.rates),
        0,
      );
      const byCurrency: Record<string, number> = {};
      for (const a of userAccounts) {
        byCurrency[a.currency] = (byCurrency[a.currency] ?? 0) + a.balance;
      }

      const monthIncome = monthTxs
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + toUSD(t.amount, t.currency, ctx.rates), 0);
      const monthExpense = monthTxs
        .filter((t) => t.type === "expense")
        .reduce(
          (s, t) =>
            s + toUSD(transactionDisplayAmount(t), t.currency, ctx.rates),
          0,
        );

      return { totalUSD, byCurrency, monthIncome, monthExpense };
    }, [userAccounts, userTxs, ctx.rates]);

  const recentTxs = [...userTxs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  function toggleWidget(widget: DashboardWidget) {
    const next = widgets.includes(widget)
      ? widgets.filter((item) => item !== widget)
      : [...widgets, widget];
    localStorage.setItem("wallo-dashboard-widgets", JSON.stringify(next));
    setWidgets(next);
  }

  const availableWidgets: {
    id: DashboardWidget;
    label: string;
    icon: ReactNode;
    onClick: () => void;
  }[] = [
    {
      id: "accounts",
      label: "Cuentas",
      icon: <WalletCards size={21} />,
      onClick: () => ctx.setView("accounts"),
    },
    {
      id: "categories",
      label: "Categorías",
      icon: <Tags size={21} />,
      onClick: () => ctx.setView("categories"),
    },
    {
      id: "transactions",
      label: "Movimientos",
      icon: <ArrowLeftRight size={21} />,
      onClick: () => ctx.setView("transactions"),
    },
    {
      id: "transfer",
      label: "Transferir",
      icon: <ArrowLeftRight size={21} />,
      onClick: () => setShowTransfer(true),
    },
    {
      id: "income",
      label: "Agregar ingreso",
      icon: <ArrowUpRight size={21} />,
      onClick: () => {
        setTxInitType("income");
        setShowTx(true);
      },
    },
    {
      id: "expense",
      label: "Agregar egreso",
      icon: <ReceiptText size={21} />,
      onClick: () => {
        setTxInitType("expense");
        setShowTx(true);
      },
    },
  ];

  return (
    <div
      style={{
        padding: "20px 16px 16px",
        margin: "0 auto",
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      <div
        style={{
          background: "linear-gradient(135deg, #A259C4 0%, #6D28D9 100%)",
          borderRadius: 24,
          padding: "24px 24px 20px",
          marginBottom: 20,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 220,
            height: 220,
            borderRadius: 28,
            background:
              "radial-gradient(circle, #ffffff18 0%, transparent 70%)",
            top: -50,
            right: -30,
            pointerEvents: "none",
          }}
        />
        <p
          style={{
            margin: "0 0 4px",
            color: "rgba(255,255,255,0.76)",
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          Mi balance general
        </p>
        <p
          style={{
            margin: "0 0 2px",
            fontSize: 36,
            fontWeight: 800,
            fontFamily: C.numeric,
            color: "#fff",
          }}
        >
          {fmtUSD(totalUSD)}
        </p>

        <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
          <div
            style={{
              flex: 1,
              background: "rgba(255,255,255,0.14)",
              borderRadius: 14,
              padding: "10px 14px",
              backdropFilter: "blur(4px)",
            }}
          >
            <p
              style={{
                margin: "0 0 5px",
                color: "rgba(255,255,255,0.72)",
                fontSize: 11,
              }}
            >
              Ingresos del mes
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <ArrowUpRight
                size={18}
                color="#6EE7B7"
                aria-hidden="true"
              />
              <span
                style={{
                  fontWeight: 700,
                  fontFamily: C.numeric,
                  color: "#fff",
                  fontSize: 15,
                }}
              >
                {fmtUSD(monthIncome)}
              </span>
            </div>
          </div>
          <div
            style={{
              flex: 1,
              background: "rgba(255,255,255,0.14)",
              borderRadius: 14,
              padding: "10px 14px",
              backdropFilter: "blur(4px)",
            }}
          >
            <p
              style={{
                margin: "0 0 5px",
                color: "rgba(255,255,255,0.72)",
                fontSize: 11,
              }}
            >
              Egresos del mes
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <ArrowDownRight
                size={18}
                color="#FCA5A5"
                aria-hidden="true"
              />
              <span
                style={{
                  fontWeight: 700,
                  fontFamily: C.numeric,
                  color: "#fff",
                  fontSize: 15,
                }}
              >
                {fmtUSD(monthExpense)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(64px, 1fr))",
          gap: 10,
          marginBottom: 24,
          maxWidth: 640,
        }}
      >
        {availableWidgets
          .filter((widget) => widgets.includes(widget.id))
          .map((widget) => (
            <button
              type="button"
              key={widget.id}
              onClick={widget.onClick}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 7,
                padding: 4,
                border: "none",
                background: "transparent",
                color: C.text,
                cursor: "pointer",
                fontFamily: C.body,
                fontSize: 11,
              }}
            >
              <span
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 54,
                  height: 54,
                  borderRadius: 15,
                  background: C.surface,
                  color: C.primary,
                }}
              >
                {widget.icon}
              </span>
              <span style={{ textAlign: "center" }}>{widget.label}</span>
            </button>
          ))}
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        {[
          { label: "USD / VES", value: `Bs. ${ctx.rates.USD.toFixed(2)}` },
          { label: "EUR / VES", value: `Bs. ${ctx.rates.EUR.toFixed(2)}` },
          { label: "P2P / VES", value: `Bs. ${ctx.rates.P2P.toFixed(2)}` },
        ].map((rate) => (
          <div
            key={rate.label}
            style={{
              background: C.surface,
              borderRadius: 12,
              padding: "10px 12px",
              flex: 1,
              minWidth: 95,
            }}
          >
            <p
              style={{
                margin: "0 0 3px",
                fontSize: 10,
                color: C.muted,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              {rate.label}
            </p>
            <strong
              style={{
                fontSize: 14,
                color: C.text,
                fontFamily: C.numeric,
              }}
            >
              {rate.value}
            </strong>
          </div>
        ))}
      </div>

      {Object.keys(byCurrency).length > 0 && (
        <section style={{ marginBottom: 20 }}>
          <p
            style={{
              margin: "0 0 10px",
              fontSize: 15,
              fontWeight: 700,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            Mis balances
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {(Object.entries(byCurrency) as [Currency, number][]).map(
              ([cur, bal]) => (
                <div
                  key={cur}
                  style={{
                    background: C.surface,
                    borderRadius: 16,
                    padding: "14px 16px",
                    flex: 1,
                    minWidth: 140,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <CurrencyIcon code={cur} size={24} />
                    <span
                      style={{ fontSize: 12, color: C.muted, fontWeight: 500 }}
                    >
                      {cur}
                    </span>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 20,
                      fontWeight: 800,
                      fontFamily: C.numeric,
                      color: C.text,
                    }}
                  >
                    {fmtCurrency(bal, cur)}
                  </p>
                </div>
              ),
            )}
          </div>
        </section>
      )}

      <section style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 15,
              fontWeight: 700,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            Cuentas
          </p>
          <button
            type="button"
            onClick={() => ctx.setView("accounts")}
            style={{
              background: "none",
              border: "none",
              color: C.primary,
              fontSize: 13,
              cursor: "pointer",
              fontFamily: C.body,
            }}
          >
            Ver todas →
          </button>
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            overflowX: "auto",
            paddingBottom: 6,
            marginLeft: -2,
            paddingLeft: 2,
          }}
        >
          {userAccounts.length === 0 ? (
            <p style={{ color: C.muted, fontSize: 13 }}>
              No tienes cuentas. Crea una en "Cuentas".
            </p>
          ) : (
            <>
              {userAccounts.map((acct) => (
                <div
                  key={acct.id}
                  style={{
                    flexShrink: 0,
                    background: C.surface,
                    borderRadius: 16,
                    padding: 16,
                    width: 152,
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      marginBottom: 10,
                      background: readableAccountColor(acct.color) + "22",
                      color: readableAccountColor(acct.color),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CurrencyIcon code={acct.currency} size={20} />
                  </div>
                  <p
                    style={{
                      margin: "0 0 4px",
                      fontSize: 12,
                      color: C.muted,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {acct.name}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      fontWeight: 700,
                      fontFamily: C.numeric,
                      color: C.text,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {fmtCurrency(acct.balance, acct.currency)}
                  </p>
                </div>
              ))}
              <button
                type="button"
                onClick={() => ctx.setView("accounts")}
                style={{
                  flexShrink: 0,
                  background: C.surface,
                  border: "none",
                  borderRadius: 16,
                  padding: 16,
                  width: 152,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  cursor: "pointer",
                  color: C.muted,
                }}
              >
                <span style={{ fontSize: 24 }}>+</span>
                <span style={{ fontSize: 12 }}>Nueva cuenta</span>
              </button>
            </>
          )}
        </div>
      </section>

      <section>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 15,
              fontWeight: 700,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            Últimos movimientos
          </p>
          <button
            type="button"
            onClick={() => ctx.setView("transactions")}
            style={{
              background: "none",
              border: "none",
              color: C.primary,
              fontSize: 13,
              cursor: "pointer",
              fontFamily: C.body,
            }}
          >
            Ver todo →
          </button>
        </div>
        {recentTxs.length === 0 ? (
          <Empty
            icon={<TxDirIcon type="income" size={40} />}
            title="Sin movimientos"
            subtitle='Usa el botón "+" para registrar uno.'
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recentTxs.map((tx) => {
              const acct = ctx.accounts.find((a) => a.id === tx.accountId);
              const isIncome = tx.type === "income";
              const isTransfer = tx.type === "transfer";
              const destination = isTransfer
                ? ctx.accounts.find((a) => a.id === tx.toAccountId)
                : undefined;
              return (
                <div
                  key={tx.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    background: C.surface,
                    borderRadius: 16,
                    padding: "12px 16px",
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
                      color: isTransfer
                        ? C.muted
                        : isIncome
                          ? C.income
                          : C.expense,
                    }}
                  >
                    {isTransfer ? (
                      <TxDirIcon type="transfer" size={18} />
                    ) : (
                      <CatIcon
                        name={tx.category}
                        icon={
                          ctx.categories.find(
                            (category) => category.name === tx.category,
                          )?.icon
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
                    <p
                      style={{
                        margin: 0,
                        fontSize: 11,
                        color: C.muted,
                        marginTop: 2,
                      }}
                    >
                      {acct?.name} · {fmtDate(tx.date)}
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
                        ? C.muted
                        : isIncome
                          ? C.income
                          : C.expense,
                    }}
                  >
                    {(() => {
                      if (!isTransfer) return isIncome ? "+" : "−";
                      const isIncoming = tx.toAccountId
                        ? ctx.accounts.some(
                            (a) =>
                              a.userId === ctx.user.id &&
                              a.id === tx.toAccountId,
                          )
                        : false;
                      return isIncoming ? "+" : "−";
                    })()}
                    {fmtCurrency(
                      isTransfer &&
                        tx.toAccountId &&
                        ctx.accounts.some(
                          (a) =>
                            a.userId === ctx.user.id && a.id === tx.toAccountId,
                        )
                        ? (tx.toAmount ?? tx.amount)
                        : transactionDisplayAmount(tx),
                      isTransfer && destination
                        ? destination.currency
                        : tx.currency,
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={() => setShowWidgetPicker(true)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          width: "100%",
          margin: "22px 0 12px",
          padding: 14,
          border: "none",
          borderRadius: 14,
          background: C.surface,
          color: C.primary,
          cursor: "pointer",
          fontFamily: C.body,
          fontSize: 14,
          fontWeight: 600,
        }}
      >
        <Plus size={18} />
        Agregar widgets
      </button>

      {showWidgetPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-widgets-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget)
              setShowWidgetPicker(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 110,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
            background: "rgba(0,0,0,0.65)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 420,
              maxHeight: "85vh",
              overflowY: "auto",
              padding: 20,
              borderRadius: 22,
              background: C.bg,
              color: C.text,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <h2
                id="dashboard-widgets-title"
                style={{ margin: 0, fontSize: 19, fontFamily: C.display }}
              >
                Widgets del dashboard
              </h2>
              <button
                type="button"
                onClick={() => setShowWidgetPicker(false)}
                aria-label="Cerrar selector de widgets"
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 36,
                  height: 36,
                  border: "none",
                  borderRadius: 10,
                  background: C.surface2,
                  color: C.muted,
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", color: C.muted, fontSize: 13 }}>
              Elige los accesos que quieres tener a mano.
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              {availableWidgets.map((widget) => {
                const selected = widgets.includes(widget.id);
                return (
                  <button
                    type="button"
                    key={widget.id}
                    aria-pressed={selected}
                    onClick={() => toggleWidget(widget.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: 12,
                      border: "none",
                      borderRadius: 12,
                      background: selected ? `${C.primary}18` : C.surface,
                      color: selected ? C.primary : C.text,
                      textAlign: "left",
                      cursor: "pointer",
                      fontFamily: C.body,
                    }}
                  >
                    {widget.icon}
                    <span style={{ flex: 1 }}>{widget.label}</span>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 18,
                        height: 18,
                        display: "grid",
                        placeItems: "center",
                        border: `1px solid ${selected ? C.primary : C.muted}`,
                        borderRadius: 5,
                        background: selected ? C.primary : "transparent",
                        color: "#fff",
                        fontSize: 12,
                      }}
                    >
                      {selected ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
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
