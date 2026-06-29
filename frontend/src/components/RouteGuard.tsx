"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { Satellite } from "lucide-react";

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();

  console.log("RouteGuard render: loading =", loading, "user =", user?.email, "pathname =", pathname);

  useEffect(() => {
    console.log("RouteGuard useEffect: loading =", loading, "user =", user?.email, "pathname =", pathname);
    if (loading) return;

    const isAuthPage = pathname?.startsWith("/auth");
    const isLanding = pathname === "/";

    if (!user && !isAuthPage && !isLanding) {
      router.push("/auth/login");
    } else if (user) {
      if (pathname === "/auth/login") {
        router.push("/auth/initializing");
      } else if (pathname === "/auth/signup") {
        const registrationCompleted = typeof window !== "undefined" && window.localStorage.getItem("bct_registration_completed") === "true";
        if (registrationCompleted) {
          router.push("/auth/initializing");
        }
      }
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-[#020617] flex flex-col items-center justify-center">
        <div className="absolute inset-0 bg-radar-grid bg-[size:44px_44px] opacity-10 pointer-events-none" />
        
        <div className="relative w-36 h-36 mb-10 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-dashed border-brand-blue/30 animate-slow-orbit" />
          <div className="absolute inset-2.5 rounded-full border border-brand-highlight/20 hud-pulse-glow" />
          <Satellite className="w-10 h-10 text-brand-blue animate-pulse" />
        </div>

        <div className="text-center font-mono space-y-4 relative z-10 px-6">
          <h2 className="font-orbitron text-2xl md:text-3xl font-bold tracking-[0.25em] text-white glow-space-blue uppercase">
            Bharat Climate Twin
          </h2>
          <div className="h-6 flex items-center justify-center">
            <p className="font-rajdhani text-brand-titanium tracking-[0.18em] text-xs md:text-sm uppercase font-semibold animate-pulse">
              LOADING SESSION...
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isAuthPage = pathname?.startsWith("/auth");
  const isLanding = pathname === "/";

  // Hide the content of protected routes while redirecting
  if (!user && !isAuthPage && !isLanding) {
    return null;
  }

  return <>{children}</>;
}
