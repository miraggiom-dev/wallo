import type { Transaction, ExchangeRates, Currency } from "./types";

export const ACCOUNT_COLORS: readonly string[] = [
  "#A259C4",
  "#7C3AED",
  "#DB2777",
  "#059669",
  "#D97706",
  "#2563EB",
  "#0891B2",
  "#E11D48",
  "#F59E0B",
] as const;

export function readableAccountColor(color: string): string {
  const hex = color.replace(/^#/, "");
  if (!/^[\da-f]{3}([\da-f]{3})?$/i.test(hex)) return ACCOUNT_COLORS[0];
  const normalized =
    hex.length === 3
      ? hex
          .split("")
          .map((channel) => `${channel}${channel}`)
          .join("")
      : hex;
  const channels = [0, 2, 4].map((index) =>
    Number.parseInt(normalized.slice(index, index + 2), 16),
  );
  const luminance =
    (0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]) /
    255;
  return luminance < 0.28 ? ACCOUNT_COLORS[0] : `#${normalized}`;
}

export const CURRENCIES: readonly {
  code: Currency;
  label: string;
  symbol: string;
}[] = [
  { code: "VES", label: "Bolívares", symbol: "Bs." },
  { code: "USD", label: "Dólares", symbol: "$" },
  { code: "EUR", label: "Euros", symbol: "€" },
  { code: "P2P", label: "P2P", symbol: "P2P" },
] as const;

export function toVES(
  amount: number,
  currency: Currency,
  rates: ExchangeRates,
): number {
  if (currency === "VES") return amount;
  const rate = rates[currency];
  return rate > 0 ? amount * rate : 0;
}

export function toUSD(
  amount: number,
  currency: Currency,
  rates: ExchangeRates,
): number {
  const ves = toVES(amount, currency, rates);
  return rates.USD > 0 ? ves / rates.USD : 0;
}

export function convertCurrency(
  amount: number,
  fromCurrency: Currency,
  toCurrency: Currency,
  rates: ExchangeRates,
): number {
  if (fromCurrency === toCurrency) return amount;
  const ves = toVES(amount, fromCurrency, rates);
  if (toCurrency === "VES") return ves;
  const targetRate = rates[toCurrency];
  return targetRate > 0 ? ves / targetRate : 0;
}

export function transactionBalanceDelta(
  transaction: Transaction,
  accountId: string,
): number {
  if (transaction.type === "transfer") {
    if (transaction.accountId === accountId) {
      return -transaction.amount - (transaction.commission ?? 0);
    }
    if (transaction.toAccountId === accountId) {
      return transaction.toAmount ?? transaction.amount;
    }
    return 0;
  }

  if (transaction.accountId !== accountId) return 0;

  const amount = transaction.amount + (transaction.commission ?? 0);
  return transaction.type === "income" ? amount : -amount;
}

export function transactionDisplayAmount(transaction: Transaction): number {
  return (
    transaction.amount +
    (transaction.type === "transfer" ? 0 : (transaction.commission ?? 0))
  );
}

export function formatAmountInput(value: string): string {
  const [integerPart, decimalPart] = value.split(".");
  const groupedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimalPart === undefined
    ? groupedInteger
    : `${groupedInteger},${decimalPart}`;
}

function formatNumberVE(amount: number): string {
  return new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function fmtCurrency(amount: number, currency: Currency): string {
  switch (currency) {
    case "VES":
      return `Bs. ${formatNumberVE(amount)}`;
    case "USD":
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(amount);
    case "EUR":
      return new Intl.NumberFormat("es-ES", {
        style: "currency",
        currency: "EUR",
      }).format(amount);
    case "P2P":
      return `P2P ${formatNumberVE(amount)}`;
  }
}

export function fmtUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function fmtVES(amount: number): string {
  return `Bs. ${formatNumberVE(amount)}`;
}

export function fmtDate(dateString: string): string {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return dateString;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("es-VE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function today(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
