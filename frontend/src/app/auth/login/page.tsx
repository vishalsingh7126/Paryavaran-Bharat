"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { useAuth } from "@/providers/AuthProvider";
import { InteractiveParticles } from "@/components/InteractiveParticles";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/providers/ToastProvider";

// ─── Framer Motion Variants ──────────────────────────────────────────────────
const containerVariants = {
  hidden: { 
    opacity: 0, 
    scale: 0.98,
    filter: "blur(8px)",
    y: 15
  },
  visible: { 
    opacity: 1, 
    scale: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { 
      duration: 0.8, 
      ease: [0.16, 1, 0.3, 1] as const,
      staggerChildren: 0.08,
      delayChildren: 0.15
    }
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    filter: "blur(8px)",
    y: -15,
    transition: {
      duration: 0.5,
      ease: [0.76, 0, 0.24, 1] as const
    }
  }
};

const leftPanelVariants = {
  hidden: { opacity: 0, x: -30, filter: "blur(6px)" },
  visible: { 
    opacity: 1, 
    x: 0, 
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const, staggerChildren: 0.12 } 
  },
  exit: { 
    opacity: 0, 
    x: -20, 
    filter: "blur(6px)",
    transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

const imageCardVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: { 
    opacity: 1, 
    scale: 1, 
    y: 0, 
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } 
  },
  exit: { 
    opacity: 0, 
    scale: 0.95, 
    y: -10, 
    transition: { duration: 0.4, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

const formPanelVariants = {
  hidden: { opacity: 0, x: 30, filter: "blur(6px)" },
  visible: { 
    opacity: 1, 
    x: 0, 
    filter: "blur(0px)",
    transition: { 
      duration: 0.8, 
      ease: [0.16, 1, 0.3, 1] as const,
      staggerChildren: 0.06,
      delayChildren: 0.1
    } 
  },
  exit: { 
    opacity: 0, 
    x: 20, 
    filter: "blur(6px)",
    transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

const childVariants = {
  hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
  visible: { 
    opacity: 1, 
    y: 0, 
    filter: "blur(0px)",
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const } 
  },
  exit: { 
    opacity: 0, 
    y: -10, 
    filter: "blur(4px)",
    transition: { duration: 0.3, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showAppleMsg, setShowAppleMsg] = useState(false);
  const [exitTarget, setExitTarget] = useState<string | null>(null);

  useEffect(() => {
    if (showAppleMsg) {
      const timer = setTimeout(() => {
        setShowAppleMsg(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [showAppleMsg]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { error: signInError } = await signIn(email, password);
      if (signInError) throw signInError;
      
      if (typeof window !== "undefined") {
        if (rememberMe) {
          window.localStorage.setItem("bct_remember_me", "true");
        }
        window.localStorage.setItem("bct_registration_completed", "true");
      }
      
      setExitTarget("/auth/initializing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
      setLoading(false);
    }
  }

  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);
    try {
      console.log("Initiating Google OAuth...");
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) throw oauthError;
    } catch (err) {
      console.error("Google login initiation failed:", err);
      setGoogleLoading(false);
      
      const isNetworkError = err instanceof TypeError && err.message.includes("fetch");
      if (isNetworkError) {
        toast.error({
          title: "Connection Error",
          message: "Unable to reach the authentication server. Please check your internet connection."
        });
      } else {
        toast.error({
          title: "Google Authentication Failed",
          message: "Unable to sign in using Google. Please try again."
        });
      }
    }
  };

  const handleAppleClick = () => {
    setShowAppleMsg(true);
  };

  const triggerSocialLogin = (provider: string) => {
    toast.info({
      title: "Credential Setup Required",
      message: `${provider} authentication integration (Supabase prepared) is pending live client credentials.`
    });
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError("Please enter your email address first to request a password reset.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/login`,
      });
      if (resetError) throw resetError;
      toast.success({
        title: "Reset Email Dispatched",
        message: `Password reset link has been dispatched to: ${email}`
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to dispatch reset email.");
    } finally {
      setLoading(false);
    }
  };

  const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setExitTarget(href);
  };

  const handleAnimationComplete = (definition: any) => {
    if (definition === "exit" && exitTarget) {
      router.push(exitTarget);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 md:p-8 font-sans relative overflow-hidden">
      {/* Background Radar Grid */}
      <motion.div 
        className="absolute inset-0 bg-radar-grid bg-[size:44px_44px] pointer-events-none" 
        animate={{ opacity: [0.04, 0.08, 0.04] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      
      {/* Cyan Radar Sweeping Effect */}
      <div
        className="absolute left-0 right-0 h-[1px] pointer-events-none opacity-20"
        style={{
          background: "linear-gradient(to right, transparent, rgba(77, 168, 218, 0.3), transparent)",
          animation: "scanLineV 8s linear infinite"
        }}
      />
      
      {/* Atmospheric Soft Cyan Glows */}
      <motion.div 
        className="absolute top-1/4 left-1/4 w-[350px] h-[350px] rounded-full bg-brand-blue/5 blur-[100px] pointer-events-none"
        animate={{ 
          x: [0, 40, -30, 0],
          y: [0, -50, 30, 0],
          scale: [1, 1.1, 0.95, 1]
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <motion.div 
        className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] rounded-full bg-brand-highlight/5 blur-[130px] pointer-events-none"
        animate={{ 
          x: [0, -50, 30, 0],
          y: [0, 40, -40, 0],
          scale: [1, 0.95, 1.05, 1]
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      <InteractiveParticles />

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate={exitTarget ? "exit" : "visible"}
        onAnimationComplete={handleAnimationComplete}
        className="w-full max-w-[1100px] grid grid-cols-1 lg:grid-cols-2 rounded-[32px] overflow-hidden bg-slate-950/40 shadow-[0_0_50px_rgba(77,168,218,0.12)] border border-white/[0.08] relative z-10"
      >
        
        {/* LEFT COLUMN: Visual Panel (Hidden on Mobile) */}
        <motion.div 
          variants={leftPanelVariants}
          className="hidden lg:flex flex-col gap-4 p-5 bg-[#030712]/50 backdrop-blur-md h-full justify-between select-none"
        >
          {/* Upper Image Card */}
          <motion.div 
            variants={imageCardVariants}
            className="relative w-full h-[360px] rounded-[24px] overflow-hidden border border-white/[0.08]"
          >
            <Image
              src="/images/bct_satellite_view.png"
              alt="Bharat Climate Twin satellite digital earth simulation"
              fill
              className="object-cover"
              priority
            />
          </motion.div>

          {/* Lower Image Card with Overlay Text */}
          <motion.div 
            variants={imageCardVariants}
            className="relative w-full h-[220px] rounded-[24px] overflow-hidden border border-white/[0.08] flex items-end"
          >
            <Image
              src="/images/bct_weather_radar.png"
              alt="Bharat Climate Twin meteorology radar dashboard"
              fill
              className="object-cover brightness-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="relative z-10 p-6 w-full">
              <p className="font-sans font-black tracking-wide text-white text-xs md:text-sm lg:text-[14px] leading-[1.3] uppercase text-left">
                AI-POWERED CLIMATE INTELLIGENCE SYSTEM FOR EARTH OBSERVATION AND DISASTER MONITORING. SUPPORTING NATIONAL RESILIENCE AND ADAPTATION PREPAREDNESS.
              </p>
            </div>
          </motion.div>
        </motion.div>

        {/* RIGHT COLUMN: Auth Form Panel */}
        <motion.div 
          variants={formPanelVariants}
          className="flex flex-col justify-center px-6 py-10 md:px-16 md:py-14 bg-[#1B2B3D]/70 backdrop-blur-md text-white border-t lg:border-t-0 lg:border-l border-white/[0.08]"
        >
          <div className="w-full max-w-[420px] mx-auto space-y-6">
            
            {/* Form Headers */}
            <motion.div variants={childVariants} className="space-y-2 text-left">
              <h1 className="font-sans font-black text-3xl md:text-[32px] leading-[1.1] uppercase text-white tracking-tight glow-blue">
                SECURE ACCESS TO THE<br />
                NATIONAL CLIMATE OPERATIONS CENTER
              </h1>
              <p className="text-brand-titanium/80 text-xs md:text-[13px] leading-relaxed">
                Access the Bharat Climate Twin Operations Center to monitor climate risks, analyze environmental intelligence, and manage AI-powered disaster resilience across India.
              </p>
            </motion.div>

            {/* Credential Form */}
            <form onSubmit={onSubmit} className="space-y-4">
              
              {/* Email Input */}
              <motion.div variants={childVariants} className="space-y-1.5 text-left">
                <label htmlFor="email" className="text-xs font-bold text-brand-titanium tracking-wide">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-white/[0.08] bg-slate-950/60 text-sm text-white placeholder-brand-titanium/40 focus:outline-none focus:ring-2 focus:ring-brand-blue transition-colors"
                  required
                />
              </motion.div>

              {/* Password Input */}
              <motion.div variants={childVariants} className="space-y-1.5 text-left">
                <label htmlFor="password" className="text-xs font-bold text-brand-titanium tracking-wide">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="**********"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 pl-3 pr-10 rounded-lg border border-white/[0.08] bg-slate-950/60 text-sm text-white placeholder-brand-titanium/40 focus:outline-none focus:ring-2 focus:ring-brand-blue transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-brand-titanium/60 hover:text-brand-blue transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </motion.div>

              {/* Auxiliary links & remember me */}
              <motion.div variants={childVariants} className="space-y-3 pt-1 text-xs">
                <div className="text-left">
                  <span className="text-brand-titanium/70">New to Bharat Climate Twin? </span>
                  <Link 
                    href="/auth/signup" 
                    onClick={(e) => handleNavigate(e, "/auth/signup")}
                    className="text-brand-blue font-extrabold underline hover:text-brand-highlight transition-colors"
                  >
                    Create an Account
                  </Link>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-brand-titanium/80 cursor-pointer font-medium select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-white/10 bg-slate-950/60 text-brand-blue focus:ring-brand-blue focus:ring-offset-slate-900 h-4 w-4"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-brand-blue font-extrabold underline hover:text-brand-highlight transition-colors cursor-pointer bg-transparent border-0 p-0 inline font-sans text-xs text-left"
                  >
                    Forgot your password?
                  </button>
                </div>
              </motion.div>

              {error ? (
                <motion.p variants={childVariants} className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-600 border border-rose-500/20 text-left font-medium">
                  {error}
                </motion.p>
              ) : null}

              {/* Login Button */}
              <motion.button
                variants={childVariants}
                whileHover={!loading ? { scale: 1.02, y: -2, boxShadow: "0 8px 25px rgba(77,168,218,0.35)", backgroundColor: "#3B8EBF" } : undefined}
                whileTap={!loading ? { scale: 0.98, y: 0 } : undefined}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-lg bg-brand-blue text-white text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:ring-offset-2 focus:ring-offset-slate-950 cursor-pointer flex items-center justify-center shadow-[0_4px_14px_0_rgba(77,168,218,0.2)] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 mr-2 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing in...
                  </>
                ) : (
                  "Login - Continue to Operations Center"
                )}
              </motion.button>
            </form>

            {/* Social Authentication divider */}
            <motion.div variants={childVariants} className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-white/[0.08]"></div>
              <span className="flex-shrink mx-4 text-brand-titanium/50 text-xs font-semibold">Or</span>
              <div className="flex-grow border-t border-white/[0.08]"></div>
            </motion.div>

            {/* Social Logins */}
             <div className="space-y-2.5">
              {/* Google Button */}
              <motion.button
                variants={childVariants}
                whileHover={!googleLoading ? { scale: 1.02, y: -2, border: "1px solid rgba(77, 168, 218, 0.3)", backgroundColor: "rgba(30, 41, 59, 0.6)", boxShadow: "0 6px 20px rgba(77, 168, 218, 0.12)" } : undefined}
                whileTap={!googleLoading ? { scale: 0.98, y: 0 } : undefined}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                disabled={googleLoading}
                onClick={handleGoogleSignIn}
                className="w-full h-11 rounded-lg border border-white/[0.08] bg-slate-900/40 text-xs font-bold text-white transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/40 focus:ring-offset-2 focus:ring-offset-slate-950 cursor-pointer flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                {googleLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 mr-2 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Connecting...
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114A5.76 5.76 0 0 1 8.2 12.76a5.76 5.76 0 0 1 5.79-5.76c1.554 0 2.96.618 4.004 1.625l3.203-3.2A10.2 10.2 0 0 0 13.99 2 10.24 10.24 0 0 0 3.76 12.24a10.24 10.24 0 0 0 10.23 10.24c5.8 0 10.22-4.08 10.22-10.24 0-.693-.082-1.359-.224-1.955H12.24z"/>
                    </svg>
                    Sign in with Google
                  </>
                )}
              </motion.button>

              {/* Apple Button */}
              <motion.button
                variants={childVariants}
                whileHover={{ scale: 1.02, y: -2, border: "1px solid rgba(77, 168, 218, 0.3)", backgroundColor: "rgba(30, 41, 59, 0.6)", boxShadow: "0 6px 20px rgba(77, 168, 218, 0.12)" }}
                whileTap={{ scale: 0.98, y: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                onClick={handleAppleClick}
                className="w-full h-11 rounded-lg border border-white/[0.08] bg-slate-900/40 text-xs font-bold text-white transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/40 focus:ring-offset-2 focus:ring-offset-slate-950 cursor-pointer flex items-center justify-center"
              >
                <svg className="h-4 w-4 mr-2 fill-current" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.18.67-2.90 1.49-.62.70-1.16 1.84-1.02 2.96 1.12.09 2.27-.58 2.93-1.39z"/>
                </svg>
                Sign in with Apple
              </motion.button>

              <AnimatePresence>
                {showAppleMsg && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: "auto", marginTop: 8 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden w-full"
                  >
                    <div className="flex gap-2.5 p-3 rounded-lg bg-slate-900/60 border border-white/[0.08] border-l-2 border-l-brand-blue text-left select-none">
                      <AlertCircle className="h-4 w-4 text-brand-blue shrink-0 mt-0.5" />
                      <p className="text-[13px] leading-relaxed text-brand-titanium">
                        Apple Sign-In is not available yet. We're working to bring secure Apple authentication to Bharat Climate Twin soon.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Copyright Notice */}
            <div className="text-center text-[10px] text-brand-titanium/40 pt-4">
              © 2026 Bharat Climate Twin. All rights reserved.
            </div>

          </div>
        </motion.div>

      </motion.div>
    </div>
  );
}
