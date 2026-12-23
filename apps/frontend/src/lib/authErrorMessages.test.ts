import { describe, expect, it } from "vitest";
import { getAuthErrorMessage } from "./authErrorMessages";

describe("getAuthErrorMessage", () => {
  it("traduce credenciales inválidas al mensaje solicitado", () => {
    expect(
      getAuthErrorMessage(
        { code: "invalid_credentials", message: "Invalid login credentials" },
        "No se pudo iniciar sesión.",
      ),
    ).toBe("La contraseña es inválida, intente nuevamente.");
  });

  it("personaliza los errores conocidos de recuperación", () => {
    expect(
      getAuthErrorMessage(
        { code: "otp_expired", message: "Token has expired or is invalid" },
        "No se pudo actualizar la contraseña.",
      ),
    ).toBe("El enlace expiró o ya fue utilizado. Solicita uno nuevo.");
  });

  it("explica los requisitos de una contraseña rechazada por Supabase", () => {
    expect(
      getAuthErrorMessage(
        { code: "weak_password", message: "Weak password" },
        "No se pudo actualizar la contraseña.",
      ),
    ).toBe(
      "La contraseña debe tener al menos 8 caracteres e incluir una minúscula, una mayúscula, un número y un símbolo.",
    );
  });

  it("identifica cuando la contraseña actual no coincide", () => {
    expect(
      getAuthErrorMessage(
        {
          code: "current_password_mismatch",
          message: "Current password does not match",
        },
        "No se pudo actualizar la contraseña.",
      ),
    ).toBe("La contraseña actual es incorrecta.");
  });

  it("explica que el límite de correos es temporal y del proyecto", () => {
    expect(
      getAuthErrorMessage(
        { code: "over_email_send_rate_limit", message: "Too many emails" },
        "No se pudo enviar el correo.",
      ),
    ).toContain("2 correos por hora para todo el proyecto");
  });

  it("usa una alternativa en español para errores desconocidos", () => {
    expect(
      getAuthErrorMessage(
        { message: "Unexpected server error" },
        "No se pudo iniciar sesión.",
      ),
    ).toBe("No se pudo iniciar sesión.");
  });
});
