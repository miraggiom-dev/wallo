import { supabase } from "./supabase";

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data.user;
}

export async function signUp(
  name: string,
  email: string,
  password: string,
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function updateProfile(name: string, email: string) {
  const { data, error } = await supabase.auth.updateUser({
    email,
    data: { name },
  });

  if (error) throw error;
  if (!data.user) throw new Error("Supabase no devolvió el usuario actualizado.");
  return data.user;
}

export async function changePassword(
  email: string,
  currentPassword: string,
  newPassword: string,
) {
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: currentPassword,
  });

  if (signInError) throw signInError;

  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
  if (!data.user) throw new Error("Supabase no devolvió el usuario actualizado.");
  return data.user;
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });

  if (error) throw error;
}

export async function updatePassword(password: string) {
  const { data, error } = await supabase.auth.updateUser({ password });

  if (error) throw error;
  if (!data.user) throw new Error("Supabase no devolvió el usuario actualizado.");
  return data.user;
}