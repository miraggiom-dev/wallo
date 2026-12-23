export const PASSWORD_REQUIREMENTS_HINT =
  "Mínimo 8 caracteres, con una minúscula, una mayúscula, un número y un símbolo.";

export const PASSWORD_POLICY_ERROR_MESSAGE =
  "La contraseña debe tener al menos 8 caracteres e incluir una minúscula, una mayúscula, un número y un símbolo.";

export function getPasswordValidationError(password: string): string | null {
  if (Array.from(password).length < 8) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (!/\p{Ll}/u.test(password)) {
    return "La contraseña debe incluir al menos una letra minúscula.";
  }
  if (!/\p{Lu}/u.test(password)) {
    return "La contraseña debe incluir al menos una letra mayúscula.";
  }
  if (!/\p{N}/u.test(password)) {
    return "La contraseña debe incluir al menos un número.";
  }
  if (!/[\p{P}\p{S}]/u.test(password)) {
    return "La contraseña debe incluir al menos un símbolo.";
  }
  return null;
}
