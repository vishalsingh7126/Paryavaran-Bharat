import { supabase } from "../supabase";

export async function signIn(email: string, password: string) {
  return await supabase.auth.signInWithPassword({ email, password });
}
