export type Currency = "VES" | "USD" | "EUR" | "USDT";

export type TxType = "income" | "expense" | "transfer";

export type AccountScope = "nacional" | "internacional";

export type AppView =
  | "login"
  | "register"
  | "reset-password"
  | "onboarding"
  | "dashboard"
  | "transactions"
  | "accounts"
  | "account-detail"
  | "categories"
  | "settings";

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  createdAt: string;
}

export interface AppUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  currency: Currency;
  balance: number;
  createdAt: string;
  color: string;
  scope?: AccountScope;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  type: TxType;
  amount: number;
  currency: Currency;
  category: string;
  subcategory?: string;
  description?: string;
  date: string;
  toAccountId?: string;
  toAmount?: number;
  commission?: number;
  commissionCurrency?: Currency;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type?: "income" | "expense";
  subcategories: string[];
  isDefault: boolean;
  icon: string;
  baseCategoryId?: string;
}

export interface ExchangeRates {
  USD: number; // VES por cada USD (BCV).
  EUR: number; // VES por cada EUR (BCV).
  USDT: number; // VES por USDT, tratado a la par con USD.
}
