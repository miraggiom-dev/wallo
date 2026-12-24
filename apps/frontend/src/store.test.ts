import { describe, expect, it } from "vitest";
import {
  convertCurrency,
  formatAmountInput,
  fmtCurrency,
  readableAccountColor,
  toUSD,
  toVES,
  transactionBalanceDelta,
} from "./store";
import type { ExchangeRates, Transaction } from "./types";

const rates: ExchangeRates = {
  USD: 800,
  EUR: 900,
  P2P: 920,
};

describe("formato de importes escritos", () => {
  it("separa miles con puntos y decimales con coma", () => {
    expect(formatAmountInput("1234567.89")).toBe("1.234.567,89");
  });

  it("mantiene la coma visible mientras se escribe la parte decimal", () => {
    expect(formatAmountInput("1234.")).toBe("1.234,");
  });
});

function transaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: "tx-test",
    userId: "user-test",
    accountId: "account-a",
    type: "expense",
    amount: 100,
    currency: "USD",
    category: "Comida",
    date: "2026-09-07",
    createdAt: "2026-09-07T00:00:00.000Z",
    ...overrides,
  };
}

describe("conversiones de moneda", () => {
  it("convierte USD a VES", () => {
    expect(toVES(10, "USD", rates)).toBe(8000);
  });

  it("convierte VES a USD", () => {
    expect(toUSD(8000, "VES", rates)).toBe(10);
  });

  it("convierte USD a EUR", () => {
    expect(convertCurrency(10, "USD", "EUR", rates)).toBeCloseTo(8.8889);
  });

  it("aplica la tasa P2P independiente de USD", () => {
    expect(toVES(10, "P2P", rates)).toBe(9200);
    expect(convertCurrency(10, "P2P", "USD", rates)).toBe(11.5);
    expect(convertCurrency(10, "USD", "P2P", rates)).toBeCloseTo(8.69565);
    expect(fmtCurrency(10, "P2P")).toContain("P2P");
  });

  it("mantiene el importe cuando las monedas coinciden", () => {
    expect(convertCurrency(10, "USD", "USD", rates)).toBe(10);
  });
});

describe("colores legibles de cuenta", () => {
  it("reemplaza colores negros u oscuros por el color seguro de Wallo", () => {
    expect(readableAccountColor("#000000")).toBe("#A259C4");
    expect(readableAccountColor("#111")).toBe("#A259C4");
  });

  it("conserva colores legibles y normaliza hexadecimal corto", () => {
    expect(readableAccountColor("#2563EB")).toBe("#2563EB");
    expect(readableAccountColor("#abc")).toBe("#aabbcc");
  });

  it("usa el color seguro ante valores personalizados inválidos", () => {
    expect(readableAccountColor("transparent")).toBe("#A259C4");
  });
});

describe("impacto de transacciones sobre saldos", () => {
  it("descuenta gasto y comisión de la cuenta origen", () => {
    const tx = transaction({
      amount: 100,
      commission: 14,
      currency: "VES",
    });

    expect(transactionBalanceDelta(tx, "account-a")).toBe(-114);
  });

  it("suma ingresos a la cuenta correcta", () => {
    const tx = transaction({ type: "income", amount: 250 });

    expect(transactionBalanceDelta(tx, "account-a")).toBe(250);
    expect(transactionBalanceDelta(tx, "account-b")).toBe(0);
  });

  it("mueve importes entre origen y destino", () => {
    const tx = transaction({
      type: "transfer",
      amount: 100,
      toAccountId: "account-b",
      toAmount: 92,
    });

    expect(transactionBalanceDelta(tx, "account-a")).toBe(-100);
    expect(transactionBalanceDelta(tx, "account-b")).toBe(92);
  });
});
