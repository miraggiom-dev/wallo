import { describe, expect, it } from "vitest";
import {
  remapLegacyAccountIds,
  remapLegacyTransactionIds,
} from "./legacyAccountMigration";
import type { Account, Transaction } from "../types";

const userId = "user-a";
const legacyAccount: Account = {
  id: "mx9pc8mo-9zgjk2k",
  userId,
  name: "Cuenta anterior",
  currency: "USD",
  balance: 100,
  createdAt: "2026-01-01T00:00:00.000Z",
  color: "#A259C4",
};

function transaction(
  id: string,
  overrides: Partial<Transaction> = {},
): Transaction {
  return {
    id,
    userId,
    accountId: legacyAccount.id,
    type: "expense",
    amount: 10,
    currency: "USD",
    category: "Comida",
    date: "2026-01-02",
    createdAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("migración de IDs de cuentas antiguas", () => {
  it("reemplaza IDs no UUID y conserva las referencias de movimientos del usuario", () => {
    const transfer = transaction("tx-transfer", {
      type: "transfer",
      toAccountId: legacyAccount.id,
    });
    const otherUsersTransaction = transaction("tx-other-user", {
      userId: "user-b",
    });

    const result = remapLegacyAccountIds(userId, [legacyAccount], [
      transaction("tx-expense"),
      transfer,
      otherUsersTransaction,
    ]);

    const newAccountId = result.accounts[0].id;
    expect(newAccountId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(result.transactions[0].accountId).toBe(newAccountId);
    expect(result.transactions[1].toAccountId).toBe(newAccountId);
    expect(result.transactions[2]).toBe(otherUsersTransaction);
  });

  it("mantiene los IDs UUID existentes", () => {
    const account = { ...legacyAccount, id: "550e8400-e29b-41d4-a716-446655440000" };
    const result = remapLegacyAccountIds(userId, [account], []);

    expect(result.accounts[0]).toBe(account);
    expect(result.transactions).toEqual([]);
  });

  it("convierte los IDs de transacciones antiguas para Supabase", () => {
    const oldTransaction = transaction("mx9pc8mo-9zgjk2k");
    const [migrated] = remapLegacyTransactionIds(userId, [oldTransaction]);

    expect(migrated.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(migrated.accountId).toBe(legacyAccount.id);
  });
});
