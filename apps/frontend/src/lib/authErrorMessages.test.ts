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

  it("usa una alternativa en español para errores desconocidos", () => {
    expect(
      getAuthErrorMessage(
        { message: "Unexpected server error" },
        "No se pudo iniciar sesión.",
      ),
    ).toBe("No se pudo iniciar sesión.");
  });
});
