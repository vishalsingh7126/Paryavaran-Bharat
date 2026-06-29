"use client";

import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";

import { useAuth } from "@/providers/AuthProvider";
import { InteractiveParticles } from "@/components/InteractiveParticles";
import { GlassModal } from "@/components/GlassModal";
import { supabase } from "@/lib/supabase";
import { AUTH_PROVIDER_TYPE } from "@/lib/auth/authService";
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
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const, delayChildren: 0.2 } 
  },
  exit: { 
    opacity: 0, 
    x: -20, 
    filter: "blur(6px)",
    transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

const imageCardVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { 
    opacity: 1, 
    scale: 1, 
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const } 
  },
  exit: { 
    opacity: 0, 
    scale: 0.95, 
    transition: { duration: 0.4, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

const overlayCardVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 20 },
  visible: { 
    opacity: 1, 
    scale: 1, 
    y: 0, 
    transition: { 
      duration: 0.6, 
      ease: [0.16, 1, 0.3, 1] as const,
      staggerChildren: 0.08,
      delayChildren: 0.15
    } 
  },
  exit: { 
    opacity: 0, 
    scale: 0.96, 
    y: -15, 
    transition: { duration: 0.4, ease: [0.76, 0, 0.24, 1] as const } 
  }
};

const featureVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const } 
  },
  exit: { 
    opacity: 0, 
    y: -10, 
    transition: { duration: 0.3, ease: [0.76, 0, 0.24, 1] as const } 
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

export default function RegisterPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { toast } = useToast();
  
  // Fields state
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [exitTarget, setExitTarget] = useState<string | null>(null);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  // OTP Verification state
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [emailLocked, setEmailLocked] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const handleSendOTP = async () => {
    console.log("Sending OTP:", email);
    setError("");

    if (!email || !email.trim()) {
      setError("Email address is required.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setVerifyLoading(true);

    try {
      const { data, error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
        },
      });

      console.log("Supabase data:", data);
      console.log("Supabase error:", otpError);

      if (otpError) {
        setError("Unable to send verification code. Please try again.");
        toast.error({
          title: "Unable to Send Verification Code",
          message: "Something went wrong while sending the verification code. Please try again in a moment."
        });
        return;
      }

      setOtpSent(true);
      setEmailLocked(true);
      setResendTimer(60);
      toast.success({
        title: "Verification Code Sent",
        message: "We've sent a 6-digit verification code to your email address. Please check your inbox (and spam folder if necessary)."
      });
    } catch (err) {
      console.error(err);
      setError("Unable to send verification code. Please try again.");
      toast.error({
        title: "Unable to Send Verification Code",
        message: "Something went wrong while sending the verification code. Please try again in a moment."
      });
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    const otpCode = otp.join("");
    if (otpCode.length !== 6) {
      setError("Please enter a 6-digit OTP.");
      return;
    }
    setOtpLoading(true);
    setError("");
    try {
      console.log("Verifying OTP:", otpCode, "for email:", email);
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otpCode,
        type: "email",
      });

      console.log("Verify OTP response data:", data);
      console.log("Verify OTP response error:", verifyError);

      if (verifyError) {
        setError("Incorrect OTP. Please try again.");
        toast.error({
          title: "Invalid Verification Code",
          message: "The verification code you entered is incorrect or has expired. Please try again."
        });
        return;
      }

      setOtpVerified(true);
      toast.success({
        title: "Email Verified",
        message: "Your email has been verified successfully. You can now complete the remaining registration details."
      });
    } catch (err) {
      console.error(err);
      setError("Incorrect OTP. Please try again.");
      toast.error({
        title: "Invalid Verification Code",
        message: "The verification code you entered is incorrect or has expired. Please try again."
      });
    } finally {
      setOtpLoading(false);
    }
  };

  const handleChangeEmail = () => {
    setOtpSent(false);
    setOtp(["", "", "", "", "", ""]);
    setOtpVerified(false);
    setEmailLocked(false);
    setResendTimer(0);
    setError("");
  };

  const handleOtpChange = (value: string, index: number) => {
    const val = value.replace(/[^0-9]/g, "");
    if (!val) {
      const newOtp = [...otp];
      newOtp[index] = "";
      setOtp(newOtp);
      return;
    }
    const char = val.substring(val.length - 1);
    const newOtp = [...otp];
    newOtp[index] = char;
    setOtp(newOtp);
    if (index < 5 && char) {
      setTimeout(() => {
        const nextInput = document.getElementById(`otp-input-${index + 1}`) as HTMLInputElement | null;
        if (nextInput) nextInput.focus();
      }, 0);
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const newOtp = [...otp];
      if (otp[index]) {
        newOtp[index] = "";
        setOtp(newOtp);
      } else if (index > 0) {
        newOtp[index - 1] = "";
        setOtp(newOtp);
        setTimeout(() => {
          const prevInput = document.getElementById(`otp-input-${index - 1}`) as HTMLInputElement | null;
          if (prevInput) prevInput.focus();
        }, 0);
      }
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/[^0-9]/g, "").substring(0, 6);
    if (pastedData.length > 0) {
      const newOtp = [...otp];
      for (let i = 0; i < Math.min(pastedData.length, 6); i++) {
        newOtp[i] = pastedData[i];
      }
      setOtp(newOtp);
      const focusIndex = Math.min(pastedData.length, 5);
      setTimeout(() => {
        const focusInput = document.getElementById(`otp-input-${focusIndex}`) as HTMLInputElement | null;
        if (focusInput) focusInput.focus();
      }, 0);
    }
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    if (!otpVerified) {
      setError("Please verify your email before creating an account.");
      toast.warning({
        title: "Email Verification Required",
        message: "Please verify your email address before creating your account."
      });
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    if (phone.trim() && !/^\+?[0-9\s\-()]{7,20}$/.test(phone)) {
      setError("Please enter a valid phone number (e.g., +91 98765 43210)");
      setLoading(false);
      return;
    }

    try {
      console.log("Starting BCT Operator Registration for email:", email);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Verification session not found. Please verify your email again.");
      }

      // Update password and user metadata
      const { data: updateData, error: updateError } = await supabase.auth.updateUser({
        password: password,
        data: {
          full_name: username,
          role: "analyst",
        }
      });
      if (updateError) throw updateError;

      const user = updateData.user;
      if (!user) throw new Error("Operator profile session is missing.");

      // Insert profile row into Profiles table
      const { error: insertError } = await supabase
        .from("Profiles")
        .insert({
          id: user.id,
          username: username,
          phone_number: phone,
        });

      if (insertError) {
        if (insertError.code === "23505") {
          console.warn("Profile already exists, skipping insert.");
        } else {
          console.error("Failed to create profile row:", insertError);
          throw insertError;
        }
      }

      if (typeof window !== "undefined") {
        window.localStorage.setItem("bct_registration_completed", "true");
      }

      toast.success({
        title: "Account Created",
        message: "Welcome to Bharat Climate Twin. Your account has been created successfully."
      });

      setExitTarget("/auth/initializing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register operator profile.");
      setLoading(false);
    }
  }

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
          className="hidden lg:block relative p-5 bg-[#030712]/50 backdrop-blur-md h-full select-none"
        >
          <motion.div 
            variants={imageCardVariants}
            className="relative w-full h-[620px] rounded-[24px] overflow-hidden border border-white/[0.08] flex items-end"
          >
            <Image
              src="/images/bct_earth_observation.png"
              alt="Bharat Climate Twin earth observation dashboard"
              fill
              className="object-cover brightness-[0.85]"
              priority
            />
            {/* Dark gradient base */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            
            {/* Info Translucent Card */}
            <motion.div 
              variants={overlayCardVariants}
              className="relative z-10 m-6 p-6 rounded-2xl bg-black/60 backdrop-blur-md border border-white/[0.08] w-[calc(100%-3rem)] text-left space-y-4"
            >
              
              {/* Feature 1 */}
              <motion.div variants={featureVariants} className="space-y-1">
                <h3 className="font-sans font-black tracking-wide text-white text-[12px] uppercase">
                  AI CLIMATE ANALYTICS:
                </h3>
                <p className="text-slate-300 text-[10.5px] leading-relaxed">
                  Access advanced machine learning models for weather forecasting and risk prediction.
                </p>
              </motion.div>

              {/* Feature 2 */}
              <motion.div variants={featureVariants} className="space-y-1">
                <h3 className="font-sans font-black tracking-wide text-white text-[12px] uppercase">
                  DIGITAL TWIN MONITORING:
                </h3>
                <p className="text-slate-300 text-[10.5px] leading-relaxed">
                  Simulate climate scenarios with real-time telemetry from multiple sensors.
                </p>
              </motion.div>

              {/* Feature 3 */}
              <motion.div variants={featureVariants} className="space-y-1">
                <h3 className="font-sans font-black tracking-wide text-white text-[12px] uppercase">
                  SATELLITE INTELLIGENCE:
                </h3>
                <p className="text-slate-300 text-[10.5px] leading-relaxed">
                  Ingest and process earth observation imagery from active satellite networks.
                </p>
              </motion.div>

              {/* Feature 4 */}
              <motion.div variants={featureVariants} className="space-y-1">
                <h3 className="font-sans font-black tracking-wide text-white text-[12px] uppercase">
                  RISK ASSESSMENT & COPILOT:
                </h3>
                <p className="text-slate-300 text-[10.5px] leading-relaxed">
                  Get automated alerts and AI-guided strategies for disaster response.
                </p>
              </motion.div>

            </motion.div>
          </motion.div>
        </motion.div>

        {/* RIGHT COLUMN: Auth Form Panel */}
        <motion.div 
          variants={formPanelVariants}
          className="flex flex-col justify-center px-6 py-10 md:px-16 md:py-14 bg-[#1B2B3D]/70 backdrop-blur-md text-white border-t lg:border-t-0 lg:border-l border-white/[0.08]"
        >
          <div className="w-full max-w-[420px] mx-auto space-y-6">
            
            {/* Headers */}
            <motion.div variants={childVariants} className="space-y-2 text-left">
              <h1 className="font-sans font-black text-3xl md:text-[32px] leading-[1.1] uppercase text-white tracking-tight glow-blue">
                CREATE YOUR CLIMATE<br />
                OPERATIONS ACCOUNT
              </h1>
              <p className="text-brand-titanium/80 text-xs md:text-[13px] leading-relaxed">
                Initialize your profile to gain secure access to the Bharat Climate Twin platform. Manage simulation nodes, analyze environmental datasets, and deploy resilience models.
              </p>
            </motion.div>

            {/* Registration Form */}
            <form onSubmit={onSubmit} className="space-y-4">
              
              {/* Username Input */}
              <motion.div variants={childVariants} className="space-y-1.5 text-left">
                <label htmlFor="username" className="text-xs font-bold text-brand-titanium tracking-wide">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-white/[0.08] bg-slate-950/60 text-sm text-white placeholder-brand-titanium/40 focus:outline-none focus:ring-2 focus:ring-brand-blue transition-colors"
                  required
                />
              </motion.div>

              {/* Email Input */}
              <motion.div variants={childVariants} className="space-y-1.5 text-left">
                <label htmlFor="email" className="text-xs font-bold text-brand-titanium tracking-wide">
                  Email
                </label>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    placeholder="Enter email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={emailLocked}
                    className={`w-full h-11 pl-3 pr-24 rounded-lg border border-white/[0.08] bg-slate-950/60 text-sm text-white placeholder-brand-titanium/40 focus:outline-none focus:ring-2 focus:ring-brand-blue transition-colors ${
                      emailLocked ? "text-brand-titanium/50 bg-slate-900/40 cursor-not-allowed" : ""
                    }`}
                    required
                  />
                  <div className="absolute right-1.5 top-1.5 flex items-center gap-1.5">
                    {emailLocked && !otpVerified && (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05, backgroundColor: "rgba(255, 255, 255, 0.1)" }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleChangeEmail}
                        className="h-8 px-2.5 rounded-md text-[10px] font-bold text-brand-titanium hover:text-white bg-white/5 border border-white/10 transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/30 cursor-pointer"
                      >
                        Change
                      </motion.button>
                    )}
                    {otpVerified ? (
                      <button
                        type="button"
                        disabled
                        className="h-8 px-3 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 cursor-not-allowed"
                      >
                        ✔ Verified
                      </button>
                    ) : (
                      <motion.button
                        type="button"
                        whileHover={!(verifyLoading || otpVerified) ? { scale: 1.03, y: -1, backgroundColor: "#3B8EBF" } : undefined}
                        whileTap={!(verifyLoading || otpVerified) ? { scale: 0.97, y: 0 } : undefined}
                        transition={{ type: "spring", stiffness: 500, damping: 15 }}
                        disabled={verifyLoading || otpVerified}
                        onClick={handleSendOTP}
                        className="h-8 px-3 rounded-md text-xs font-bold bg-brand-blue text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:ring-offset-2 focus:ring-offset-slate-950 transition-all flex items-center justify-center cursor-pointer shadow-[0_2px_8px_rgba(77,168,218,0.15)] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                      >
                        {verifyLoading ? (
                          <>
                            <svg className="animate-spin h-3.5 w-3.5 mr-1 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Sending...
                          </>
                        ) : (
                          "Verify"
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* OTP Input Component */}
              {otpSent && !otpVerified && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-2 text-left pt-1"
                >
                  <label className="text-xs font-bold text-brand-titanium tracking-wide block">
                    Enter 6-Digit OTP
                  </label>
                  <div className="flex gap-2 justify-between">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-input-${idx}`}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(e.target.value, idx)}
                        onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                        onPaste={idx === 0 ? handleOtpPaste : undefined}
                        className="w-11 h-12 rounded-lg border border-white/[0.08] bg-slate-950/60 text-center text-lg font-bold text-white focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all"
                        required
                      />
                    ))}
                  </div>

                  {/* Resend and timer options */}
                  <div className="flex justify-between items-center text-xs pt-1">
                    <span className="text-brand-titanium/60">
                      Didn't receive OTP?
                    </span>
                    {resendTimer > 0 ? (
                      <span className="text-brand-titanium/50 font-medium">
                        Resend OTP in {resendTimer}s
                      </span>
                    ) : (
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSendOTP}
                        className="text-brand-blue font-bold hover:text-brand-highlight transition-colors cursor-pointer bg-transparent border-none p-0 inline font-sans focus:outline-none focus:underline"
                      >
                        Resend OTP
                      </motion.button>
                    )}
                  </div>

                  {/* Verify OTP Button */}
                  <motion.button
                    type="button"
                    whileHover={!(otpLoading || otp.some(d => !d)) ? { scale: 1.02, y: -2, boxShadow: "0 8px 25px rgba(77,168,218,0.3)", backgroundColor: "#3B8EBF" } : undefined}
                    whileTap={!(otpLoading || otp.some(d => !d)) ? { scale: 0.98, y: 0 } : undefined}
                    transition={{ type: "spring", stiffness: 400, damping: 15 }}
                    disabled={otpLoading || otp.some(d => !d)}
                    onClick={handleVerifyOTP}
                    className="w-full h-10 mt-1 rounded-lg bg-brand-blue text-white text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:ring-offset-2 focus:ring-offset-slate-950 flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
                  >
                    {otpLoading ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5 mr-1.5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Verifying...
                      </>
                    ) : (
                      "Verify OTP"
                    )}
                  </motion.button>
                </motion.div>
              )}

              {/* Phone Number Input */}
              <motion.div variants={childVariants} className="space-y-1.5 text-left">
                <label htmlFor="phone" className="text-xs font-bold text-brand-titanium tracking-wide">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="Enter phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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

              {/* Confirm Password Input */}
              <motion.div variants={childVariants} className="space-y-1.5 text-left">
                <label htmlFor="confirmPassword" className="text-xs font-bold text-brand-titanium tracking-wide">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="**********"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-11 pl-3 pr-10 rounded-lg border border-white/[0.08] bg-slate-950/60 text-sm text-white placeholder-brand-titanium/40 focus:outline-none focus:ring-2 focus:ring-brand-blue transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3.5 text-brand-titanium/60 hover:text-brand-blue transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </motion.div>

              {/* Agreements Text */}
              <motion.div variants={childVariants} className="text-left text-xs text-brand-titanium/70 leading-relaxed pt-1">
                By creating an account, you agree to our{" "}
                <button
                  type="button"
                  onClick={() => setIsTermsOpen(true)}
                  className="text-brand-blue font-extrabold underline hover:text-brand-highlight transition-colors cursor-pointer bg-transparent border-0 p-0 inline font-sans text-xs"
                >
                  Terms of Service
                </button>{" "}
                and{" "}
                <button
                  type="button"
                  onClick={() => setIsPrivacyOpen(true)}
                  className="text-brand-blue font-extrabold underline hover:text-brand-highlight transition-colors cursor-pointer bg-transparent border-0 p-0 inline font-sans text-xs"
                >
                  Privacy Policy
                </button>
                .
              </motion.div>

              {error ? (
                <motion.p variants={childVariants} className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-600 border border-rose-500/20 text-left font-medium">
                  {error}
                </motion.p>
              ) : null}

              {/* Register Button */}
              <motion.button
                variants={childVariants}
                whileHover={!(loading || !otpVerified || !username || !phone || !password || !confirmPassword || password !== confirmPassword) ? { scale: 1.02, y: -2, boxShadow: "0 8px 25px rgba(77,168,218,0.35)", backgroundColor: "#3B8EBF" } : undefined}
                whileTap={!(loading || !otpVerified || !username || !phone || !password || !confirmPassword || password !== confirmPassword) ? { scale: 0.98, y: 0 } : undefined}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                type="submit"
                disabled={loading || !otpVerified || !username || !phone || !password || !confirmPassword || password !== confirmPassword}
                className="w-full h-11 rounded-lg bg-brand-blue text-white text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-brand-blue/50 focus:ring-offset-2 focus:ring-offset-slate-950 cursor-pointer flex items-center justify-center shadow-[0_4px_14px_0_rgba(77,168,218,0.2)] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 mr-2 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Registering profile...
                  </>
                ) : (
                  "Register - Create Secure Account"
                )}
              </motion.button>

              {/* Sign In backlink */}
              <motion.div variants={childVariants} className="text-center text-xs text-brand-titanium/70 pt-2">
                Already have an account?{" "}
                <Link 
                  href="/auth/login" 
                  onClick={(e) => handleNavigate(e, "/auth/login")}
                  className="text-brand-blue font-extrabold underline hover:text-brand-highlight transition-colors"
                >
                  Sign In
                </Link>
              </motion.div>

            </form>

            {/* Copyright Notice */}
            <div className="text-center text-[10px] text-brand-titanium/40 pt-4">
              © 2026 Bharat Climate Twin. All rights reserved.
            </div>

          </div>
        </motion.div>

      </motion.div>

      {/* Terms of Service Modal */}
      <GlassModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        title="Terms of Service"
        subtitle="Bharat Climate Twin Platform Agreement"
      >
        <div className="space-y-4 font-sans text-xs leading-relaxed text-slate-300">
          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">1. Acceptance of Terms</h3>
            <p>
              By accessing, registering for, or using the Bharat Climate Twin (BCT) National Operations Center platform, you acknowledge that you have read, understood, and agree to be bound by this Agreement. If you are accessing the platform on behalf of a government agency, research institute, or municipal authority, you represent that you have the appropriate clearance and authority to bind that entity.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">2. Secure Platform Access & Credentials</h3>
            <p>
              Access is restricted strictly to authorized climate operators, disaster management analysts, and credentialed scientific personnel. You are solely responsible for maintaining the confidentiality of your authentication credentials, session tokens, and keys. Any breach or unauthorized deployment of your credentials must be reported immediately to the System Administrator.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">3. Climate Analytics & Model Outputs</h3>
            <p>
              The platform provides advanced machine learning predictive models, historical climate anomaly structures, and real-time radar mapping. You are granted a limited, non-exclusive, non-transferable license to query, analyze, and run simulations for public safety, resource planning, and authorized disaster response activities. Commercial resale or redistribution of analytical models is strictly prohibited.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">4. Digital Twin Simulations & Sandboxed Nodes</h3>
            <p>
              Simulation nodes represent sandbox models of regional water basins, agricultural clusters, and coastal zones. Operators must not attempt to bypass sandbox restraints, run denial-of-service stress tests on simulation microservices, or inject unverified third-party scripts that could compromise the integrity of the cluster.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">5. AI Copilot Advisory Status</h3>
            <p>
              The BCT AI Copilot serves as an advisory decision-support system. It generates probabilistic risk mitigations based on current environmental feeds. Operators are explicitly reminded that the final operational directives, disaster evacuation triggers, and administrative decisions remain the sole responsibility of human agency personnel.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">6. Responsible Use of Environmental Intelligence</h3>
            <p>
              Environmental intelligence, hazard forecasts, and vulnerability indices generated by the platform are sensitive. Operators must disseminate this intelligence in strict compliance with national protocols (such as NDMA or IMD communication frameworks) to prevent public misinformation, panic, or uncoordinated responses.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">7. Input Telemetry & Data Contributions</h3>
            <p>
              When contributing local sensor streams, drone telemetry, or municipal weather datasets to BCT, you warrant that such data is accurate, verified, and free from malicious payloads. You grant BCT the right to ingest, store, and utilize this telemetry to improve collective forecasting and refine model accuracy.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">8. Prohibited Misuse & System Integrity</h3>
            <p>
              You agree not to reverse-engineer BCT’s machine learning weights, scrape base GIS map layers, or exploit system bugs for malicious intent. Any attempt to compromise server infrastructure, intercept concurrent telemetry channels, or access data fields belonging to other government nodes will result in immediate termination of clearance and legal prosecution.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">9. Intellectual Property & Space Imagery</h3>
            <p>
              All proprietary algorithms, platform interfaces, custom styling, particle physics engines, and space imagery telemetry provided via ISRO, IMD, or other research partners are protected by intellectual property laws. System design components are owned exclusively by Bharat Climate Twin or their respective government sponsors.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">10. Telemetry Disclaimers & Probabilistic Nature</h3>
            <p>
              Climate prediction is inherently probabilistic. System datasets, radar feeds, and twin simulations represent best-guess models based on available sensor feeds. Bharat Climate Twin makes no warranties regarding the absolute precision or real-time delivery of telemetry feeds, and accepts no liability for decisions made based on probabilistic outputs.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">11. Service Continuity & High Availability</h3>
            <p>
              While BCT utilizes redundant cloud clusters to ensure maximum uptime, system maintenance, solar interference, or primary grid outages may affect service availability. Failover procedures are implemented to prioritize emergency dashboard responses during active meteorological threats.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">12. Incident Reporting & Forensic Auditing</h3>
            <p>
              All user actions, model runs, and API calls are forensically audited to satisfy national infrastructure compliance. If you suspect any operational vulnerability, anomalous model responses, or unauthorized access within your terminal, you must report it immediately to the security coordination node.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">13. Governing Law & Jurisdictional Compliance</h3>
            <p>
              This agreement and any disputes arising out of the platform shall be governed by, and construed in accordance with, the national cyber laws, data protection regulations, and administrative guidelines of the Republic of India.
            </p>
          </section>
        </div>
      </GlassModal>

      {/* Privacy Policy Modal */}
      <GlassModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        title="Privacy Policy"
        subtitle="How Bharat Climate Twin Protects Your Information"
      >
        <div className="space-y-4 font-sans text-xs leading-relaxed text-slate-300">
          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">1. Scope of Personal Data Collection</h3>
            <p>
              To activate an operator profile within the BCT network, we collect your professional identity credentials. This includes your Username, professional Email Address, active Phone Number, and verified Agency or Organization designation. This collection is mandatory to establish security profiles and verify authorization levels.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">2. System Audit Logs & Activity Recording</h3>
            <p>
              For security compliance, BCT maintains comprehensive logs of system commands. This includes recording execution parameters for regional simulations, historical dataset queries, system settings modifications, and API calls made through your profile to prevent unauthorized data exfiltration.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">3. AI Copilot Prompt Ingestion</h3>
            <p>
              Conversations, prompt queries, and resolution strategies provided to the AI Copilot are recorded. These inputs are audited to refine model response accuracy, optimize hazard mitigation guidelines, and log active disaster resolution procedures. Prompt histories are encrypted and quarantined from public access.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">4. Environmental Datasets Access Logs</h3>
            <p>
              BCT logs operator interactions with specific GIS layers, weather radar grids, rainfall forecasts, and satellite feeds. These access logs are analyzed to identify high-load data nodes and satisfy security requirements for protected national mapping resources.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">5. Device, Location & Terminal Telemetry</h3>
            <p>
              We collect network connection telemetry, including operator IP addresses, browser agent specifications, and connection latency metrics. This data is utilized to detect unauthorized terminal locations, analyze performance bottlenecks, and prevent multi-session credential sharing.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">6. Data Storage Security & Encryption Standards</h3>
            <p>
              All operator datasets, simulation models, and query histories are stored within secure hosting structures. We utilize AES-256 encryption for data at rest, and enforce TLS 1.3 encryption protocols for all data in transit between operator terminal interfaces and backend nodes.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">7. Access Controls & Multi-Factor Verification</h3>
            <p>
              Physical and digital access to BCT database servers is restricted to verified systems engineers. In-app operator accounts are ready for multi-factor verification (MFA) and phone-based OTP alerts to prevent unauthorized access in high-risk zones.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">8. Telemetry Retention & Purge Timelines</h3>
            <p>
              Simulation telemetry and operator logs are retained for a minimum period of 24 months to satisfy government audit compliance. Expired records are deleted using cryptographically secure wiping methods, except when flagged for ongoing incident analysis.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">9. Inter-Agency Coordination & Non-Disclosure</h3>
            <p>
              Your profile data is never sold, shared, or leased for commercial purposes. Data sharing is strictly restricted to secure inter-agency coordination channels between ISRO, IMD, NDMA, and relevant state disaster response cells during active emergency operations.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">10. Cookies & Client-Side Local Storage</h3>
            <p>
              We employ cookie-equivalent browser localStorage strictly to maintain dashboard state configurations (such as dark/light mode toggles, node alert checklists) and preserve secure session tokens, avoiding any third-party tracking plugins.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">11. Supabase and SSO Migration Readiness</h3>
            <p>
              As BCT integrates centralized credentials, your authentication profiles are configured to transition seamlessly to Supabase Auth or Government Single Sign-On (SSO) protocols without loss of historical simulation profiles or access configurations.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">12. Operator Rights of Modification & Audit</h3>
            <p>
              Operators maintain the right to inspect, edit, or request correction of their personal data (such as Phone Number or Organization designation) through their profile settings panel, subject to agency administrative clearance.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">13. Policy Updates and Compliance Reviews</h3>
            <p>
              BCT reserves the right to update this policy to align with national security directives or cyber laws. Operators will receive alert prompts inside the dashboard terminal when changes are pushed.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider">14. Contact and Privacy Inquiries</h3>
            <p>
              For any authentication, account, privacy, or security-related inquiries regarding Bharat Climate Twin, please contact the Authentication Support Team at:{" "}
              <a href="mailto:travelcore.auth@gmail.com" className="text-brand-blue hover:text-brand-highlight underline transition-colors">
                travelcore.auth@gmail.com
              </a>.
            </p>
          </section>
        </div>
      </GlassModal>
    </div>
  );
}
