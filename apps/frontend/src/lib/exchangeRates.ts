import { supabase } from "./supabase";
import {
  mapExchangeRateRows,
  type ExchangeRateRow,
} from "./exchangeRateMapping";
import type { ExchangeRates } from "../types";

export async function getExchangeRates(): Promise<ExchangeRates> {
  const { data, error } = await supabase
    .from("exchange_rates")
    .select("currency,ves_per_unit");
  if (error) throw error;

  return mapExchangeRateRows((data ?? []) as ExchangeRateRow[]);
}
