import { supabase } from "./supabase";
import type { Account, AccountScope, Currency } from "../types";

const ACCOUNT_COLUMNS =
  "id,user_id,name,currency,balance,color,scope,created_at,is_active";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function mapAccount(value: unknown): Account {
  if (!isRecord(value)) {
    throw new Error("Supabase devolvió una cuenta con formato inválido.");
  }

  const { id, user_id, name, currency, balance, color, scope, created_at } =
    value;
  const numericBalance = Number(balance);
  const isCurrency = (value: unknown): value is Currency =>
    value === "VES" ||
    value === "USD" ||
    value === "EUR" ||
    value === "USDT";
  const isScope = (value: unknown): value is AccountScope =>
    value === "nacional" || value === "internacional";

  if (
    typeof id !== "string" ||
    typeof user_id !== "string" ||
    typeof name !== "string" ||
    !isCurrency(currency) ||
    !Number.isFinite(numericBalance) ||
    typeof created_at !== "string" ||
    (scope !== null && scope !== undefined && !isScope(scope))
  ) {
    throw new Error("Supabase devolvió una cuenta con datos inválidos.");
  }

  return {
    id,
    userId: user_id,
    name,
    currency,
    balance: numericBalance,
    color: typeof color === "string" ? color : "#A259C4",
    createdAt: created_at,
    ...(isScope(scope) ? { scope } : {}),
  };
}

function toAccountRow(account: Account, userId: string) {
  if (account.userId !== userId) {
    throw new Error("No se puede guardar una cuenta de otro usuario.");
  }

  return {
    id: account.id,
    user_id: userId,
    name: account.name,
    currency: account.currency,
    balance: account.balance,
    color: account.color,
    scope: account.currency === "USD" ? (account.scope ?? null) : null,
    created_at: account.createdAt,
  };
}

export async function getAccounts(userId: string): Promise<Account[]> {
  const { data, error } = await supabase
    .from("accounts")
    .select(ACCOUNT_COLUMNS)
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(mapAccount);
}

export async function saveAccountChanges(
  userId: string,
  previousAccounts: Account[],
  nextAccounts: Account[],
): Promise<Account[]> {
  const previousById = new Map(
    previousAccounts.map((account) => [account.id, account]),
  );
  const nextById = new Map(
    nextAccounts.map((account) => [account.id, account]),
  );

  const added = nextAccounts.filter((account) => !previousById.has(account.id));
  const removed = previousAccounts.filter(
    (account) => !nextById.has(account.id),
  );
  const updated = nextAccounts.filter((account) => {
    const previous = previousById.get(account.id);
    return (
      previous &&
      (previous.name !== account.name ||
        previous.currency !== account.currency ||
        previous.balance !== account.balance ||
        previous.color !== account.color ||
        previous.scope !== account.scope)
    );
  });

  if (added.length > 0) {
    const { data, error } = await supabase
      .from("accounts")
      .insert(added.map((account) => toAccountRow(account, userId)))
      .select("id");
    if (error) throw error;
    if (data.length !== added.length) {
      throw new Error("No se pudieron guardar todas las cuentas.");
    }
  }

  for (const account of updated) {
    const row = toAccountRow(account, userId);
    const { data, error } = await supabase
      .from("accounts")
      .update({
        name: row.name,
        currency: row.currency,
        balance: row.balance,
        color: row.color,
        scope: row.scope,
      })
      .eq("id", account.id)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      throw new Error("No se encontró la cuenta para actualizar.");
    }
  }

  for (const account of removed) {
    const { data, error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", account.id)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error("No se encontró la cuenta para eliminar.");
    }
  }

  return nextAccounts;
}
