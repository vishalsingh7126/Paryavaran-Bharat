"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { AUTH_PROVIDER_TYPE, authService } from "@/lib/auth/authService";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signUp: (email: string, password: string, metadata?: any) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<{ error: any }>;
  updateProfile: (metadata: { full_name?: string; role?: string; organization?: string; phone?: string }) => Promise<{ data: any; error: any }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  console.log("AuthProvider render: loading =", loading, "user =", user?.email);

  useEffect(() => {
    console.log("AuthProvider useEffect started. AUTH_PROVIDER_TYPE =", AUTH_PROVIDER_TYPE);
    if (AUTH_PROVIDER_TYPE === "supabase") {
      const timer = setTimeout(() => {
        console.warn("Safety timeout triggered: forcing auth loading state to false.");
        setLoading(false);
      }, 2000);

      try {
        // Check active session
        console.log("AuthProvider: fetching initial session...");
        supabase.auth.getSession()
          .then(({ data: { session } }) => {
            console.log("AuthProvider: getSession resolved, session =", session ? "present" : "null");
            setSession(session);
            setUser(session?.user ?? null);
          })
          .catch((err) => {
            console.error("Error fetching initial session:", err);
          })
          .finally(() => {
            console.log("AuthProvider: getSession finally block");
            setLoading(false);
            clearTimeout(timer);
          });

        // Listen for auth changes
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          console.log("AuthProvider: onAuthStateChange triggered, event =", event, "session =", session ? "present" : "null");
          setSession(session);
          setUser(session?.user ?? null);
          setLoading(false);
          clearTimeout(timer);

          if (event === "SIGNED_OUT") {
            if (typeof window !== "undefined") {
              window.localStorage.removeItem("bct_registration_completed");
            }
          }
        });

        return () => {
          clearTimeout(timer);
          if (data?.subscription) {
            data.subscription.unsubscribe();
          }
        };
      } catch (err) {
        console.error("Auth initialization failed:", err);
        setLoading(false);
        clearTimeout(timer);
      }
    } else if (AUTH_PROVIDER_TYPE === "mock") {
      const checkMockAuth = () => {
        const token = typeof window !== "undefined" ? window.localStorage.getItem("bct_mock_auth") : null;
        if (token === "true") {
          setSession({ access_token: "mock-token" } as any);
          setUser({
            id: "mock-user",
            email: "operator@bharatclimatetwin.in",
            user_metadata: {
              full_name: "Dr. Amit Sharma",
              role: "Director (Ops)",
            },
          } as any);
        } else {
          setSession(null);
          setUser(null);
        }
        setLoading(false);
      };

      checkMockAuth();
      // Periodically check local storage for token
      const interval = setInterval(checkMockAuth, 500);
      return () => clearInterval(interval);
    } else {
      // Legacy JWT provider mock implementation
      const checkLegacyAuth = () => {
        const token = typeof window !== "undefined" ? window.localStorage.getItem("bct_token") : null;
        if (token) {
          setSession({ access_token: token } as any);
          setUser({
            id: "legacy-user-id",
            email: "analyst@bharatclimatetwin.in",
            user_metadata: {
              full_name: "Dr. Amit Sharma",
              role: "Director (Ops)",
            },
          } as any);
        } else {
          setSession(null);
          setUser(null);
        }
        setLoading(false);
      };

      checkLegacyAuth();
      // Periodically check local storage for token in case layout changes
      const interval = setInterval(checkLegacyAuth, 1000);
      return () => clearInterval(interval);
    }
  }, []);

  const handleSignIn = async (email: string, password: string) => {
    try {
      const result = await authService.login(email, password);
      const sessionObj = await authService.getSession();
      const userObj = await authService.getUser();
      setSession(sessionObj as any);
      setUser(userObj as any);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("bct_registration_completed", "true");
      }
      return { data: result, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const handleSignUp = async (email: string, password: string, metadata?: any) => {
    try {
      const result = await authService.register({
        email,
        password,
        full_name: metadata?.full_name || "",
        role: metadata?.role || "analyst",
        phone: metadata?.phone || "",
      });
      const sessionObj = await authService.getSession();
      const userObj = await authService.getUser();
      setSession(sessionObj as any);
      setUser(userObj as any);
      return { data: result, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const handleSignOut = async () => {
    try {
      await authService.logout();
      setSession(null);
      setUser(null);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("bct_registration_completed");
      }
      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  const handleUpdateProfile = async (metadata: { full_name?: string; role?: string; organization?: string; phone?: string }) => {
    try {
      const { data, error } = await authService.updateUserMetadata(metadata);
      if (error) throw error;
      const userObj = await authService.getUser();
      setUser(userObj as any);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn: handleSignIn, signUp: handleSignUp, signOut: handleSignOut, updateProfile: handleUpdateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
