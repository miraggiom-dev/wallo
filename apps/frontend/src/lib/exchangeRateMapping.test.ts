import { describe, expect, it } from "vitest";
import { mapExchangeRateRows } from "./exchangeRateMapping";

const rows = [
  { currency: "USD", ves_per_unit: 800 },
  { currency: "EUR", ves_per_unit: "900" },
  { currency: "P2P", ves_per_unit: 920 },
];

describe("mapExchangeRateRows", () => {
  it("maps exchange rates returned by Supabase", () => {
    expect(mapExchangeRateRows(rows)).toEqual({
      USD: 800,
      EUR: 900,
      P2P: 920,
    });
  });

  it("rejects missing rates instead of using test defaults", () => {
    expect(() => mapExchangeRateRows(rows.slice(0, 2))).toThrow(
      "Faltan tasas de cambio en Supabase",
    );
  });

  it("rejects non-positive or invalid rates", () => {
    expect(() =>
      mapExchangeRateRows([
        ...rows.slice(0, 2),
        { currency: "P2P", ves_per_unit: 0 },
      ]),
    ).toThrow("tasa inválida para P2P");
  });
});
