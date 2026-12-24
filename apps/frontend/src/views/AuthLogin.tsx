import { useState, useContext } from "react";
import type { FormEvent, ReactNode } from "react";
import { AppContext } from "../App";
import {
  Input,
  Select,
  Btn,
  Alert,
  Divider,
  useC,
  ColorPicker,
  EyeToggle,
  ErrorMarker,
  CurrencyIcon,
} from "../components/UI";
import { CURRENCIES, ACCOUNT_COLORS, uid } from "../store";
import type { Currency, Account } from "../types";
import {
  getPasswordValidationError,
  PASSWORD_POLICY_ERROR_MESSAGE,
  PASSWORD_REQUIREMENTS_HINT,
} from "../lib/passwordPolicy";
import walloLogo from "@/assets/wallo-logo.JPG";

const EMAIL_REGEX =
  /^[A-Z0-9][A-Z0-9._%+-]*@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i;

// Contenedor compartido de autenticación.
function AuthShell({ children }: { children: ReactNode }) {
  const C = useC();
  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 400,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginBottom: 36,
            gap: 12,
          }}
        >
          <img
            src={walloLogo}
            alt="wallo"
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              objectFit: "cover",
              boxShadow: `0 0 40px ${C.primary}40`,
            }}
          />
          <p
            style={{
              margin: 0,
              fontSize: 13,
              color: C.muted,
              fontFamily: C.body,
            }}
          >
            Tus finanzas, sin límites.
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}

// Vista de inicio de sesión.
export function LoginView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showReset, setShowReset] = useState(false);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setEmailError("");
    setPasswordError("");
    if (!email.trim()) {
      setEmailError("Ingresa tu correo electrónico.");
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setEmailError("Ingresa un correo electrónico válido.");
      return;
    }
    if (!password) {
      setPasswordError("Ingresa tu contraseña.");
      return;
    }

    try {
      await ctx.login(email.trim(), password);
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar sesión. Inténtalo nuevamente.",
      );
    }
  }

  return (
    <AuthShell>
      <form
        noValidate
        onSubmit={handleLogin}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <Input
          label="Correo electrónico"
          type="email"
          placeholder="tu@correo.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError("");
          }}
          autoComplete="email"
          error={emailError}
          required
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label
            style={{
              fontSize: 11,
              fontWeight: 500,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: C.muted,
            }}
          >
            Contraseña
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPass ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordError("");
              }}
              autoComplete="current-password"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={
                passwordError ? "login-password-error" : undefined
              }
              required
              style={{
                background: passwordError ? `${C.expense}12` : C.surface2,
                border: "none",
                borderRadius: 12,
                padding: "12px 48px 12px 16px",
                color: C.text,
                fontSize: 14,
                fontFamily: C.body,
                width: "100%",
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => {
                if (!passwordError) e.currentTarget.style.background = C.surface;
              }}
              onBlur={(e) => {
                if (!passwordError)
                  e.currentTarget.style.background = C.surface2;
              }}
            />
            <EyeToggle
              visible={showPass}
              onToggle={() => setShowPass((p) => !p)}
            />
          </div>
          {passwordError && (
            <p
              id="login-password-error"
              role="alert"
              style={{ margin: 0, fontSize: 12, color: C.expense }}
            >
              {passwordError}
            </p>
          )}
        </div>

        <Btn type="submit" fullWidth style={{ marginTop: 4 }}>
          Iniciar sesión
        </Btn>

        <button
          type="button"
          onClick={() => setShowReset(true)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: C.muted,
            fontSize: 13,
            fontFamily: C.body,
            textAlign: "center",
            padding: "2px 0",
            transition: "color 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = C.primary)}
          onMouseLeave={(e) => (e.currentTarget.style.color = C.muted)}
        >
          ¿Olvidaste tu contraseña?
        </button>

        <Divider text="o" />

        <Btn variant="ghost" fullWidth onClick={() => ctx.setView("register")}>
          Crear cuenta gratis
        </Btn>
      </form>

      {showReset && <ForgotPasswordModal onClose={() => setShowReset(false)} />}
    </AuthShell>
  );
}

// Modal para recuperar la contraseña.
function ForgotPasswordModal({ onClose }: { onClose: () => void }) {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleFindEmail(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Ingresa tu correo electrónico.");
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    try {
      await ctx.requestPasswordReset(email.trim());
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo enviar el correo de recuperación.",
      );
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(0,0,0,0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: C.surface,
          borderRadius: 24,
          padding: 28,
          width: "100%",
          maxWidth: 380,
        }}
      >
        {success ? (
          <div
            style={{
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "center" }}>
              <svg
                width="52"
                height="52"
                viewBox="0 0 24 24"
                fill="none"
                stroke={C.income}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 700,
                fontFamily: C.display,
                color: C.text,
              }}
            >
              Revisa tu correo
            </p>
            <p style={{ margin: 0, fontSize: 14, color: C.muted }}>
              Si existe una cuenta asociada a ese correo, recibirás un enlace
              para cambiar la contraseña.
            </p>
            <Btn fullWidth onClick={onClose}>
              Ir al login
            </Btn>
          </div>
        ) : (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 20,
              }}
            >
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 18,
                    fontWeight: 700,
                    fontFamily: C.display,
                    color: C.text,
                  }}
                >
                  ¿Olvidaste tu contraseña?
                </p>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted }}>
                  Ingresa tu correo y te enviaremos un enlace de recuperación.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: C.surface2,
                  border: "none",
                  color: C.muted,
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  fontSize: 18,
                  cursor: "pointer",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ×
              </button>
            </div>

            <form
              noValidate
              onSubmit={handleFindEmail}
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <Input
                label="Correo electrónico"
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                error={error}
                required
              />
              <Btn type="submit" fullWidth>
                Enviar enlace
              </Btn>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setPasswordError("");
    setConfirmError("");

    const validationError = getPasswordValidationError(password);
    if (validationError) {
      setPasswordError(validationError);
      return;
    }
    if (password !== confirmPassword) {
      setConfirmError("Las contraseñas no coinciden.");
      return;
    }

    try {
      await ctx.updatePassword(password);
      setSuccess(true);
      window.setTimeout(() => ctx.setView("dashboard"), 1200);
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la contraseña.",
      );
    }
  }

  return (
    <AuthShell>
      <form
        noValidate
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <h2
          style={{
            margin: 0,
            color: C.text,
            fontFamily: C.display,
          }}
        >
          Nueva contraseña
        </h2>
        <Input
          label="Nueva contraseña"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setPasswordError("");
          }}
          error={passwordError}
          suffix={
            <EyeToggle
              visible={showPassword}
              onToggle={() => setShowPassword((visible) => !visible)}
            />
          }
          required
        />
        <p style={{ margin: "-8px 0 0", fontSize: 12, color: C.muted }}>
          {PASSWORD_REQUIREMENTS_HINT}
        </p>
        <Input
          label="Confirmar contraseña"
          type={showConfirmPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            setConfirmError("");
          }}
          error={confirmError}
          suffix={
            <EyeToggle
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((visible) => !visible)}
            />
          }
          required
        />
        {success && (
          <Alert msg="Contraseña actualizada correctamente." type="success" />
        )}
        <Btn type="submit" fullWidth disabled={success}>
          Guardar contraseña
        </Btn>
      </form>
    </AuthShell>
  );
}

// Vista de registro.
export function RegisterView() {
  const C = useC();
  const ctx = useContext(AppContext)!;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"name" | "email" | "password" | "confirm", string>>
  >({});
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    setFieldErrors({});
    setSuccess("");

    const validationErrors: Partial<
      Record<"name" | "email" | "password" | "confirm", string>
    > = {};
    const normalizedEmail = email.trim().toLowerCase();

    if (!name.trim()) {
      validationErrors.name = "Ingresa tu nombre.";
    }
    if (!email.trim()) {
      validationErrors.email = "Ingresa tu correo.";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      validationErrors.email =
        "Ingresa caracteres válidos en el correo electrónico.";
    }

    const passwordError = getPasswordValidationError(password);
    if (passwordError) validationErrors.password = passwordError;
    if (password !== confirm) {
      validationErrors.confirm = "Las contraseñas no coinciden.";
    }
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const emailConfirmationRequired = await ctx.register(
        name.trim(),
        normalizedEmail,
        password,
      );
      setSuccess(
        emailConfirmationRequired
          ? "Revisa tu correo para confirmar la cuenta antes de iniciar sesión."
          : "¡Registro exitoso! Ahora crea tu primera cuenta.",
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "No se pudo crear la cuenta. Inténtalo nuevamente.";
      setFieldErrors(
        message === PASSWORD_POLICY_ERROR_MESSAGE
          ? { password: message }
          : { email: message },
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <form
        onSubmit={handleRegister}
        noValidate
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ position: "relative" }}>
          <Input
            label="Nombre"
            type="text"
            placeholder="Tu nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
            required
          />
          <ErrorMarker message={fieldErrors.name} />
        </div>
        <div style={{ position: "relative" }}>
          <Input
            label="Correo electrónico"
            type="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            error={fieldErrors.email}
            required
          />
          <ErrorMarker message={fieldErrors.email} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label
            style={{
              fontSize: 11,
              fontWeight: 500,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: C.muted,
            }}
          >
            Contraseña
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPass ? "text" : "password"}
              placeholder="Ingresa una contraseña segura"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  password: undefined,
                }));
              }}
              required
              style={{
                background: C.surface2,
                border: "none",
                borderRadius: 12,
                padding: "12px 60px 12px 16px",
                color: C.text,
                fontSize: 14,
                fontFamily: C.body,
                width: "100%",
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => (e.currentTarget.style.background = C.surface)}
              onBlur={(e) => (e.currentTarget.style.background = C.surface2)}
            />
            <EyeToggle
              visible={showPass}
              onToggle={() => setShowPass((p) => !p)}
            />
            <ErrorMarker message={fieldErrors.password} right={40} top="50%" />
          </div>
          {fieldErrors.password && (
            <p style={{ margin: 0, fontSize: 12, color: C.expense }}>
              {fieldErrors.password}
            </p>
          )}
          <p style={{ margin: 0, fontSize: 12, color: C.muted }}>
            {PASSWORD_REQUIREMENTS_HINT}
          </p>
        </div>

        <div style={{ position: "relative" }}>
          <Input
            label="Confirmar contraseña"
            type="password"
            placeholder="Repite tu contraseña"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={fieldErrors.confirm}
            required
          />
          <ErrorMarker message={fieldErrors.confirm} />
        </div>

        {success && <Alert msg={success} type="success" />}

        <Btn
          type="submit"
          fullWidth
          disabled={isSubmitting}
          style={{ marginTop: 4 }}
        >
          {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
        </Btn>
        <Btn variant="ghost" fullWidth onClick={() => ctx.setView("login")}>
          Ya tengo cuenta
        </Btn>
      </form>
    </AuthShell>
  );
}

// Vista de configuración inicial.
export function OnboardingView() {
  const C = useC();
  const ctx = useContext(AppContext)!;

  // Estado del formulario de nueva cuenta.
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [balance, setBalance] = useState("");
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [formError, setFormError] = useState("");

  // Lista temporal de cuentas creadas durante la configuración inicial.
  const [draftAccounts, setDraftAccounts] = useState<Account[]>([]);

  function handleAddAccount(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!name.trim()) {
      setFormError("El nombre es requerido.");
      return;
    }
    const newAcct: Account = {
      id: uid(),
      userId: ctx.user.id,
      name: name.trim(),
      currency,
      balance: parseFloat(balance) || 0,
      createdAt: new Date().toISOString(),
      color,
    };
    setDraftAccounts((prev) => [...prev, newAcct]);
    setName("");
    setBalance("");
    setCurrency("USD");
    setColor(ACCOUNT_COLORS[0]);
  }

  async function handleDone() {
    if (draftAccounts.length === 0) {
      setFormError("Crea al menos una cuenta para continuar.");
      return;
    }
    setFormError("");
    try {
      await ctx.updateAccounts([...ctx.accounts, ...draftAccounts]);
      ctx.setView("dashboard");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "No se pudieron guardar las cuentas.",
      );
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
      }}
    >
      <div style={{ width: "100%", maxWidth: 480 }}>
        <div style={{ marginBottom: 28 }}>
          <h1
            style={{
              margin: "0 0 8px",
              fontSize: 28,
              fontWeight: 800,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            ¡Bienvenid@, {ctx.user.name}!
          </h1>
          <p style={{ margin: 0, color: C.muted, fontSize: 14 }}>
            Crea tus cuentas para empezar. Puedes agregar más después.
          </p>
        </div>

        {/* Cuentas creadas hasta el momento */}
        {draftAccounts.length > 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              marginBottom: 20,
            }}
          >
            {draftAccounts.map((a) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  background: C.surface,
                  borderRadius: 14,
                  padding: "12px 16px",
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: a.color,
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <p
                    style={{
                      margin: 0,
                      fontWeight: 600,
                      fontSize: 14,
                      color: C.text,
                    }}
                  >
                    {a.name}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12,
                      color: C.muted,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <CurrencyIcon code={a.currency} size={14} /> {a.currency} ·
                    Saldo:{" "}
                    <span style={{ fontFamily: C.numeric }}>
                      {a.balance.toFixed(2)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraftAccounts((prev) =>
                      prev.filter((x) => x.id !== a.id),
                    )
                  }
                  style={{
                    background: "none",
                    border: "none",
                    color: C.muted,
                    cursor: "pointer",
                    fontSize: 18,
                    padding: 4,
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Formulario para agregar una cuenta */}
        <form
          onSubmit={handleAddAccount}
          style={{
            background: C.surface,
            borderRadius: 20,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            marginBottom: 16,
          }}
        >
          <p
            style={{
              margin: 0,
              fontWeight: 700,
              fontSize: 16,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            + Agregar cuenta
          </p>
          <Input
            label="Nombre de la cuenta"
            type="text"
            placeholder="Ej. Banco Venezuela, Efectivo, Binance"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label="Moneda"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
          >
            {CURRENCIES.filter((c) => c.code !== "EUR").map((c) => (
              <option key={c.code} value={c.code}>
                {c.symbol} {c.label}
              </option>
            ))}
          </Select>
          <Input
            label="Saldo inicial (opcional)"
            type="number"
            placeholder="0.00"
            step="0.01"
            min="0"
            style={{ fontFamily: C.numeric }}
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label
              style={{
                fontSize: 11,
                fontWeight: 500,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: C.muted,
              }}
            >
              Color
            </label>
            <ColorPicker
              colors={[...ACCOUNT_COLORS]}
              value={color}
              onChange={setColor}
            />
          </div>
          {formError && <Alert msg={formError} />}
          <Btn type="submit" variant="secondary">
            Agregar cuenta
          </Btn>
        </form>

        <Btn
          fullWidth
          disabled={draftAccounts.length === 0}
          onClick={handleDone}
        >
          Continúa →
        </Btn>
        {draftAccounts.length === 0 && (
          <p
            style={{
              margin: "8px 0 0",
              fontSize: 12,
              color: C.muted,
              textAlign: "center",
            }}
          >
            Debes crear al menos una cuenta.
          </p>
        )}
      </div>
    </div>
  );
}
