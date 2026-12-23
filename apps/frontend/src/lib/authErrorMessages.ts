export function getAuthErrorMessage(
  error: unknown,
  fallback: string,
): string {
  let code = "";
  let message = "";

  if (error instanceof Error) message = error.message;
  if (typeof error === "object" && error !== null) {
    if ("code" in error && typeof error.code === "string") {
      code = error.code.toLowerCase();
    }
    if ("message" in error && typeof error.message === "string") {
      message = error.message;
    }
  }

  const normalizedMessage = message.toLowerCase();
  if (
    code === "invalid_credentials" ||
    code === "invalid_grant" ||
    normalizedMessage.includes("invalid login credentials")
  ) {
    return "La contraseña es inválida, intente nuevamente.";
  }
  if (
    code === "email_not_confirmed" ||
    normalizedMessage.includes("email not confirmed")
  ) {
    return "Confirma tu correo electrónico antes de iniciar sesión.";
  }
  if (
    code === "user_already_exists" ||
    normalizedMessage.includes("user already registered")
  ) {
    return "Ya existe una cuenta con ese correo.";
  }
  if (code === "weak_password" || normalizedMessage.includes("weak password")) {
    return "La contraseña no cumple los requisitos de seguridad.";
  }
  if (code === "same_password") {
    return "La nueva contraseña debe ser distinta a la actual.";
  }
  if (
    code === "otp_expired" ||
    code === "invalid_otp" ||
    normalizedMessage.includes("otp expired")
  ) {
    return "El enlace expiró o ya fue utilizado. Solicita uno nuevo.";
  }
  if (
    code === "over_email_send_rate_limit" ||
    /email.*rate limit|rate limit.*email/i.test(message)
  ) {
    return "Se alcanzó el límite de correos enviados. Espera un momento e inténtalo de nuevo.";
  }

  return fallback;
}
