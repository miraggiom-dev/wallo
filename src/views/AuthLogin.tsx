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
import walloLogo from "@/assets/wallo-logo.JPG";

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
      {/* Iluminación ambiental */}
      <div
        style={{
          position: "absolute",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(circle, #A259C425 0%, transparent 70%)",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -60%)",
          pointerEvents: "none",
        }}
      />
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
  const [error, setError] = useState("");
  const [showReset, setShowReset] = useState(false);

  function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    const user = ctx.allUsers.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim(),
    );
    if (!user || user.password !== password) {
      setError("Correo o contraseña incorrectos.");
      return;
    }
    ctx.login(user);
  }

  return (
    <AuthShell>
      <form
        onSubmit={handleLogin}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <Input
          label="Correo electrónico"
          type="email"
          placeholder="tu@correo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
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
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              style={{
                background: C.surface2,
                border: `1px solid ${C.border}`,
                borderRadius: 12,
                padding: "12px 48px 12px 16px",
                color: C.text,
                fontSize: 14,
                fontFamily: C.body,
                width: "100%",
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = C.primary)}
              onBlur={(e) => (e.currentTarget.style.borderColor = C.border)}
            />
            <EyeToggle
              visible={showPass}
              onToggle={() => setShowPass((p) => !p)}
            />
          </div>
        </div>

        {error && <Alert msg={error} />}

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
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function handleFindEmail(e: FormEvent) {
    e.preventDefault();
    setError("");
    const exists = ctx.allUsers.some(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim(),
    );
    if (!exists) {
      setError("No existe una cuenta con ese correo.");
      return;
    }
    setStep("reset");
  }

  function handleReset(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (newPw.length < 8) {
      setError("La contraseña debe tener mínimo 8 caracteres.");
      return;
    }
    if (newPw !== confirmPw) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    const user = ctx.allUsers.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim(),
    )!;
    ctx.updateUser({ ...user, password: newPw });
    setSuccess(true);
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
          border: `1px solid ${C.border}`,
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
              Contraseña actualizada
            </p>
            <p style={{ margin: 0, fontSize: 14, color: C.muted }}>
              Ya puedes iniciar sesión con tu nueva contraseña.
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
                  {step === "email"
                    ? "¿Olvidaste tu contraseña?"
                    : "Nueva contraseña"}
                </p>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted }}>
                  {step === "email"
                    ? "Ingresa tu correo para continuar."
                    : `Cuenta: ${email}`}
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
                  borderRadius: "50%",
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

            {step === "email" ? (
              <form
                onSubmit={handleFindEmail}
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <Input
                  label="Correo electrónico"
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                {error && <Alert msg={error} />}
                <Btn type="submit" fullWidth>
                  Continuar
                </Btn>
              </form>
            ) : (
              <form
                onSubmit={handleReset}
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 500,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: C.muted,
                    }}
                  >
                    Nueva contraseña
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPw ? "text" : "password"}
                      placeholder="Mínimo 8 caracteres"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                      required
                      style={{
                        background: C.surface2,
                        border: `1px solid ${C.border}`,
                        borderRadius: 12,
                        padding: "12px 48px 12px 16px",
                        color: C.text,
                        fontSize: 14,
                        fontFamily: C.body,
                        width: "100%",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                      onFocus={(e) =>
                        (e.currentTarget.style.borderColor = C.primary)
                      }
                      onBlur={(e) =>
                        (e.currentTarget.style.borderColor = C.border)
                      }
                    />
                    <EyeToggle
                      visible={showPw}
                      onToggle={() => setShowPw((p) => !p)}
                    />
                  </div>
                </div>
                <Input
                  label="Confirmar contraseña"
                  type="password"
                  placeholder="Repite la contraseña"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  required
                />
                {error && <Alert msg={error} />}
                <Btn type="submit" fullWidth>
                  Guardar nueva contraseña
                </Btn>
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setError("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: C.muted,
                    fontSize: 13,
                    cursor: "pointer",
                    fontFamily: C.body,
                  }}
                >
                  ← Volver
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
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

  function handleRegister(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setSuccess("");

    const validationErrors: Partial<
      Record<"name" | "email" | "password" | "confirm", string>
    > = {};
    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex =
      /^[A-Z0-9][A-Z0-9._%+-]*@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i;

    if (!name.trim()) {
      validationErrors.name = "Ingresa tu nombre.";
    }
    if (!email.trim()) {
      validationErrors.email = "Ingresa tu correo.";
    } else if (!emailRegex.test(email.trim())) {
      validationErrors.email =
        "Ingresa caracteres válidos en el correo electrónico.";
    } else if (
      ctx.allUsers.some((u) => u.email.toLowerCase() === normalizedEmail)
    ) {
      validationErrors.email = "Este correo ya está registrado.";
    }

    if (password.length < 8) {
      validationErrors.password =
        "La contraseña debe tener mínimo 8 caracteres.";
    }
    if (password !== confirm) {
      validationErrors.confirm = "Las contraseñas no coinciden.";
    }
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const newUser = {
      id: uid(),
      email: normalizedEmail,
      password,
      name: name.trim(),
      createdAt: new Date().toISOString(),
    };

    ctx.registerUser(newUser);
    setSuccess("¡Registro exitoso! Ahora crea tu primera cuenta.");
    setTimeout(() => {
      ctx.login(newUser);
      ctx.setView("onboarding");
    }, 1200);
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
            Contraseña (mín. 8 caracteres)
          </label>
          <div style={{ position: "relative" }}>
            <input
              type={showPass ? "text" : "password"}
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                background: C.surface2,
                border: `1px solid ${C.border}`,
                borderRadius: 12,
                padding: "12px 60px 12px 16px",
                color: C.text,
                fontSize: 14,
                fontFamily: C.body,
                width: "100%",
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = C.primary)}
              onBlur={(e) => (e.currentTarget.style.borderColor = C.border)}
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

        <Btn type="submit" fullWidth style={{ marginTop: 4 }}>
          Crear cuenta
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

  function handleDone() {
    if (draftAccounts.length === 0) {
      setFormError("Crea al menos una cuenta para continuar.");
      return;
    }
    ctx.updateAccounts([...ctx.accounts, ...draftAccounts]);
    ctx.setView("dashboard");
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
                  border: `1px solid ${C.border}`,
                  borderRadius: 14,
                  padding: "12px 16px",
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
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
                    Saldo: {a.balance.toFixed(2)}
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
            border: `1px solid ${C.border}`,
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
            {CURRENCIES.map((c) => (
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
