import { supabase } from "./supabase";
import { getAuthErrorMessage } from "./authErrorMessages";
import { getPasswordValidationError } from "./passwordPolicy";

function throwAuthError(error: unknown, fallback: string): never {
  throw new Error(getAuthErrorMessage(error, fallback));
}

function assertPasswordPolicy(password: string): void {
  const validationError = getPasswordValidationError(password);
  if (validationError) throw new Error(validationError);
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throwAuthError(error, "No se pudo iniciar sesión. Inténtalo nuevamente.");
  }
  return data.user;
}

export async function signUp(
  name: string,
  email: string,
  password: string,
) {
  assertPasswordPolicy(password);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });

  if (error) {
    throwAuthError(error, "No se pudo crear la cuenta. Inténtalo nuevamente.");
  }
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throwAuthError(error, "No se pudo cerrar sesión. Inténtalo nuevamente.");
  }
}

export async function updateProfile(name: string, email: string) {
  const { data, error } = await supabase.auth.updateUser({
    email,
    data: { name },
  });

  if (error) {
    throwAuthError(
      error,
      "No se pudo actualizar el perfil. Inténtalo nuevamente.",
    );
  }
  if (!data.user) throw new Error("Supabase no devolvió el usuario actualizado.");
  return data.user;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
) {
  assertPasswordPolicy(newPassword);
  const { data, error } = await supabase.auth.updateUser({
    current_password: currentPassword,
    password: newPassword,
  });

  if (error) {
    throwAuthError(
      error,
      "No se pudo actualizar la contraseña. Inténtalo nuevamente.",
    );
  }
  if (!data.user) throw new Error("Supabase no devolvió el usuario actualizado.");
  return data.user;
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/`,
  });

  if (error) {
    throwAuthError(
      error,
      "No se pudo enviar el correo de recuperación. Inténtalo nuevamente.",
    );
  }
}

export async function updatePassword(password: string) {
  assertPasswordPolicy(password);
  const { data, error } = await supabase.auth.updateUser({ password });

  if (error) {
    throwAuthError(
      error,
      "No se pudo actualizar la contraseña. Inténtalo nuevamente.",
    );
  }
  if (!data.user) throw new Error("Supabase no devolvió el usuario actualizado.");
  return data.user;
}