import { uid } from "../store";
import type { Account, Transaction } from "../types";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function remapLegacyAccountIds(
  userId: string,
  accounts: Account[],
  transactions: Transaction[],
): { accounts: Account[]; transactions: Transaction[] } {
  const accountIdMap = new Map<string, string>();
  const migratedAccounts = accounts.map((account) => {
    if (account.userId !== userId || isUuid(account.id)) return account;

    const newId = uid();
    accountIdMap.set(account.id, newId);
    return { ...account, id: newId };
  });

  if (accountIdMap.size === 0) {
    return { accounts: migratedAccounts, transactions };
  }

  const remappedTransactions = transactions.map((transaction) => {
    if (transaction.userId !== userId) return transaction;

    const accountId =
      accountIdMap.get(transaction.accountId) ?? transaction.accountId;
    const toAccountId = transaction.toAccountId
      ? (accountIdMap.get(transaction.toAccountId) ?? transaction.toAccountId)
      : undefined;

    if (
      accountId === transaction.accountId &&
      toAccountId === transaction.toAccountId
    ) {
      return transaction;
    }

    return {
      ...transaction,
      accountId,
      ...(toAccountId ? { toAccountId } : {}),
    };
  });

  return { accounts: migratedAccounts, transactions: remappedTransactions };
}

export function remapLegacyTransactionIds(
  userId: string,
  transactions: Transaction[],
): Transaction[] {
  let changed = false;
  const migrated = transactions.map((transaction) => {
    if (transaction.userId !== userId || isUuid(transaction.id)) {
      return transaction;
    }

    changed = true;
    return { ...transaction, id: uid() };
  });

  return changed ? migrated : transactions;
}
