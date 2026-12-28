
import { supabase } from "./supabase";

// 1. Admin Login
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  return data;
}

// 2. Get Admin Profile
export async function getUserProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) throw error;

  return data;
}

// 3. Listen for Authentication Changes
export function onAuthChange(callback) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    queueMicrotask(() => {
      callback(session?.user ?? null, event);
    });
  });

  return () => subscription.unsubscribe();
}

// 4. Admin Logout
export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}
