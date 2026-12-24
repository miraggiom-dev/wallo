import { useState, useContext } from "react";
import { AppContext } from "../App";
import {
  ArrowLeftRight,
  ChevronRight,
  LockKeyhole,
  Moon,
  ShieldAlert,
  Sun,
  Tags,
  UserRound,
  WalletCards,
} from "lucide-react";
import {
  useC,
  Input,
  Btn,
  Alert,
  EyeToggle,
  ThemeContext,
} from "../components/UI";
import {
  getPasswordValidationError,
  PASSWORD_REQUIREMENTS_HINT,
} from "../lib/passwordPolicy";

export function SettingsView() {
  const C = useC();
  const ctx = useContext(AppContext)!;

  const [tab, setTab] = useState<
    "menu" | "profile" | "password" | "danger"
  >("menu");
  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const { theme, toggleTheme } = useContext(ThemeContext);

  // Perfil.
  const [name, setName] = useState(ctx.user.name);
  const [email, setEmail] = useState(ctx.user.email);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  // Contraseña.
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [currentPwError, setCurrentPwError] = useState("");
  const [newPwError, setNewPwError] = useState("");
  const [confirmPwError, setConfirmPwError] = useState("");

  // Eliminación de cuenta.
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileError("");
    if (!name.trim()) {
      setProfileError("El nombre no puede estar vacío.");
      return;
    }
    if (!email.trim()) {
      setProfileError("El correo no puede estar vacío.");
      return;
    }

    const updated = {
      ...ctx.user,
      name: name.trim(),
      email: email.toLowerCase().trim(),
    };
    try {
      await ctx.updateUser(updated);
      setProfileMsg(
        "Perfil actualizado. Si cambiaste el correo, confirma el enlace que te enviamos.",
      );
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el perfil.",
      );
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg("");
    setCurrentPwError("");
    setNewPwError("");
    setConfirmPwError("");
    if (!currentPw) {
      setCurrentPwError("Ingresa tu contraseña actual.");
      return;
    }
    const validationError = getPasswordValidationError(newPw);
    if (validationError) {
      setNewPwError(validationError);
      return;
    }
    if (newPw !== confirmPw) {
      setConfirmPwError("Las contraseñas no coinciden.");
      return;
    }

    try {
      await ctx.changePassword(currentPw, newPw);
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      setPwMsg("Contraseña actualizada correctamente.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo cambiar la contraseña. Inténtalo nuevamente.";
      if (
        message === "La contraseña es inválida, intente nuevamente." ||
        message === "La contraseña actual es incorrecta."
      ) {
        setCurrentPwError(message);
      } else {
        setNewPwError(message);
      }
    }
  }

  function handleDeleteAccount() {
    if (deleteConfirm !== ctx.user.email) {
      setDeleteError("El correo ingresado no coincide con tu cuenta.");
      return;
    }
    setDeleteError(
      "La eliminación permanente requiere una función segura del servidor y todavía no está habilitada.",
    );
  }

  async function handleLogout() {
    setProfileError("");
    try {
      await ctx.logout();
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "No se pudo cerrar sesión.",
      );
    }
  }

  return (
    <div style={{ padding: "20px 16px 32px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        {tab === "menu" ? (
          <h2
            style={{
              margin: 0,
              fontSize: 26,
              fontWeight: 800,
              fontFamily: C.display,
              color: C.text,
            }}
          >
            Ajustes
          </h2>
        ) : (
          <button
            type="button"
            onClick={() => setTab("menu")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: 0,
              border: "none",
              background: "transparent",
              color: C.text,
              fontSize: 22,
              fontWeight: 700,
              fontFamily: C.display,
              cursor: "pointer",
            }}
          >
            <ChevronRight size={20} style={{ transform: "rotate(180deg)" }} />
            {tab === "profile"
              ? "Perfil"
              : tab === "password"
                ? "Contraseña"
                : "Zona peligrosa"}
          </button>
        )}
      </div>

      {tab === "menu" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 12,
            maxWidth: 900,
          }}
        >
          {[
            {
              label: "Mi perfil",
              subtitle: "Nombre y correo",
              icon: <UserRound size={20} />,
              action: () => setTab("profile"),
            },
            {
              label: "Contraseña",
              subtitle: "Cambiar contraseña",
              icon: <LockKeyhole size={20} />,
              action: () => setTab("password"),
            },
            {
              label: "Cuentas",
              subtitle: "Administrar balances",
              icon: <WalletCards size={20} />,
              action: () => ctx.setView("accounts"),
            },
            {
              label: "Categorías",
              subtitle: "Organizar movimientos",
              icon: <Tags size={20} />,
              action: () => ctx.setView("categories"),
            },
            {
              label: "Movimientos",
              subtitle: "Ver historial y filtros",
              icon: <ArrowLeftRight size={20} />,
              action: () => ctx.setView("transactions"),
            },
            {
              label: "Zona peligrosa",
              subtitle: "Eliminar cuenta",
              icon: <ShieldAlert size={20} />,
              action: () => setTab("danger"),
            },
          ].map((item) => (
            <button
              type="button"
              key={item.label}
              onClick={item.action}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: 16,
                border: "none",
                borderRadius: 16,
                background: C.surface,
                color: C.text,
                textAlign: "left",
                cursor: "pointer",
                fontFamily: C.body,
              }}
            >
              <span
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 42,
                  height: 42,
                  flexShrink: 0,
                  borderRadius: 12,
                  background: C.surface2,
                  color: C.primary,
                }}
              >
                {item.icon}
              </span>
              <span style={{ flex: 1 }}>
                <strong style={{ display: "block", fontSize: 14 }}>
                  {item.label}
                </strong>
                <span style={{ color: C.muted, fontSize: 12 }}>
                  {item.subtitle}
                </span>
              </span>
              <ChevronRight size={18} color={C.muted} />
            </button>
          ))}
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: 16,
              border: "none",
              borderRadius: 16,
              background: C.surface,
              color: C.text,
              textAlign: "left",
              cursor: "pointer",
              fontFamily: C.body,
            }}
          >
            <span
              style={{
                display: "grid",
                placeItems: "center",
                width: 42,
                height: 42,
                borderRadius: 12,
                background: C.surface2,
                color: C.primary,
              }}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </span>
            <span>
              <strong style={{ display: "block", fontSize: 14 }}>
                Apariencia
              </strong>
              <span style={{ color: C.muted, fontSize: 12 }}>
                Modo {theme === "dark" ? "oscuro" : "claro"}
              </span>
            </span>
            <ChevronRight size={18} color={C.muted} />
          </button>
        </div>
      )}

      {/* ── Pestaña de perfil ── */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {/* Imagen de perfil */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 16,
                background: `${C.primary}22`,
                color: C.primary,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                fontWeight: 800,
                fontFamily: C.display,
              }}
            >
              {(ctx.user.name || ctx.user.email || "U")[0].toUpperCase()}
            </div>
          </div>

          <Input
            label="Nombre"
            type="text"
            placeholder="Tu nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="Correo electrónico"
            type="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {profileError && <Alert msg={profileError} />}
          {profileMsg && <Alert msg={profileMsg} type="success" />}

          <Btn type="submit" fullWidth>
            Guardar cambios
          </Btn>

          <div style={{ height: 1, background: C.border, margin: "8px 0" }} />

          <Btn variant="danger" fullWidth onClick={handleLogout}>
            Cerrar sesión
          </Btn>
        </form>
      )}

      {/* ── Pestaña de contraseña ── */}
      {tab === "password" && (
        <form
          noValidate
          onSubmit={handleChangePassword}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <Input
            label="Contraseña actual"
            type={visiblePasswords.current ? "text" : "password"}
            placeholder="••••••••"
            value={currentPw}
            onChange={(e) => {
              setCurrentPw(e.target.value);
              setCurrentPwError("");
            }}
            error={currentPwError}
            suffix={
              <EyeToggle
                visible={visiblePasswords.current}
                onToggle={() =>
                  setVisiblePasswords((visible) => ({
                    ...visible,
                    current: !visible.current,
                  }))
                }
              />
            }
            required
          />
          <Input
            label="Nueva contraseña"
            type={visiblePasswords.next ? "text" : "password"}
            placeholder="••••••••"
            value={newPw}
            onChange={(e) => {
              setNewPw(e.target.value);
              setNewPwError("");
            }}
            error={newPwError}
            suffix={
              <EyeToggle
                visible={visiblePasswords.next}
                onToggle={() =>
                  setVisiblePasswords((visible) => ({
                    ...visible,
                    next: !visible.next,
                  }))
                }
              />
            }
            required
          />
          <p style={{ margin: "-8px 0 0", fontSize: 12, color: C.muted }}>
            {PASSWORD_REQUIREMENTS_HINT}
          </p>
          <Input
            label="Confirmar nueva contraseña"
            type={visiblePasswords.confirm ? "text" : "password"}
            placeholder="••••••••"
            value={confirmPw}
            onChange={(e) => {
              setConfirmPw(e.target.value);
              setConfirmPwError("");
            }}
            error={confirmPwError}
            suffix={
              <EyeToggle
                visible={visiblePasswords.confirm}
                onToggle={() =>
                  setVisiblePasswords((visible) => ({
                    ...visible,
                    confirm: !visible.confirm,
                  }))
                }
              />
            }
            required
          />

          {pwMsg && <Alert msg={pwMsg} type="success" />}

          <Btn type="submit" fullWidth>
            Cambiar contraseña
          </Btn>
        </form>
      )}

      {/* ── Pestaña de zona peligrosa ── */}
      {tab === "danger" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#f8717110",
              border: "none",
              borderRadius: 16,
              padding: 20,
            }}
          >
            <p
              style={{
                margin: "0 0 8px",
                fontSize: 16,
                fontWeight: 700,
                color: C.expense,
                fontFamily: C.display,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              Eliminar cuenta
            </p>
            <p
              style={{
                margin: "0 0 16px",
                fontSize: 13,
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              La eliminación permanente de una cuenta autenticada debe
              ejecutarse desde una función segura del servidor. Esa función
              todavía no está configurada.
            </p>
            <Btn variant="danger" onClick={() => setShowDeleteModal(true)}>
              Eliminar mi cuenta
            </Btn>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {showDeleteModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.8)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div
            style={{
              background: C.surface,
              border: "none",
              borderRadius: 20,
              padding: 28,
              maxWidth: 380,
              width: "100%",
            }}
          >
            <p
              style={{
                margin: "0 0 8px",
                fontSize: 20,
                fontWeight: 700,
                fontFamily: C.display,
                color: C.expense,
              }}
            >
              Confirmar eliminación
            </p>
            <p
              style={{
                margin: "0 0 16px",
                fontSize: 14,
                color: C.muted,
                lineHeight: 1.5,
              }}
            >
              Para confirmar, escribe tu correo electrónico:{" "}
              <strong style={{ color: C.text }}>{ctx.user.email}</strong>
            </p>
            <div style={{ marginBottom: 16 }}>
              <Input
                label="Tu correo"
                type="email"
                placeholder={ctx.user.email}
                value={deleteConfirm}
                onChange={(e) => {
                  setDeleteConfirm(e.target.value);
                  setDeleteError("");
                }}
              />
            </div>
            {deleteError && <Alert msg={deleteError} />}
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <Btn
                variant="danger"
                onClick={handleDeleteAccount}
                disabled={!deleteConfirm}
                style={{ flex: 1 }}
              >
                Eliminar para siempre
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirm("");
                  setDeleteError("");
                }}
                style={{ flex: 1 }}
              >
                Cancelar
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
