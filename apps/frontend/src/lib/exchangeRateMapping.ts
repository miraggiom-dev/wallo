import type { ExchangeRates } from "../types";

export interface ExchangeRateRow {
  currency: string;
  ves_per_unit: number | string;
}

export function mapExchangeRateRows(
  rows: readonly ExchangeRateRow[],
): ExchangeRates {
  const rates = new Map<string, number>();

  for (const row of rows) {
    if (
      row.currency !== "USD" &&
      row.currency !== "EUR" &&
      row.currency !== "P2P"
    ) {
      throw new Error(`Supabase devolvió una moneda inválida: ${row.currency}.`);
    }

    const rate = Number(row.ves_per_unit);
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error(`Supabase devolvió una tasa inválida para ${row.currency}.`);
    }
    rates.set(row.currency, rate);
  }

  const USD = rates.get("USD");
  const EUR = rates.get("EUR");
  const P2P = rates.get("P2P");
  if (USD === undefined || EUR === undefined || P2P === undefined) {
    throw new Error(
      "Faltan tasas de cambio en Supabase. Configura USD, EUR y P2P en VES.",
    );
  }

  return { USD, EUR, P2P };
}
