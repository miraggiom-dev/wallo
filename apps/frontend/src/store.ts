import type {
  User,
  Account,
  Transaction,
  Category,
  ExchangeRates,
  Currency,
} from "./types";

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

export const CURRENCIES: readonly {
  code: Currency;
  label: string;
  symbol: string;
}[] = [
  { code: "VES", label: "Bolívares", symbol: "Bs." },
  { code: "USD", label: "Dólares", symbol: "$" },
  { code: "EUR", label: "Euros", symbol: "€" },
  { code: "USDT", label: "USDT", symbol: "$" },
] as const;

export const DEFAULT_RATES: ExchangeRates = {
  USD: 794.99,
  EUR: 922.69,
  USDT: 794.99,
};

export const DEFAULT_CATEGORIES: readonly Category[] = [
  {
    id: "cat-comida",
    name: "Comida",
    type: "expense",
    icon: "icon-comida",
    isDefault: true,
    subcategories: ["Restaurante", "Supermercado", "Delivery"],
  },
  {
    id: "cat-transporte",
    name: "Transporte",
    type: "expense",
    icon: "icon-transporte",
    isDefault: true,
    subcategories: ["Gasolina", "Taxi/Uber", "Transporte público"],
  },
  {
    id: "cat-salud",
    name: "Salud",
    type: "expense",
    icon: "icon-salud",
    isDefault: true,
    subcategories: ["Farmacia", "Médico", "Gimnasio"],
  },
  {
    id: "cat-entretenimiento",
    name: "Entretenimiento",
    type: "expense",
    icon: "icon-entretenimiento",
    isDefault: true,
    subcategories: ["Streaming", "Salidas", "Videojuegos"],
  },
  {
    id: "cat-servicios",
    name: "Servicios",
    type: "expense",
    icon: "icon-servicios",
    isDefault: true,
    subcategories: ["Internet", "Electricidad", "Agua"],
  },
  {
    id: "cat-salario",
    name: "Salario",
    type: "income",
    icon: "icon-salario",
    isDefault: true,
    subcategories: ["Quincenal", "Mensual", "Bono"],
  },
  {
    id: "cat-freelance",
    name: "Freelance",
    type: "income",
    icon: "icon-freelance",
    isDefault: true,
    subcategories: ["Diseño", "Desarrollo", "Consultoría"],
  },
  {
    id: "cat-otros",
    name: "Otros",
    type: "expense",
    icon: "icon-otros",
    isDefault: true,
    subcategories: [],
  },
] as const;

const STORAGE_KEYS = {
  USERS: "wallo_users",
  SESSION: "wallo_session",
  ACCOUNTS: "wallo_accounts",
  TRANSACTIONS: "wallo_transactions",
  CATEGORIES: (userId: string) => `wallo_cats_${userId}`,
} as const;

function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Failed to persist "${key}" to localStorage:`, error);
  }
}

function getArray<T>(key: string): T[] {
  const value = getItem<unknown>(key, []);
  return Array.isArray(value) ? (value as T[]) : [];
}

function isStoredUser(value: unknown): value is User {
  if (!value || typeof value !== "object") return false;
  const user = value as Partial<User>;
  return (
    typeof user.id === "string" &&
    typeof user.email === "string" &&
    typeof user.password === "string" &&
    typeof user.name === "string" &&
    typeof user.createdAt === "string"
  );
}

export const store = {
  getUsers: (): User[] => getArray<User>(STORAGE_KEYS.USERS),
  saveUsers: (users: User[]): void => setItem(STORAGE_KEYS.USERS, users),

  getSession: (): User | null => {
    const session = getItem<unknown>(STORAGE_KEYS.SESSION, null);
    return isStoredUser(session) ? session : null;
  },
  saveSession: (user: User | null): void => setItem(STORAGE_KEYS.SESSION, user),

  getAccounts: (): Account[] => getArray<Account>(STORAGE_KEYS.ACCOUNTS),
  saveAccounts: (accounts: Account[]): void =>
    setItem(STORAGE_KEYS.ACCOUNTS, accounts),

  getTransactions: (): Transaction[] =>
    getArray<Transaction>(STORAGE_KEYS.TRANSACTIONS),
  saveTransactions: (transactions: Transaction[]): void =>
    setItem(STORAGE_KEYS.TRANSACTIONS, transactions),

  getCategories: (userId: string): Category[] => {
    const custom = getArray<Category>(STORAGE_KEYS.CATEGORIES(userId));
    return custom.some((category) => category.isDefault)
      ? custom
      : [...DEFAULT_CATEGORIES, ...custom];
  },
  getCustomCategories: (userId: string): Category[] =>
    getArray<Category>(STORAGE_KEYS.CATEGORIES(userId)).filter(
      (category) => !category.isDefault,
    ),
  saveCustomCategories: (userId: string, categories: Category[]): void =>
    setItem(STORAGE_KEYS.CATEGORIES(userId), categories),
};

export function toVES(
  amount: number,
  currency: Currency,
  rates: ExchangeRates,
): number {
  if (currency === "VES") return amount;
  const rate = rates[currency === "USDT" ? "USD" : currency];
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
  const targetRate = rates[toCurrency === "USDT" ? "USD" : toCurrency];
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
    case "USDT":
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(amount);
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
