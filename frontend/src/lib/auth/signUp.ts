import { supabase } from "../supabase";

export async function signUp(email: string, password: string, metadata?: Record<string, any>) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: metadata?.full_name,
        role: metadata?.role,
      },
    },
  });

  if (error) {
    return { data, error };
  }

  const user = data.user;
  if (user) {
    const { data: existingProfile, error: checkError } = await supabase
      .from("Profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (checkError) {
      console.error("Failed to fetch profile during signup check:", checkError);
    }

    if (!existingProfile) {
      const { error: insertError } = await supabase
        .from("Profiles")
        .insert({
          id: user.id,
          username: metadata?.full_name || "",
          phone_number: metadata?.phone || "",
        });

      if (insertError) {
        if (insertError.code === "23505") {
          console.warn("Profile already exists, skipping insert.");
        } else {
          console.error("Failed to create profile row:", insertError);
          return { data: null, error: insertError };
        }
      }
    }
  }

  return { data, error: null };
}
