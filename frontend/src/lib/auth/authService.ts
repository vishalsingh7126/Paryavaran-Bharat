import { api, setToken, clearToken } from "../api";
import { signIn } from "./signIn";
import { signUp } from "./signUp";
import { signOut } from "./signOut";
import { getSession } from "./getSession";
import { getUser } from "./getUser";
import { supabase } from "../supabase";

/**
 * Configure the active authentication provider.
 * 'legacy'   => custom backend JWT (via /auth/login /auth/register)
 * 'supabase' => Supabase Authentication
 * 'mock'     => LocalStorage-based client-side mock flow (no APIs)
 */
export const AUTH_PROVIDER_TYPE = "supabase" as "legacy" | "supabase" | "mock";

export const authService = {
  login: async (email: string, password: string) => {
    if (AUTH_PROVIDER_TYPE === "mock") {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("bct_mock_auth", "true");
      }
      return { user: { email } };
    } else if (AUTH_PROVIDER_TYPE === "supabase") {
      const { data, error } = await signIn(email, password);
      if (error) throw error;
      return data;
    } else {
      const response = await api.login(email, password);
      setToken(response.access_token);
      return response;
    }
  },

  register: async (payload: { email: string; full_name: string; password: string; role: string; phone?: string }) => {
    if (AUTH_PROVIDER_TYPE === "mock") {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("bct_mock_auth", "true");
        // Store full metadata including phone in local storage
        const stored = window.localStorage.getItem("bct_mock_user_metadata");
        const parsed = stored ? JSON.parse(stored) : {};
        const updated = {
          ...parsed,
          full_name: payload.full_name,
          role: payload.role,
          phone: payload.phone || "",
        };
        window.localStorage.setItem("bct_mock_user_metadata", JSON.stringify(updated));
      }
      return { user: { email: payload.email, user_metadata: { full_name: payload.full_name, role: payload.role, phone: payload.phone } } };
    } else if (AUTH_PROVIDER_TYPE === "supabase") {
      const { data, error } = await signUp(payload.email, payload.password, {
        full_name: payload.full_name,
        role: payload.role,
        phone: payload.phone,
      });
      if (error) throw error;
      return data;
    } else {
      const response = await api.register(payload);
      setToken(response.access_token);
      return response;
    }
  },

  logout: async () => {
    if (AUTH_PROVIDER_TYPE === "mock") {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("bct_mock_auth");
      }
    } else if (AUTH_PROVIDER_TYPE === "supabase") {
      const { error } = await signOut();
      if (error) throw error;
    } else {
      clearToken();
    }
  },

  getSession: async () => {
    if (AUTH_PROVIDER_TYPE === "mock") {
      const token = typeof window !== "undefined" ? window.localStorage.getItem("bct_mock_auth") : null;
      return token === "true" ? { access_token: "mock-token" } : null;
    } else if (AUTH_PROVIDER_TYPE === "supabase") {
      return await getSession();
    } else {
      const token = typeof window !== "undefined" ? window.localStorage.getItem("bct_token") : null;
      return token ? { access_token: token } : null;
    }
  },

  getUser: async () => {
    if (AUTH_PROVIDER_TYPE === "mock") {
      const token = typeof window !== "undefined" ? window.localStorage.getItem("bct_mock_auth") : null;
      if (token !== "true") return null;
      
      let localMeta = {};
      if (typeof window !== "undefined") {
        const stored = window.localStorage.getItem("bct_mock_user_metadata");
        if (stored) {
          try {
            localMeta = JSON.parse(stored);
          } catch (_) {}
        }
      }

      return {
        id: "mock-user",
        email: "operator@bharatclimatetwin.in",
        user_metadata: {
          full_name: "Dr. Amit Sharma",
          role: "Director (Ops)",
          organization: "ISRO / National Climate Center",
          ...localMeta
        },
      } as any;
    } else if (AUTH_PROVIDER_TYPE === "supabase") {
      return await getUser();
    } else {
      const token = typeof window !== "undefined" ? window.localStorage.getItem("bct_token") : null;
      if (!token) return null;
      return {
        id: "legacy-user-id",
        email: "analyst@bharatclimatetwin.in",
        user_metadata: {
          full_name: "Dr. Amit Sharma",
          role: "Director (Ops)",
        },
      } as any;
    }
  },

  updateUserMetadata: async (metadata: { full_name?: string; role?: string; organization?: string; phone?: string }) => {
    if (AUTH_PROVIDER_TYPE === "mock") {
      if (typeof window !== "undefined") {
        const existing = window.localStorage.getItem("bct_mock_user_metadata");
        const parsed = existing ? JSON.parse(existing) : {};
        const updated = { ...parsed, ...metadata };
        window.localStorage.setItem("bct_mock_user_metadata", JSON.stringify(updated));
      }
      return { data: { user: { user_metadata: metadata } }, error: null };
    } else if (AUTH_PROVIDER_TYPE === "supabase") {
      const { data, error } = await supabase.auth.updateUser({ data: metadata });
      if (error) throw error;
      return { data, error: null };
    } else {
      return { data: null, error: new Error("Profile updates are not supported in legacy token mode.") };
    }
  },
};
