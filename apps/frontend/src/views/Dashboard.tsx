import { useContext, useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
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
  toVES,
  fmtCurrency,
  fmtUSD,
  fmtVES,
  fmtDate,
  transactionDisplayAmount,
} from "../store";
import type { Currency } from "../types";

export function DashboardView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [showTx, setShowTx] = useState(false);
  const [txInitType, setTxInitType] = useState<"income" | "expense">("expense");
  const [showTransfer, setShowTransfer] = useState(false);
  const [summaryCurrency, setSummaryCurrency] = useState<"USD" | "VES">("USD");

  const userAccounts = ctx.accounts.filter((a) => a.userId === ctx.user.id);
  const userTxs = ctx.transactions.filter((t) => t.userId === ctx.user.id);

  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Totales del dashboard.
  const { totalUSD, totalVES, byCurrency, monthIncome, monthExpense } =
    useMemo(() => {
      const monthTxs = userTxs.filter((t) => t.date.startsWith(thisMonth));

      const totalUSD = userAccounts.reduce(
        (s, a) => s + toUSD(a.balance, a.currency, ctx.rates),
        0,
      );
      const totalVES = totalUSD * ctx.rates.USD;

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

      return { totalUSD, totalVES, byCurrency, monthIncome, monthExpense };
    }, [userAccounts, userTxs, ctx.rates]);

  const recentTxs = [...userTxs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
  const showingVES = summaryCurrency === "VES";
  const displayTotal = showingVES ? fmtVES(totalVES) : fmtUSD(totalUSD);
  const displayIncome = showingVES
    ? fmtVES(monthIncome * ctx.rates.USD)
    : fmtUSD(monthIncome);
  const displayExpense = showingVES
    ? fmtVES(monthExpense * ctx.rates.USD)
    : fmtUSD(monthExpense);

  return (
    <div
      style={{
        padding: "20px 16px 16px",
        maxWidth: 680,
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
          style={{
            position: "absolute",
            width: 220,
            height: 220,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, #ffffff18 0%, transparent 70%)",
            top: -50,
            right: -30,
            pointerEvents: "none",
          }}
        />

        <button
          type="button"
          onClick={() =>
            setSummaryCurrency((currency) =>
              currency === "USD" ? "VES" : "USD",
            )
          }
          aria-label={
            showingVES ? "Mostrar totales en dólares" : "Mostrar totales en bolívares"
          }
          aria-pressed={showingVES}
          title={
            showingVES ? "Cambiar a dólares" : "Cambiar a bolívares"
          }
          style={{
            position: "absolute",
            top: 16,
            right: 16,
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 38,
            height: 38,
            border: "1px solid rgba(255,255,255,0.3)",
            borderRadius: 12,
            background: "rgba(255,255,255,0.14)",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          <ArrowLeftRight size={19} aria-hidden="true" />
        </button>

        <p
          style={{
            margin: "0 0 4px",
            color: "rgba(255,255,255,0.65)",
            fontSize: 12,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
          }}
        >
          Total en {showingVES ? "bolívares" : "dólares"}
        </p>
        <p
          style={{
            margin: "0 0 2px",
            fontSize: showingVES ? 30 : 36,
            fontWeight: 800,
            fontFamily: C.display,
            color: "#fff",
          }}
        >
          {displayTotal}
        </p>
        <p
          style={{
            margin: "0 0 20px",
            color: "rgba(255,255,255,0.55)",
            fontSize: 13,
          }}
        >
          ≈ {showingVES ? fmtUSD(totalUSD) : fmtVES(totalVES)} · Tasa USD/VES{" "}
          {ctx.rates.USD.toFixed(2)}
        </p>

        <div style={{ display: "flex", gap: 12 }}>
          <div
            style={{
              flex: 1,
              background: "rgba(255,255,255,0.12)",
              borderRadius: 14,
              padding: "10px 14px",
              backdropFilter: "blur(4px)",
            }}
          >
            <p
              style={{
                margin: "0 0 2px",
                color: "rgba(255,255,255,0.6)",
                fontSize: 11,
              }}
            >
              Ingresos del mes
            </p>
            <p
              style={{
                margin: 0,
                fontWeight: 700,
                fontFamily: C.display,
                color: "#fff",
                fontSize: 15,
              }}
            >
              +{displayIncome}
            </p>
          </div>
          <div
            style={{
              flex: 1,
              background: "rgba(255,255,255,0.12)",
              borderRadius: 14,
              padding: "10px 14px",
              backdropFilter: "blur(4px)",
            }}
          >
            <p
              style={{
                margin: "0 0 2px",
                color: "rgba(255,255,255,0.6)",
                fontSize: 11,
              }}
            >
              Gastos del mes
            </p>
            <p
              style={{
                margin: 0,
                fontWeight: 700,
                fontFamily: C.display,
                color: "#fff",
                fontSize: 15,
                
              }}
            >
              −{displayExpense}
            </p>
          </div>
        </div>
      </div>

      <div
        style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}
      >
        {[
          { label: "USD / VES", value: `Bs. ${ctx.rates.USD.toFixed(2)}` },
          { label: "EUR / VES", value: `Bs. ${ctx.rates.EUR.toFixed(2)}` },
          { label: "P2P / VES", value: `Bs. ${ctx.rates.P2P.toFixed(2)}` },
        ].map((r) => (
          <div
            key={r.label}
            style={{
              background: C.surface,
              border: `1px solid ${C.border}`,
              borderRadius: 10,
              padding: "8px 12px",
              flex: 1,
              minWidth: 90,
            }}
          >
            <p
              style={{
                margin: "0 0 2px",
                fontSize: 10,
                color: C.muted,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {r.label}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                fontWeight: 700,
                color: C.text,
                fontFamily: C.display,
              }}
            >
              {r.value}
            </p>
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
                    border: `1px solid ${C.border}`,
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
                      fontFamily: C.display,
                      color: C.text,
                    }}
                  >
                    {fmtCurrency(bal, cur)}
                  </p>
                  {cur !== "VES" && (
                    <p
                      style={{
                        margin: "2px 0 0",
                        fontSize: 11,
                        color: C.muted,
                      }}
                    >
                      ≈ {fmtVES(toVES(bal, cur, ctx.rates))}
                    </p>
                  )}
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
                    border: `1px solid ${C.border}`,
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
                      background: acct.color + "22",
                      color: acct.color,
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
                      fontFamily: C.display,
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
                  border: `1px dashed ${C.border}`,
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
            Recientes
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
                    border: `1px solid ${C.border}`,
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
                      fontFamily: C.display,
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
