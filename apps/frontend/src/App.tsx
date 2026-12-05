import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import type {
  User,
  Account,
  Transaction,
  Category,
  ExchangeRates,
  AppView,
} from "./types";
import { store, DEFAULT_RATES, DEFAULT_CATEGORIES } from "./store";
import { ThemeContext, type Theme } from "./components/UI";

import { supabase } from "./lib/supabase";

supabase;

// ─── Cargar datos demo en la primera ejecución ────────────────────────────────
function seedDemoData() {
  if (store.getUsers().length > 0) return; // Los datos ya fueron cargados.

  const demoUser: User = {
    id: "demo-user-1",
    email: "demo@wallo.app",
    password: "wallo123",
    name: "Usuario Demo",
    createdAt: "2026-08-01T00:00:00.000Z",
  };

  const accounts: Account[] = [
    {
      id: "acc-1",
      userId: "demo-user-1",
      name: "Banco Venezuela",
      currency: "VES",
      balance: 46350.84,
      color: "#A259C4",
      createdAt: "2026-08-01T00:00:00.000Z",
    },
    {
      id: "acc-2",
      userId: "demo-user-1",
      name: "Zelle",
      currency: "USD",
      balance: 340.0,
      color: "#7C3AED",
      createdAt: "2026-08-01T00:00:00.000Z",
    },
    {
      id: "acc-3",
      userId: "demo-user-1",
      name: "Efectivo",
      currency: "USD",
      balance: 85.5,
      color: "#DB2777",
      createdAt: "2026-08-01T00:00:00.000Z",
    },
    {
      id: "acc-4",
      userId: "demo-user-1",
      name: "Binance",
      currency: "USDT",
      balance: 120.0,
      color: "#059669",
      createdAt: "2026-08-01T00:00:00.000Z",
    },
  ];

  const transactions: Transaction[] = [
    {
      id: "tx-1",
      userId: "demo-user-1",
      accountId: "acc-2",
      type: "income",
      amount: 800,
      currency: "USD",
      category: "Salario",
      subcategory: "Quincenal",
      description: "Pago quincenal trabajo remoto",
      date: "2026-08-15",
      createdAt: "2026-08-15T12:00:00.000Z",
    },
    {
      id: "tx-2",
      userId: "demo-user-1",
      accountId: "acc-1",
      type: "income",
      amount: 12500,
      currency: "VES",
      category: "Freelance",
      subcategory: "Diseño",
      description: "Diseño logo cliente",
      date: "2026-08-14",
      createdAt: "2026-08-14T12:00:00.000Z",
    },
    {
      id: "tx-3",
      userId: "demo-user-1",
      accountId: "acc-3",
      type: "expense",
      amount: 45,
      currency: "USD",
      category: "Comida",
      subcategory: "Delivery",
      description: "PedidosYa cena",
      date: "2026-08-23",
      createdAt: "2026-08-23T12:00:00.000Z",
    },
    {
      id: "tx-4",
      userId: "demo-user-1",
      accountId: "acc-1",
      type: "expense",
      amount: 8400,
      currency: "VES",
      category: "Servicios",
      subcategory: "Internet",
      description: "Internet CANTV",
      date: "2026-08-20",
      createdAt: "2026-08-20T12:00:00.000Z",
    },
    {
      id: "tx-5",
      userId: "demo-user-1",
      accountId: "acc-1",
      type: "expense",
      amount: 3200,
      currency: "VES",
      category: "Comida",
      subcategory: "Supermercado",
      description: "Excelsior Gama",
      date: "2026-08-18",
      createdAt: "2026-08-18T12:00:00.000Z",
    },
    {
      id: "tx-6",
      userId: "demo-user-1",
      accountId: "acc-3",
      type: "expense",
      amount: 12,
      currency: "USD",
      category: "Entretenimiento",
      subcategory: "Streaming",
      description: "Spotify Premium",
      date: "2026-08-17",
      createdAt: "2026-08-17T12:00:00.000Z",
    },
    {
      id: "tx-7",
      userId: "demo-user-1",
      accountId: "acc-4",
      type: "expense",
      amount: 30,
      currency: "USDT",
      category: "Salud",
      subcategory: "Farmacia",
      description: "Medicamentos",
      date: "2026-08-16",
      createdAt: "2026-08-16T12:00:00.000Z",
    },
    {
      id: "tx-8",
      userId: "demo-user-1",
      accountId: "acc-2",
      type: "transfer",
      amount: 100,
      currency: "USD",
      category: "Transferencia",
      description: "A Binance",
      date: "2026-08-12",
      toAccountId: "acc-4",
      toAmount: 100,
      createdAt: "2026-08-12T12:00:00.000Z",
    },
    {
      id: "tx-9",
      userId: "demo-user-1",
      accountId: "acc-3",
      type: "expense",
      amount: 28,
      currency: "USD",
      category: "Transporte",
      subcategory: "Taxi/Uber",
      description: "Uber aeropuerto",
      date: "2026-08-10",
      createdAt: "2026-08-10T12:00:00.000Z",
    },
    {
      id: "tx-10",
      userId: "demo-user-1",
      accountId: "acc-1",
      type: "income",
      amount: 35050,
      currency: "VES",
      category: "Salario",
      subcategory: "Mensual",
      description: "Bono alimentación",
      date: "2026-08-05",
      createdAt: "2026-08-05T12:00:00.000Z",
    },
  ];

  store.saveUsers([demoUser]);
  store.saveAccounts(accounts);
  store.saveTransactions(transactions);
}

seedDemoData();
import { Layout } from "./components/Layout";
import { LoginView, RegisterView, OnboardingView } from "./views/AuthLogin";
import { DashboardView } from "./views/Dashboard";
import { TransactionsView } from "./views/Transactions";
import { AccountsView, AccountDetailView } from "./views/Accounts";
import { SettingsView } from "./views/Settings";

// ─── Contexto global de la aplicación ─────────────────────────────────────────
export interface AppContextType {
  user: User;
  allUsers: User[];
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  rates: ExchangeRates;
  view: AppView;
  setView: (v: AppView) => void;
  selectedAccountId: string | null;
  setSelectedAccountId: (id: string | null) => void;
  login: (user: User) => void;
  logout: () => void;
  registerUser: (user: User) => void;
  deleteUser: (id: string) => void;
  updateUser: (user: User) => void;
  updateAccounts: (accounts: Account[]) => void;
  updateTransactions: (txs: Transaction[]) => void;
  updateCategories: (cats: Category[]) => void;
}

export const AppContext = createContext<AppContextType | null>(null);

// ─── Componente raíz ───────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem("wallo-theme") as Theme) ?? "dark",
  );

  function toggleTheme() {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }

  useEffect(() => {
    document.body.classList.toggle("light-mode", theme === "light");
    localStorage.setItem("wallo-theme", theme);
  }, [theme]);

  const [users, setUsers] = useState<User[]>(() => store.getUsers());
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    store.getSession(),
  );
  const [accounts, setAccounts] = useState<Account[]>(() =>
    store.getAccounts(),
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    store.getTransactions(),
  );
  const [view, setViewState] = useState<AppView>(() => {
    const session = store.getSession();
    return session ? "dashboard" : "login";
  });
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    store.getSession()
      ? store.getCategories(store.getSession()!.id)
      : [...DEFAULT_CATEGORIES],
  );

  // Tasas BCV: están fijas durante la prueba y luego vendrán de una API.
  const rates: ExchangeRates = DEFAULT_RATES;

  // Sincronizar el estado con localStorage.
  useEffect(() => {
    store.saveUsers(users);
  }, [users]);
  useEffect(() => {
    store.saveSession(currentUser);
  }, [currentUser]);
  useEffect(() => {
    store.saveAccounts(accounts);
  }, [accounts]);
  useEffect(() => {
    store.saveTransactions(transactions);
  }, [transactions]);
  useEffect(() => {
    if (currentUser) {
      const custom = categories.filter((c) => !c.isDefault);
      store.saveCustomCategories(currentUser.id, custom);
    }
  }, [categories, currentUser]);

  // Ir al onboarding si el usuario no tiene cuentas después de iniciar sesión.
  useEffect(() => {
    if (currentUser && view === "dashboard") {
      const userAccounts = accounts.filter((a) => a.userId === currentUser.id);
      if (userAccounts.length === 0) {
        setViewState("onboarding");
      }
    }
  }, [currentUser, view]);

  const setView = useCallback((v: AppView) => {
    setViewState(v);
    if (v !== "account-detail") setSelectedAccountId(null);
  }, []);

  function login(user: User) {
    setCurrentUser(user);
    setCategories(store.getCategories(user.id));
    const userAccounts = accounts.filter((a) => a.userId === user.id);
    setViewState(userAccounts.length === 0 ? "onboarding" : "dashboard");
  }

  function logout() {
    setCurrentUser(null);
    setViewState("login");
    setSelectedAccountId(null);
  }

  function registerUser(user: User) {
    const updated = [...users, user];
    setUsers(updated);
    store.saveUsers(updated);
  }

  function deleteUser(id: string) {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  }

  function updateUser(user: User) {
    setCurrentUser(user);
    setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
  }

  function updateAccounts(a: Account[]) {
    setAccounts(a);
  }
  function updateTransactions(t: Transaction[]) {
    setTransactions(t);
  }
  function updateCategories(c: Category[]) {
    setCategories(c);
  }

  // Ir al detalle de cuenta cuando se selecciona una cuenta.
  useEffect(() => {
    if (selectedAccountId) setViewState("account-detail");
  }, [selectedAccountId]);

  const themeCtx = { theme, toggleTheme };

  // ── Pantallas de autenticación (sin diseño principal) ──
  if (!currentUser || view === "login") {
    return (
      <ThemeContext.Provider value={themeCtx}>
        <AppContext.Provider
          value={{
            user: currentUser!,
            allUsers: users,
            accounts,
            transactions,
            categories,
            rates,
            view,
            setView,
            selectedAccountId,
            setSelectedAccountId,
            login,
            logout,
            registerUser,
            deleteUser,
            updateUser,
            updateAccounts,
            updateTransactions,
            updateCategories,
          }}
        >
          {view === "register" ? <RegisterView /> : <LoginView />}
        </AppContext.Provider>
      </ThemeContext.Provider>
    );
  }

  if (view === "register") {
    return (
      <ThemeContext.Provider value={themeCtx}>
        <AppContext.Provider
          value={{
            user: currentUser,
            allUsers: users,
            accounts,
            transactions,
            categories,
            rates,
            view,
            setView,
            selectedAccountId,
            setSelectedAccountId,
            login,
            logout,
            registerUser,
            deleteUser,
            updateUser,
            updateAccounts,
            updateTransactions,
            updateCategories,
          }}
        >
          <RegisterView />
        </AppContext.Provider>
      </ThemeContext.Provider>
    );
  }

  if (view === "onboarding") {
    return (
      <ThemeContext.Provider value={themeCtx}>
        <AppContext.Provider
          value={{
            user: currentUser,
            allUsers: users,
            accounts,
            transactions,
            categories,
            rates,
            view,
            setView,
            selectedAccountId,
            setSelectedAccountId,
            login,
            logout,
            registerUser,
            deleteUser,
            updateUser,
            updateAccounts,
            updateTransactions,
            updateCategories,
          }}
        >
          <OnboardingView />
        </AppContext.Provider>
      </ThemeContext.Provider>
    );
  }

  // ── Aplicación principal con diseño ──
  const ctxValue: AppContextType = {
    user: currentUser,
    allUsers: users,
    accounts,
    transactions,
    categories,
    rates,
    view,
    setView,
    selectedAccountId,
    setSelectedAccountId,
    login,
    logout,
    registerUser,
    deleteUser,
    updateUser,
    updateAccounts,
    updateTransactions,
    updateCategories,
  };

  const VIEW_CONTENT: Partial<Record<AppView, React.ReactNode>> = {
    dashboard: <DashboardView />,
    transactions: <TransactionsView />,
    accounts: <AccountsView />,
    "account-detail": selectedAccountId ? (
      <AccountDetailView accountId={selectedAccountId} />
    ) : (
      <AccountsView />
    ),
    settings: <SettingsView />,
  };

  return (
    <ThemeContext.Provider value={themeCtx}>
      <AppContext.Provider value={ctxValue}>
        <Layout
          view={view}
          setView={setView}
          userEmail={currentUser.email}
          userName={currentUser.name}
        >
          {VIEW_CONTENT[view] ?? <DashboardView />}
        </Layout>
      </AppContext.Provider>
    </ThemeContext.Provider>
  );
}
