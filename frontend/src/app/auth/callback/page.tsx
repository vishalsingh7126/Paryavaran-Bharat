"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/providers/ToastProvider";
import { Satellite } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        
        // Handle explicit errors in URL parameters from Supabase/Google OAuth
        const errorCode = urlParams.get("error");
        const errorDescription = urlParams.get("error_description");
        if (errorCode || errorDescription) {
          const isCancelled = errorDescription?.toLowerCase().includes("cancel") || errorCode?.toLowerCase().includes("cancel");
          if (isCancelled) {
            toast.error({
              title: "Google Sign-In Cancelled",
              message: "The sign-in process was cancelled."
            });
            throw new Error("Sign-in process was cancelled.");
          } else {
            toast.error({
              title: "Google Authentication Failed",
              message: "Unable to sign in using Google. Please try again."
            });
            throw new Error(errorDescription || "Google authentication failed.");
          }
        }

        // Retrieve/Verify the session established by the client SDK
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        
        let user = session?.user || null;
        if (!user) {
          const { data: { user: fetchedUser }, error: userError } = await supabase.auth.getUser();
          if (userError) throw userError;
          user = fetchedUser;
        }

        if (!user) {
          throw new Error("No active session or user found.");
        }

        // Synchronize profiles table
        const { data: existingProfile, error: profileFetchError } = await supabase
          .from("Profiles")
          .select("id")
          .eq("id", user.id)
          .maybeSingle();

        if (profileFetchError) {
          console.error("Failed to check profile:", profileFetchError);
        }

        if (!existingProfile) {
          // First-time signup with Google: create new profile row
          const fullName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "Google User";
          const { error: insertError } = await supabase
            .from("Profiles")
            .insert({
              id: user.id,
              username: fullName,
              phone_number: "",
            });

          if (insertError) {
            console.error("Failed to create profile row:", insertError);
          }

          toast.success({
            title: "Welcome to Bharat Climate Twin!",
            message: "Your account has been created successfully."
          });
        } else {
          // Returning user: log in successfully
          toast.success({
            title: "Welcome back!",
            message: "Successfully signed in with Google."
          });
        }

        if (typeof window !== "undefined") {
          window.localStorage.setItem("bct_registration_completed", "true");
        }

        router.push("/auth/initializing");
      } catch (err) {
        console.error("Callback handler failed:", err);
        const isNetworkError = err instanceof TypeError && err.message.includes("fetch");
        if (isNetworkError) {
          toast.error({
            title: "Connection Error",
            message: "Unable to reach the authentication server. Please check your internet connection."
          });
          setError("Connection Error");
        } else {
          setError(err instanceof Error ? err.message : "Authentication Failed");
        }
        setTimeout(() => {
          router.push("/auth/login");
        }, 3000);
      }
    };

    handleCallback();
  }, [router, toast]);

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center font-sans relative overflow-hidden">
      <div className="absolute inset-0 bg-radar-grid bg-[size:44px_44px] opacity-10 pointer-events-none" />
      
      <div className="relative w-36 h-36 mb-10 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-dashed border-brand-blue/30 animate-slow-orbit" />
        <div className="absolute inset-2.5 rounded-full border border-brand-highlight/20 hud-pulse-glow" />
        <Satellite className="w-10 h-10 text-brand-blue animate-pulse" />
      </div>

      <div className="text-center font-mono space-y-4 relative z-10 px-6">
        <h2 className="font-orbitron text-2xl md:text-3xl font-bold tracking-[0.25em] text-white glow-space-blue uppercase">
          {error ? "Authentication Error" : "Authenticating"}
        </h2>
        <div className="h-6 flex items-center justify-center">
          <p className="font-rajdhani text-brand-titanium tracking-[0.18em] text-xs md:text-sm uppercase font-semibold animate-pulse">
            {error ? "Redirecting back to login..." : "Finalizing secure Google connection..."}
          </p>
        </div>
      </div>
    </div>
  );
}
