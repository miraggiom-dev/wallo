import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { LoaderCircle } from "lucide-react";
import type {
  AppUser,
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
import {
  changePassword as changePasswordWithSupabase,
  requestPasswordReset as requestPasswordResetWithSupabase,
  signIn,
  signOut,
  signUp,
  updatePassword as updatePasswordWithSupabase,
  updateProfile,
} from "./lib/auth";
import { getAccounts, saveAccountChanges } from "./lib/accounts";
import {
  remapLegacyAccountIds,
  remapLegacyTransactionIds,
} from "./lib/legacyAccountMigration";
import { getCategories, saveCustomCategories } from "./lib/categories";
import {
  getTransactions,
  mergeCategories,
  saveTransactionChanges,
} from "./lib/transactions";
import { getErrorMessage } from "./lib/errors";
import type { User as SupabaseUser } from "@supabase/supabase-js";

function toAppUser(user: SupabaseUser): AppUser {
  const name = user.user_metadata.name;
  return {
    id: user.id,
    email: user.email ?? "",
    name: typeof name === "string" ? name : "",
    createdAt: user.created_at,
  };
}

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

import { Layout } from "./components/Layout";
import {
  LoginView,
  RegisterView,
  OnboardingView,
  ResetPasswordView,
} from "./views/AuthLogin";
import { DashboardView } from "./views/Dashboard";
import { TransactionsView } from "./views/Transactions";
import { AccountsView, AccountDetailView } from "./views/Accounts";
import { SettingsView } from "./views/Settings";

// ─── Contexto global de la aplicación ─────────────────────────────────────────
export interface AppContextType {
  user: AppUser;
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  rates: ExchangeRates;
  view: AppView;
  setView: (v: AppView) => void;
  selectedAccountId: string | null;
  setSelectedAccountId: (id: string | null) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  updateUser: (user: AppUser) => Promise<void>;
  updateAccounts: (accounts: Account[]) => Promise<void>;
  updateTransactions: (txs: Transaction[]) => Promise<void>;
  updateCategories: (cats: Category[]) => Promise<void>;
}

export const AppContext = createContext<AppContextType | null>(null);

function LoadingIndicator({ label }: { label: string }) {
  return (
    <div className="loading-screen" role="status" aria-label={label}>
      <LoaderCircle className="loading-spinner" size={40} aria-hidden="true" />
    </div>
  );
}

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

  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const authUserId = useRef<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoadError, setAuthLoadError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountsReady, setAccountsReady] = useState(false);
  const [accountsLoadError, setAccountsLoadError] = useState<string | null>(
    null,
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    store.getTransactions(),
  );
  const [view, setViewState] = useState<AppView>("login");
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [categories, setCategories] = useState<Category[]>([
    ...DEFAULT_CATEGORIES,
  ]);

  // Tasas BCV: están fijas durante la prueba y luego vendrán de una API.
  const rates: ExchangeRates = DEFAULT_RATES;

  useEffect(() => {
    let active = true;
    let authEventReceived = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      authEventReceived = true;

      const user = session?.user ? toAppUser(session.user) : null;
      const nextUserId = user?.id ?? null;
      if (authUserId.current !== nextUserId) {
        authUserId.current = nextUserId;
        setAccountsReady(!user);
      }
      setCurrentUser(user);
      setCategories(
        user ? store.getCategories(user.id) : [...DEFAULT_CATEGORIES],
      );
      setAuthReady(true);
      setAuthLoadError(null);

      if (event === "PASSWORD_RECOVERY") {
        setViewState("reset-password");
      } else if (event === "SIGNED_OUT") {
        setViewState("login");
        setSelectedAccountId(null);
      } else if (event === "INITIAL_SESSION" && user) {
        setViewState("dashboard");
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authEventReceived) return;
        if (error) throw error;

        const user = data.session?.user
          ? toAppUser(data.session.user)
          : null;
        const nextUserId = user?.id ?? null;
        if (authUserId.current !== nextUserId) {
          authUserId.current = nextUserId;
          setAccountsReady(!user);
        }
        setCurrentUser(user);
        setCategories(
          user ? store.getCategories(user.id) : [...DEFAULT_CATEGORIES],
        );
        if (user) setViewState("dashboard");
        setAuthReady(true);
        setAuthLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active || authEventReceived) return;
        setAuthLoadError(
          error instanceof Error
            ? error.message
            : "No se pudo restaurar la sesión.",
        );
        setAuthReady(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const currentUserId = currentUser?.id;

  useEffect(() => {
    let active = true;

    if (!currentUserId) {
      setAccounts([]);
      setAccountsReady(true);
      setAccountsLoadError(null);
      return () => {
        active = false;
      };
    }

    const userId = currentUserId;
    setAccountsReady(false);
    setAccountsLoadError(null);

    async function loadUserAccounts() {
      try {
        let loadedAccounts = await getAccounts(userId);
        const storedTransactions = store.getTransactions();
        let localTransactions = storedTransactions;
        const legacyAccounts = store
          .getAccounts()
          .filter((account) => account.userId === userId);

        if (loadedAccounts.length === 0 && legacyAccounts.length > 0) {
          const migration = remapLegacyAccountIds(
            userId,
            legacyAccounts,
            localTransactions,
          );
          localTransactions = migration.transactions;

          loadedAccounts = await saveAccountChanges(
            userId,
            [],
            migration.accounts,
          );
        }

        if (localTransactions !== storedTransactions) {
          store.saveTransactions(localTransactions);
        }

        const categoriesFromSupabase = await getCategories(userId);
        const localCategories = store.getCategories(userId);
        const localCustomCategories: Category[] = store
          .getCustomCategories(userId)
          .map((category): Category => {
            if (category.type) return category;
            const matchingTransaction = localTransactions.find(
              (transaction) =>
                transaction.userId === userId &&
                transaction.category === category.name &&
                transaction.type !== "transfer",
            );
            return {
              ...category,
              type:
                matchingTransaction?.type === "income"
                  ? "income"
                  : "expense",
            };
          });
        const remoteCustomCategories = categoriesFromSupabase.filter(
          (category) => !category.isDefault,
        );
        const localCustomByName = new Map(
          localCustomCategories.map((category) => [category.name, category]),
        );
        const remoteCustomNames = new Set(
          remoteCustomCategories.map((category) => category.name),
        );
        const desiredCustomCategories = [
          ...remoteCustomCategories.map((category) => {
            const localCategory = localCustomByName.get(category.name);
            return localCategory
              ? {
                  ...category,
                  subcategories: Array.from(
                    new Set([
                      ...category.subcategories,
                      ...localCategory.subcategories,
                    ]),
                  ),
                }
              : category;
          }),
          ...localCustomCategories.filter(
            (category) => !remoteCustomNames.has(category.name),
          ),
        ];
        const customCategoriesChanged =
          desiredCustomCategories.length !== remoteCustomCategories.length ||
          desiredCustomCategories.some((category, index) => {
            const remoteCategory = remoteCustomCategories[index];
            return (
              !remoteCategory ||
              category.name !== remoteCategory.name ||
              category.type !== remoteCategory.type ||
              category.icon !== remoteCategory.icon ||
              JSON.stringify(category.subcategories) !==
                JSON.stringify(remoteCategory.subcategories)
            );
          });
        const savedCategories = customCategoriesChanged
          ? await saveCustomCategories(userId, desiredCustomCategories)
          : categoriesFromSupabase;
        const mergedCategories = mergeCategories(
          savedCategories,
          localCategories,
        );

        const normalizedTransactions = remapLegacyTransactionIds(
          userId,
          localTransactions,
        );
        if (normalizedTransactions !== localTransactions) {
          localTransactions = normalizedTransactions;
          store.saveTransactions(localTransactions);
        }

        const remoteTransactions = await getTransactions(userId);
        const remoteTransactionIds = new Set(
          remoteTransactions.map((transaction) => transaction.id),
        );
        const missingTransactions = localTransactions.filter(
          (transaction) =>
            transaction.userId === userId &&
            !remoteTransactionIds.has(transaction.id),
        );
        if (missingTransactions.length > 0) {
          await saveTransactionChanges(
            userId,
            remoteTransactions,
            [...remoteTransactions, ...missingTransactions],
            loadedAccounts,
            true,
          );
        }

        const allTransactions = [
          ...transactions.filter(
            (transaction) => transaction.userId !== userId,
          ),
          ...remoteTransactions,
          ...missingTransactions,
        ];
        if (active) {
          setAccounts(loadedAccounts);
          setCategories(mergedCategories);
          setTransactions(allTransactions);
        }
      } catch (error) {
        if (active) {
          setAccountsLoadError(
            getErrorMessage(error, "No se pudieron cargar tus datos."),
          );
        }
      } finally {
        if (active) setAccountsReady(true);
      }
    }

    void loadUserAccounts();

    return () => {
      active = false;
    };
  }, [currentUserId]);

  // Sincronizar los datos locales de la aplicación.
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
    if (currentUser && accountsReady && view === "dashboard") {
      const userAccounts = accounts.filter((a) => a.userId === currentUser.id);
      if (userAccounts.length === 0) {
        setViewState("onboarding");
      }
    }
  }, [accounts, accountsReady, currentUser, view]);

  const setView = useCallback((v: AppView) => {
    setViewState(v);
    if (v !== "account-detail") setSelectedAccountId(null);
  }, []);

  async function login(email: string, password: string) {
    const authUser = await signIn(email, password);
    const user = toAppUser(authUser);
    setAccountsReady(false);
    setCurrentUser(user);
    setCategories(store.getCategories(user.id));
    setViewState("dashboard");
  }

  async function logout() {
    await signOut();
    setCurrentUser(null);
    setViewState("login");
    setSelectedAccountId(null);
  }

  async function register(name: string, email: string, password: string) {
    const { user, session } = await signUp(name, email, password);
    if (session && !user) {
      throw new Error("Supabase creó la sesión sin devolver un usuario.");
    }
    if (session && user) {
      const appUser = toAppUser(user);
      setAccountsReady(false);
      setCurrentUser(appUser);
      setCategories(store.getCategories(appUser.id));
      setViewState("dashboard");
    }
    return !session;
  }

  async function requestPasswordReset(email: string) {
    await requestPasswordResetWithSupabase(email);
  }

  async function updatePassword(password: string) {
    const authUser = await updatePasswordWithSupabase(password);
    setCurrentUser(toAppUser(authUser));
  }

  async function changePassword(
    currentPassword: string,
    newPassword: string,
  ) {
    if (!currentUser) {
      throw new Error("Debes iniciar sesión para cambiar la contraseña.");
    }
    const authUser = await changePasswordWithSupabase(
      currentUser.email,
      currentPassword,
      newPassword,
    );
    setCurrentUser(toAppUser(authUser));
  }

  async function updateUser(user: AppUser) {
    const authUser = await updateProfile(user.name, user.email);
    setCurrentUser(toAppUser(authUser));
  }

  async function updateAccounts(nextAccounts: Account[]) {
    if (!currentUser) {
      throw new Error("Debes iniciar sesión para modificar cuentas.");
    }
    const savedAccounts = await saveAccountChanges(
      currentUser.id,
      accounts,
      nextAccounts,
    );
    setAccounts(savedAccounts);
  }
  async function updateTransactions(nextTransactions: Transaction[]) {
    if (!currentUser) {
      throw new Error("Debes iniciar sesión para modificar movimientos.");
    }
    const previousUserTransactions = transactions.filter(
      (transaction) => transaction.userId === currentUser.id,
    );
    const nextUserTransactions = nextTransactions.filter(
      (transaction) => transaction.userId === currentUser.id,
    );
    await saveTransactionChanges(
      currentUser.id,
      previousUserTransactions,
      nextUserTransactions,
      accounts,
    );
    setTransactions(nextTransactions);
    try {
      const updatedAccounts = await getAccounts(currentUser.id);
      setAccounts(updatedAccounts);
    } catch (error) {
      setAccountsLoadError(
        getErrorMessage(error, "No se pudieron actualizar los saldos."),
      );
    }
  }
  async function updateCategories(nextCategories: Category[]) {
    if (!currentUser) {
      throw new Error("Debes iniciar sesión para modificar categorías.");
    }
    const savedCategories = await saveCustomCategories(
      currentUser.id,
      nextCategories,
    );
    setCategories(mergeCategories(savedCategories, DEFAULT_CATEGORIES));
  }

  // Ir al detalle de cuenta cuando se selecciona una cuenta.
  useEffect(() => {
    if (selectedAccountId) setViewState("account-detail");
  }, [selectedAccountId]);

  const themeCtx = { theme, toggleTheme };

  if (!authReady) {
    return <LoadingIndicator label="Cargando sesión" />;
  }

  if (authLoadError) {
    return (
      <div role="alert">
        No se pudo validar la sesión: {authLoadError}
        <button onClick={() => window.location.reload()}>Reintentar</button>
      </div>
    );
  }

  if (currentUser && !accountsReady) {
    return <LoadingIndicator label="Cargando tus datos" />;
  }

  if (accountsLoadError) {
    return (
      <div role="alert">
        No se pudieron cargar tus datos: {accountsLoadError}
        <button onClick={() => window.location.reload()}>Reintentar</button>
      </div>
    );
  }

  // ── Pantallas de autenticación (sin diseño principal) ──
  if (view === "reset-password" && currentUser) {
    return (
      <ThemeContext.Provider value={themeCtx}>
        <AppContext.Provider
          value={{
            user: currentUser,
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
            register,
            requestPasswordReset,
            updatePassword,
            changePassword,
            updateUser,
            updateAccounts,
            updateTransactions,
            updateCategories,
          }}
        >
          <ResetPasswordView />
        </AppContext.Provider>
      </ThemeContext.Provider>
    );
  }

  if (!currentUser || view === "login") {
    return (
      <ThemeContext.Provider value={themeCtx}>
        <AppContext.Provider
          value={{
            user: currentUser!,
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
            register,
            requestPasswordReset,
            updatePassword,
            changePassword,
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
            register,
            requestPasswordReset,
            updatePassword,
            changePassword,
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
            register,
            requestPasswordReset,
            updatePassword,
            changePassword,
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
    register,
    requestPasswordReset,
    updatePassword,
    changePassword,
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
