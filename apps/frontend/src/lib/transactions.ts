import { supabase } from "./supabase";
import type { Account, Category, Currency, Transaction } from "../types";

interface TransactionRow {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  subcategory_id: string | null;
  type: "income" | "expense";
  amount: number | string;
  currency: string;
  description: string | null;
  date: string;
  commission: number | string | null;
  commission_currency: string | null;
  created_at: string;
}

interface TransferDetailsRow {
  id: string;
  user_id: string;
  account_from_id: string;
  account_to_id: string;
  amount_from: number | string;
  currency_from: string;
  amount_to: number | string;
  currency_to: string;
  date: string;
  created_at: string;
  description: string | null;
  commission: number | string | null;
  commission_currency: string | null;
}

interface CategoryReference {
  id: string;
  user_id: string | null;
  name: string;
  type: "income" | "expense";
}

interface SubcategoryReference {
  id: string;
  category_id: string;
  name: string;
}

function isCurrency(value: string): value is Currency {
  return (
    value === "VES" ||
    value === "USD" ||
    value === "EUR" ||
    value === "USDT"
  );
}

function numericValue(value: number | string | null, label: string): number {
  const result = Number(value);
  if (!Number.isFinite(result)) {
    throw new Error(`Supabase devolvió un valor inválido para ${label}.`);
  }
  return result;
}

function mapTransactionRow(
  row: TransactionRow,
  categoryNames: Map<string, string>,
  subcategoryNames: Map<string, string>,
): Transaction {
  if (!isCurrency(row.currency) || !row.category_id) {
    throw new Error("Supabase devolvió un movimiento con datos inválidos.");
  }
  const category = categoryNames.get(row.category_id);
  if (!category) {
    throw new Error(
      `No se encontró la categoría asociada al movimiento ${row.id}.`,
    );
  }

  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_id,
    type: row.type,
    amount: numericValue(row.amount, "monto"),
    currency: row.currency,
    category,
    ...(row.subcategory_id
      ? { subcategory: subcategoryNames.get(row.subcategory_id) }
      : {}),
    ...(row.description ? { description: row.description } : {}),
    date: row.date,
    ...(row.commission !== null
      ? { commission: numericValue(row.commission, "comisión") }
      : {}),
    ...(row.commission_currency && isCurrency(row.commission_currency)
      ? { commissionCurrency: row.commission_currency }
      : {}),
    createdAt: row.created_at,
  };
}

function mapTransferRow(row: TransferDetailsRow): Transaction {
  if (!isCurrency(row.currency_from) || !isCurrency(row.currency_to)) {
    throw new Error("Supabase devolvió una transferencia con moneda inválida.");
  }

  return {
    id: row.id,
    userId: row.user_id,
    accountId: row.account_from_id,
    type: "transfer",
    amount: numericValue(row.amount_from, "monto de origen"),
    currency: row.currency_from,
    category: "Transferencia",
    ...(row.description ? { description: row.description } : {}),
    date: row.date,
    toAccountId: row.account_to_id,
    toAmount: numericValue(row.amount_to, "monto de destino"),
    ...(row.commission !== null
      ? { commission: numericValue(row.commission, "comisión") }
      : {}),
    ...(row.commission_currency && isCurrency(row.commission_currency)
      ? { commissionCurrency: row.commission_currency }
      : {}),
    createdAt: row.created_at,
  };
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  const [transactionsResult, transfersResult] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id,user_id,account_id,category_id,subcategory_id,type,amount,currency,description,date,commission,commission_currency,created_at",
      )
      .eq("user_id", userId)
      .in("type", ["income", "expense"])
      .order("date", { ascending: false }),
    supabase
      .from("transfer_details")
      .select(
        "id,user_id,account_from_id,account_to_id,amount_from,currency_from,amount_to,currency_to,date,created_at,description,commission,commission_currency",
      )
      .eq("user_id", userId)
      .order("date", { ascending: false }),
  ]);
  if (transactionsResult.error) throw transactionsResult.error;
  if (transfersResult.error) throw transfersResult.error;

  const rows = (transactionsResult.data ?? []) as TransactionRow[];
  const categoryIds = Array.from(
    new Set(
      rows.flatMap((row) => (row.category_id ? [row.category_id] : [])),
    ),
  );
  const subcategoryIds = Array.from(
    new Set(
      rows.flatMap((row) =>
        row.subcategory_id ? [row.subcategory_id] : [],
      ),
    ),
  );

  const [categoriesResult, subcategoriesResult] = await Promise.all([
    categoryIds.length > 0
      ? supabase
          .from("categories")
          .select("id,name")
          .in("id", categoryIds)
      : Promise.resolve({ data: [], error: null }),
    subcategoryIds.length > 0
      ? supabase
          .from("subcategories")
          .select("id,name")
          .in("id", subcategoryIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (categoriesResult.error) throw categoriesResult.error;
  if (subcategoriesResult.error) throw subcategoriesResult.error;

  const categoryNames = new Map(
    (categoriesResult.data ?? []).map((row) => [row.id, row.name]),
  );
  const subcategoryNames = new Map(
    (subcategoriesResult.data ?? []).map((row) => [row.id, row.name]),
  );
  const transactions = rows.map((row) =>
    mapTransactionRow(row, categoryNames, subcategoryNames),
  );
  const transfers = (
    (transfersResult.data ?? []) as TransferDetailsRow[]
  ).map(mapTransferRow);

  return [...transactions, ...transfers].sort(
    (left, right) =>
      right.date.localeCompare(left.date) ||
      right.createdAt.localeCompare(left.createdAt),
  );
}

function categoryKey(type: string, name: string): string {
  return `${type}\u0000${name}`;
}

async function getCategoryLookups(userId: string): Promise<{
  categoryIds: Map<string, string>;
  categoryIdsByName: Map<string, string>;
  subcategoryIds: Map<string, string>;
}> {
  const { data: categoryRows, error: categoryError } = await supabase
    .from("categories")
    .select("id,user_id,name,type")
    .or(`user_id.is.null,user_id.eq.${userId}`);
  if (categoryError) throw categoryError;

  const categories = (categoryRows ?? []) as CategoryReference[];
  const categoryIds = new Map<string, string>();
  const categoryIdsByName = new Map<string, string>();
  const sortedCategories = [...categories].sort(
    (left, right) =>
      Number(right.user_id === userId) - Number(left.user_id === userId),
  );
  for (const category of sortedCategories) {
    const key = categoryKey(category.type, category.name);
    if (!categoryIds.has(key)) categoryIds.set(key, category.id);
    if (!categoryIdsByName.has(category.name)) {
      categoryIdsByName.set(category.name, category.id);
    }
  }

  const { data: subcategoryRows, error: subcategoryError } =
    categories.length > 0
      ? await supabase
          .from("subcategories")
          .select("id,category_id,name")
          .in(
            "category_id",
            categories.map((category) => category.id),
          )
      : { data: [], error: null };
  if (subcategoryError) throw subcategoryError;

  const subcategoryIds = new Map<string, string>();
  for (const subcategory of (subcategoryRows ?? []) as SubcategoryReference[]) {
    subcategoryIds.set(
      `${subcategory.category_id}\u0000${subcategory.name}`,
      subcategory.id,
    );
  }
  return { categoryIds, categoryIdsByName, subcategoryIds };
}

function assertUserTransaction(
  userId: string,
  transaction: Transaction,
): void {
  if (transaction.userId !== userId) {
    throw new Error("No se puede guardar un movimiento de otro usuario.");
  }
}

function toTransactionRow(
  userId: string,
  transaction: Transaction,
  categoryIds: Map<string, string>,
  categoryIdsByName: Map<string, string>,
  subcategoryIds: Map<string, string>,
) {
  assertUserTransaction(userId, transaction);
  const categoryId =
    categoryIds.get(categoryKey(transaction.type, transaction.category)) ??
    categoryIdsByName.get(transaction.category);
  if (!categoryId) {
    throw new Error(
      `No se encontró la categoría "${transaction.category}" en Supabase.`,
    );
  }
  const subcategoryId = transaction.subcategory
    ? subcategoryIds.get(`${categoryId}\u0000${transaction.subcategory}`)
    : null;
  if (transaction.subcategory && !subcategoryId) {
    throw new Error(
      `No se encontró la subcategoría "${transaction.subcategory}" de "${transaction.category}".`,
    );
  }

  return {
    id: transaction.id,
    user_id: userId,
    account_id: transaction.accountId,
    category_id: categoryId,
    subcategory_id: subcategoryId,
    type: transaction.type,
    amount: transaction.amount,
    currency: transaction.currency,
    description: transaction.description ?? null,
    date: transaction.date,
    commission: transaction.commission ?? null,
    commission_currency: transaction.commissionCurrency ?? null,
    created_at: transaction.createdAt,
  };
}

async function saveTransfer(
  userId: string,
  transaction: Transaction,
  accounts: Account[],
  applyBalance: boolean,
): Promise<void> {
  assertUserTransaction(userId, transaction);
  const sourceAccount = accounts.find(
    (account) => account.id === transaction.accountId,
  );
  const destinationAccount = transaction.toAccountId
    ? accounts.find((account) => account.id === transaction.toAccountId)
    : undefined;
  if (!sourceAccount || !destinationAccount) {
    throw new Error("No se encontraron las cuentas de la transferencia.");
  }

  const amountTo = transaction.toAmount ?? transaction.amount;
  const rateSnapshot =
    sourceAccount.currency !== destinationAccount.currency
      ? amountTo / transaction.amount
      : null;
  const { error } = await supabase.rpc("save_transfer", {
    p_id: transaction.id,
    p_user_id: userId,
    p_account_from_id: sourceAccount.id,
    p_account_to_id: destinationAccount.id,
    p_amount_from: transaction.amount,
    p_amount_to: amountTo,
    p_date: transaction.date,
    p_description: transaction.description ?? null,
    p_commission: transaction.commission ?? null,
    p_commission_currency: transaction.commissionCurrency ?? null,
    p_rate_snapshot: rateSnapshot,
    p_apply_balance: applyBalance,
  });
  if (error) throw error;
}

async function deleteTransaction(transaction: Transaction): Promise<void> {
  const { error } =
    transaction.type === "transfer"
      ? await supabase.rpc("delete_transfer", {
          p_id: transaction.id,
          p_user_id: transaction.userId,
          p_apply_balance: true,
        })
      : await supabase.rpc("delete_transaction", {
          p_id: transaction.id,
          p_user_id: transaction.userId,
        });
  if (error) throw error;
}

async function saveRegularTransaction(
  userId: string,
  transaction: Transaction,
  categoryIds: Map<string, string>,
  categoryIdsByName: Map<string, string>,
  subcategoryIds: Map<string, string>,
  backfill: boolean,
): Promise<void> {
  const row = toTransactionRow(
    userId,
    transaction,
    categoryIds,
    categoryIdsByName,
    subcategoryIds,
  );
  if (backfill) {
    const { error } = await supabase
      .from("transactions")
      .upsert(row, { onConflict: "id" });
    if (error) throw error;
    return;
  }

  const { error } = await supabase.rpc("save_transaction", {
    p_id: transaction.id,
    p_user_id: userId,
    p_account_id: transaction.accountId,
    p_category_id: row.category_id,
    p_subcategory_id: row.subcategory_id,
    p_type: transaction.type,
    p_amount: transaction.amount,
    p_currency: transaction.currency,
    p_description: transaction.description ?? null,
    p_date: transaction.date,
    p_commission: transaction.commission ?? null,
    p_commission_currency: transaction.commissionCurrency ?? null,
  });
  if (error) throw error;
}

function transactionsDiffer(
  previous: Transaction,
  next: Transaction,
): boolean {
  return JSON.stringify(previous) !== JSON.stringify(next);
}

export async function saveTransactionChanges(
  userId: string,
  previousTransactions: Transaction[],
  nextTransactions: Transaction[],
  accounts: Account[],
  backfill = false,
): Promise<void> {
  const previousById = new Map(
    previousTransactions.map((transaction) => [transaction.id, transaction]),
  );
  const nextById = new Map(
    nextTransactions.map((transaction) => [transaction.id, transaction]),
  );
  const removed = previousTransactions.filter(
    (transaction) => !nextById.has(transaction.id),
  );
  const changed = nextTransactions.filter((transaction) => {
    const previous = previousById.get(transaction.id);
    return previous && transactionsDiffer(previous, transaction);
  });
  const added = nextTransactions.filter(
    (transaction) => !previousById.has(transaction.id),
  );

  if (removed.length > 0 && backfill) {
    throw new Error("La importación histórica no puede eliminar movimientos.");
  }
  for (const transaction of removed) await deleteTransaction(transaction);

  const { categoryIds, categoryIdsByName, subcategoryIds } =
    changed.some((transaction) => transaction.type !== "transfer") ||
    added.some((transaction) => transaction.type !== "transfer")
      ? await getCategoryLookups(userId)
      : {
          categoryIds: new Map<string, string>(),
          categoryIdsByName: new Map<string, string>(),
          subcategoryIds: new Map<string, string>(),
        };

  for (const transaction of changed) {
    assertUserTransaction(userId, transaction);
    const previous = previousById.get(transaction.id);
    if (!previous) continue;

    if (previous.type === transaction.type) {
      if (transaction.type === "transfer") {
        await saveTransfer(userId, transaction, accounts, !backfill);
      } else {
        await saveRegularTransaction(
          userId,
          transaction,
          categoryIds,
          categoryIdsByName,
          subcategoryIds,
          backfill,
        );
      }
      continue;
    }

    if (backfill) {
      throw new Error("La importación histórica no puede cambiar movimientos.");
    }
    await deleteTransaction(previous);
    try {
      if (transaction.type === "transfer") {
        await saveTransfer(userId, transaction, accounts, true);
      } else {
        await saveRegularTransaction(
          userId,
          transaction,
          categoryIds,
          categoryIdsByName,
          subcategoryIds,
          false,
        );
      }
    } catch (error) {
      if (previous.type === "transfer") {
        await saveTransfer(userId, previous, accounts, true);
      } else {
        await saveRegularTransaction(
          userId,
          previous,
          categoryIds,
          categoryIdsByName,
          subcategoryIds,
          false,
        );
      }
      throw error;
    }
  }

  for (const transaction of added) {
    assertUserTransaction(userId, transaction);
    if (transaction.type === "transfer") {
      await saveTransfer(userId, transaction, accounts, !backfill);
    } else {
      await saveRegularTransaction(
        userId,
        transaction,
        categoryIds,
        categoryIdsByName,
        subcategoryIds,
        backfill,
      );
    }
  }
}

export function mergeCategories(
  remoteCategories: Category[],
  fallbackCategories: readonly Category[],
): Category[] {
  const remoteByName = new Map(
    remoteCategories.map((category) => [category.name, category]),
  );
  const defaults = fallbackCategories
    .filter((category) => category.isDefault)
    .map((category) => remoteByName.get(category.name) ?? category);
  const defaultNames = new Set(defaults.map((category) => category.name));
  const custom = remoteCategories.filter(
    (category) => !category.isDefault && !defaultNames.has(category.name),
  );
  return [...defaults, ...custom];
}
