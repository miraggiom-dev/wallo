import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { LoaderCircle } from "lucide-react";
import { Layout } from "./components/Layout";
import { ThemeContext, type Theme } from "./components/UI";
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
import { CategoriesView } from "./views/Categories";
import type {
  AppUser,
  Account,
  Transaction,
  Category,
  ExchangeRates,
  AppView,
} from "./types";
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
import { getCategories, saveCustomCategories } from "./lib/categories";
import { getTransactions, saveTransactionChanges } from "./lib/transactions";
import { getErrorMessage } from "./lib/errors";
import { getExchangeRates } from "./lib/exchangeRates";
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

const UNLOADED_RATES: ExchangeRates = { USD: 0, EUR: 0, P2P: 0 };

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
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [view, setViewState] = useState<AppView>("login");
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [rates, setRates] = useState<ExchangeRates>(UNLOADED_RATES);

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
        setAccounts([]);
        setTransactions([]);
        setCategories([]);
        setRates(UNLOADED_RATES);
      }
      setCurrentUser(user);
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
          setAccounts([]);
          setTransactions([]);
          setCategories([]);
          setRates(UNLOADED_RATES);
        }
        setCurrentUser(user);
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
        const [
          loadedAccounts,
          loadedCategories,
          loadedTransactions,
          loadedRates,
        ] = await Promise.all([
          getAccounts(userId),
          getCategories(userId),
          getTransactions(userId),
          getExchangeRates(),
        ]);
        if (active) {
          setAccounts(loadedAccounts);
          setCategories(loadedCategories);
          setTransactions(loadedTransactions);
          setRates(loadedRates);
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
    setCategories([]);
    setRates(UNLOADED_RATES);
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
      setCategories([]);
      setRates(UNLOADED_RATES);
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
    setCategories(savedCategories);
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

  // El flujo de recuperación no depende de que carguen los datos financieros.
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
    categories: <CategoriesView />,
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
