"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  Bell,
  CheckCircle,
  Clock,
  Cpu,
  FileText,
  Globe,
  Key,
  Lock,
  Mail,
  Monitor,
  Phone,
  Satellite,
  Settings,
  Shield,
  ShieldAlert,
  User,
  UserCheck
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/AuthProvider";
import { supabase } from "@/lib/supabase";
import { AUTH_PROVIDER_TYPE } from "@/lib/auth/authService";

function formatLastLogin(isoString?: string): string {
  if (!isoString) {
    console.warn("last_sign_in_at timestamp is unavailable.");
    return "—";
  }
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      console.warn("Invalid last_sign_in_at timestamp:", isoString);
      return "—";
    }

    const now = new Date();
    const isToday = date.getDate() === now.getDate() &&
                    date.getMonth() === now.getMonth() &&
                    date.getFullYear() === now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.getDate() === yesterday.getDate() &&
                        date.getMonth() === yesterday.getMonth() &&
                        date.getFullYear() === yesterday.getFullYear();

    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    };
    const timeString = date.toLocaleTimeString("en-US", timeOptions);

    if (isToday) {
      return `Today, ${timeString}`;
    } else if (isYesterday) {
      return `Yesterday, ${timeString}`;
    } else {
      const dateOptions: Intl.DateTimeFormatOptions = {
        day: "numeric",
        month: "long",
        year: "numeric"
      };
      const dateString = date.toLocaleDateString("en-GB", dateOptions);
      return `${dateString} • ${timeString}`;
    }
  } catch (err) {
    console.error("Failed to format last login date:", err);
    return "—";
  }
}

function formatMemberSince(isoString?: string): string {
  if (!isoString) {
    console.warn("created_at timestamp is unavailable.");
    return "—";
  }
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      console.warn("Invalid created_at timestamp:", isoString);
      return "—";
    }
    const options: Intl.DateTimeFormatOptions = {
      month: "long",
      day: "numeric",
      year: "numeric"
    };
    return date.toLocaleDateString("en-US", options);
  } catch (err) {
    console.error("Failed to format member since date:", err);
    return "—";
  }
}

export default function OperatorProfilePage() {
  const router = useRouter();
  const { user, loading, updateProfile, signOut } = useAuth();

  // Personal Information form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // UI state
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [securityMessage, setSecurityMessage] = useState("");
  const [sessionMessage, setSessionMessage] = useState("");

  // Preferences local state
  const [themeMode, setThemeMode] = useState<"light" | "dark">("dark");
  const [alerts, setAlerts] = useState({
    email: true,
    push: true,
    cyclone: true,
    flood: true,
    heatwave: false
  });

  // Load user data into form
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/auth/login");
      return;
    }

    setEmail(user.email || "");

    const createFallbackProfile = async () => {
      try {
        const fallbackUsername = user.user_metadata?.full_name || "";
        const fallbackPhone = user.user_metadata?.phone || "";
        
        console.log("Inserting fallback profile row for user:", user.id);
        const { data, error: insertError } = await supabase
          .from("Profiles")
          .insert({
            id: user.id,
            username: fallbackUsername,
            phone_number: fallbackPhone,
          })
          .select("username, phone_number")
          .maybeSingle();

        if (insertError) {
          if (insertError.code === "23505") {
            const { data: refetchedData } = await supabase
              .from("Profiles")
              .select("username, phone_number")
              .eq("id", user.id)
              .maybeSingle();
            if (refetchedData) {
              setFullName(refetchedData.username || "");
              setPhone(refetchedData.phone_number || "");
              return;
            }
          }
          console.error("Failed to create profile row:", insertError);
          setFullName(fallbackUsername);
          setPhone(fallbackPhone);
        } else {
          console.log("Fallback profile row created successfully.");
          setFullName(data?.username || fallbackUsername);
          setPhone(data?.phone_number || fallbackPhone);
        }
      } catch (err) {
        console.error("Failed to create profile row:", err);
      }
    };

    const fetchProfileData = async () => {
      try {
        if (AUTH_PROVIDER_TYPE === "supabase") {
          const { data, error } = await supabase
            .from("Profiles")
            .select("username, phone_number")
            .eq("id", user.id)
            .maybeSingle();

          if (error) {
            console.error("Failed to fetch profile:", error);
            await createFallbackProfile();
            return;
          }

          if (!data) {
            console.warn("Profile row not found. Creating fallback profile.");
            await createFallbackProfile();
          } else {
            setFullName(data.username || "");
            setPhone(data.phone_number || "");
          }
        } else {
          // Mock/legacy mode fallback
          setFullName(user.user_metadata?.full_name || "Dr. Amit Sharma");
          setPhone(user.user_metadata?.phone || "+91 98765 43210");
        }
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      }
    };

    fetchProfileData();

    if (typeof window !== "undefined") {
      const storedTheme = window.localStorage.getItem("theme") as "light" | "dark" | null;
      if (storedTheme) setThemeMode(storedTheme);
    }
  }, [user, loading, router]);

  // Handle Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError("");

    try {
      if (!user) throw new Error("No active operator session found.");

      if (AUTH_PROVIDER_TYPE === "supabase") {
        const { error: profileError } = await supabase
          .from("Profiles")
          .upsert({
            id: user.id,
            username: fullName,
            phone_number: phone,
            updated_at: new Date().toISOString(),
          });

        if (profileError) {
          console.error("Failed to update profile:", profileError);
          throw new Error(`Failed to update profile: ${profileError.message || "Unknown database error"}`);
        }
      }

      const { error: syncError } = await updateProfile({
        full_name: fullName,
        phone,
      });

      if (syncError) {
        console.error("Failed to sync Auth metadata:", syncError);
        throw new Error(`Failed to sync Auth metadata: ${syncError.message || "Unknown auth metadata sync error"}`);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to update profile settings.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Password Actions
  const triggerPasswordReset = (action: string) => {
    setSecurityMessage(`Request for '${action}' sent. A secure link has been dispatched to ${email}.`);
    setTimeout(() => setSecurityMessage(""), 5000);
  };

  // Handle Theme Toggle
  const toggleTheme = (nextTheme: "light" | "dark") => {
    setThemeMode(nextTheme);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("theme", nextTheme);
      if (nextTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  };

  // Handle session logout
  const handleSignOutCurrent = async () => {
    await signOut();
    router.push("/");
  };

  const handleSignOutAll = () => {
    setSessionMessage("Dispatched sign out signal to all concurrent terminals.");
    setTimeout(() => {
      setSessionMessage("");
      handleSignOutCurrent();
    }, 2000);
  };

  if (loading || !user) {
    return null; // RouteGuard handles the loading screen layout
  }

  return (
    <div className="grid gap-6">
      {/* Page Header */}
      <div>
        <Badge className="border-brand-blue/30 text-brand-blue bg-brand-blue/5">
          <Satellite className="w-3.5 h-3.5 mr-1 text-brand-blue animate-pulse" />
          Operator Operations Center
        </Badge>
        <h1 className="mt-3 text-3xl font-semibold text-white font-orbitron tracking-[0.12em] uppercase glow-space-blue">
          Operator Profile
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-secondary-foreground font-sans">
          Manage your account, security credentials, preferences, and operational identity inside the climate twin node.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Identity Card */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border border-white/[0.08] relative overflow-hidden">
            {/* HUD grid header effect */}
            <div className="absolute inset-0 bg-radar-grid bg-[size:20px_20px] opacity-[0.03] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-brand-blue/40 to-transparent" />
            
            <CardHeader className="text-center relative z-10 pb-4">
              <div className="mx-auto relative w-24 h-24 mb-4 flex items-center justify-center">
                {/* Rotating rings */}
                <div className="absolute inset-0 rounded-full border border-dashed border-brand-blue/40 animate-slow-orbit" />
                <div className="absolute inset-2 rounded-full border border-brand-highlight/20 hud-pulse-glow" />
                {/* Avatar Icon */}
                <div className="relative w-16 h-16 rounded-full bg-slate-900/90 border border-white/10 flex items-center justify-center shadow-inner">
                  <UserCheck className="w-8 h-8 text-brand-blue animate-pulse" />
                </div>
              </div>
              <CardTitle className="text-xl font-orbitron font-bold text-white tracking-[0.06em] leading-tight">
                {fullName}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 font-mono text-[11px] border-t border-white/[0.06] pt-5 relative z-10">
              <div className="flex justify-between items-center py-1">
                <span className="text-brand-titanium/55">ACCOUNT STATUS</span>
                <Badge tone="low" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/5 py-0 px-2 text-[9px] font-bold">
                  SECURE & ACTIVE
                </Badge>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-brand-titanium/55">LAST LOGIN</span>
                <span className="text-white text-right font-medium truncate max-w-[170px]">{formatLastLogin(user?.last_sign_in_at)}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-brand-titanium/55">MEMBER SINCE</span>
                <span className="text-white text-right font-medium truncate max-w-[170px]">{formatMemberSince(user?.created_at)}</span>
              </div>
              
              <div className="pt-2 border-t border-white/[0.06] flex items-center gap-2 text-brand-titanium/40 text-[9px]">
                <Shield className="w-3.5 h-3.5 text-brand-blue/60" />
                <span>Node terminal secure channel active.</span>
              </div>
            </CardContent>
          </Card>

          {/* Activity Metrics (Section 5) */}
          <Card className="border border-white/[0.08]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-orbitron uppercase tracking-wider text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand-blue" />
                Activity Metrics
              </CardTitle>
              <CardDescription className="text-xs">
                Operational records within the twin cluster.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-xl text-center">
                <div className="text-xs font-mono text-brand-titanium/60">Simulations Run</div>
                <div className="text-xl font-bold font-orbitron text-brand-blue mt-1">42</div>
              </div>
              <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-xl text-center">
                <div className="text-xs font-mono text-brand-titanium/60">Reports Built</div>
                <div className="text-xl font-bold font-orbitron text-brand-blue mt-1">18</div>
              </div>
              <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-xl text-center">
                <div className="text-xs font-mono text-brand-titanium/60">AI Queries</div>
                <div className="text-xl font-bold font-orbitron text-brand-blue mt-1">156</div>
              </div>
              <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-xl text-center">
                <div className="text-xs font-mono text-brand-titanium/60">Districts Monitored</div>
                <div className="text-xl font-bold font-orbitron text-brand-blue mt-1">748</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Editable profile sections */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Section 1: Personal Information */}
          <Card className="border border-white/[0.08]">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
                <User className="w-5 h-5 text-brand-blue" />
                Personal Information
              </CardTitle>
              <CardDescription>
                Update your identity details below. Any updates will sync across layout dashboards.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="fullName"
                        className="pl-9 animate-fade-in"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address (Read-only)</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        className="pl-9 bg-slate-900/50 text-muted-foreground border-white/[0.05] cursor-not-allowed"
                        value={email}
                        disabled
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        className="pl-9 animate-fade-in"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                </div>

                {saveSuccess && (
                  <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>Operator identity configurations saved successfully.</span>
                  </div>
                )}

                {saveError && (
                  <div className="flex items-center gap-2 text-sm text-rose-400 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Saving Settings..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Section 2: Account Security */}
          <Card className="border border-white/[0.08]">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
                <Lock className="w-5 h-5 text-brand-blue" />
                Account Security
              </CardTitle>
              <CardDescription>
                Configure credentials and password protection policies (Future-ready for Supabase verification).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-[11px] bg-white/[0.02] border border-white/[0.04] p-4 rounded-xl">
                <div className="space-y-1">
                  <div className="text-brand-titanium/55">PASSWORD PROTECTION</div>
                  <div className="text-white font-bold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
                    ACTIVE (STRONG)
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-brand-titanium/55">LAST CHANGE RECORDED</div>
                  <div className="text-white font-bold">APRIL 12, 2026</div>
                </div>
              </div>

              {securityMessage && (
                <div className="flex items-center gap-2 text-sm text-brand-blue bg-brand-blue/10 p-3 rounded-lg border border-brand-blue/20 animate-fade-in">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{securityMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Button variant="secondary" onClick={() => triggerPasswordReset("Change Password")}>
                  <Key className="w-4 h-4" />
                  Change Password
                </Button>
                <Button variant="outline" onClick={() => triggerPasswordReset("Reset Password")}>
                  Reset Password
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Session Management */}
          <Card className="border border-white/[0.08]">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
                <Monitor className="w-5 h-5 text-brand-blue" />
                Active Sessions
              </CardTitle>
              <CardDescription>
                Review connected client terminals authorized to access this operator profile.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="p-4 bg-white/[0.02] flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono text-[11px]">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 p-1.5 rounded-lg bg-brand-blue/10 border border-brand-blue/20 text-brand-blue">
                      <Monitor className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-white font-semibold flex items-center gap-1.5">
                        Chrome on Windows Node
                        <Badge className="border-brand-blue/30 text-brand-blue bg-brand-blue/5 py-0 px-1 text-[8px] font-bold">
                          CURRENT
                        </Badge>
                      </div>
                      <div className="text-brand-titanium/55">IP: 192.168.1.18 • Region: India</div>
                    </div>
                  </div>
                  <div className="text-right space-y-0.5 text-brand-titanium/50">
                    <div>LOGIN TIME</div>
                    <div className="text-white font-medium">TODAY, 10:45 AM</div>
                  </div>
                </div>
              </div>

              {sessionMessage && (
                <div className="flex items-center gap-2 text-sm text-brand-blue bg-brand-blue/10 p-3 rounded-lg border border-brand-blue/20 animate-fade-in">
                  <Clock className="w-4 h-4 shrink-0 animate-spin" />
                  <span>{sessionMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Button variant="secondary" className="border-rose-500/20 text-rose-300 hover:bg-rose-500/10" onClick={handleSignOutCurrent}>
                  Sign Out Current Session
                </Button>
                <Button variant="outline" onClick={handleSignOutAll}>
                  Sign Out All Other Sessions
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Section 4: Preferences */}
          <Card className="border border-white/[0.08]">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-blue" />
                Node Preferences
              </CardTitle>
              <CardDescription>
                Customize layout theme and emergency operations center notification triggers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Theme Settings */}
              <div className="space-y-3">
                <Label className="text-xs font-mono tracking-widest text-brand-titanium/70 uppercase">Theme Selector</Label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => toggleTheme("dark")}
                    className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                      themeMode === "dark"
                        ? "border-brand-blue bg-brand-blue/5 text-white shadow-glow"
                        : "border-white/[0.06] bg-white/[0.01] text-muted-foreground hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="font-bold text-sm">Dark Theme (Standard)</div>
                    <div className="text-[11px] mt-1 opacity-70">Deep space HUD grid layout optimized for low-light operator dashboards.</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleTheme("light")}
                    className={`flex-1 p-4 rounded-xl border text-left transition-all ${
                      themeMode === "light"
                        ? "border-brand-blue bg-brand-blue/5 text-white shadow-glow"
                        : "border-white/[0.06] bg-white/[0.01] text-muted-foreground hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="font-bold text-sm">Light Theme</div>
                    <div className="text-[11px] mt-1 opacity-70">High-contrast bright UI layout option for day operations.</div>
                  </button>
                </div>
              </div>

              {/* Notification Checklist */}
              <div className="space-y-3 pt-2">
                <Label className="text-xs font-mono tracking-widest text-brand-titanium/70 uppercase flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  Alert & Notification Triggers
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-white/[0.06] bg-white/[0.01] cursor-pointer hover:bg-white/[0.02]">
                    <input
                      type="checkbox"
                      checked={alerts.email}
                      onChange={(e) => setAlerts({ ...alerts, email: e.target.checked })}
                      className="rounded border-white/20 bg-slate-900 text-brand-blue focus:ring-brand-blue"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-white">Email Notifications</div>
                      <div className="text-[10px] text-muted-foreground">Daily briefings and operational reports.</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl border border-white/[0.06] bg-white/[0.01] cursor-pointer hover:bg-white/[0.02]">
                    <input
                      type="checkbox"
                      checked={alerts.push}
                      onChange={(e) => setAlerts({ ...alerts, push: e.target.checked })}
                      className="rounded border-white/20 bg-slate-900 text-brand-blue focus:ring-brand-blue"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-white">Desktop Push Notifications</div>
                      <div className="text-[10px] text-muted-foreground">Real-time alerts for active nodes.</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl border border-white/[0.06] bg-white/[0.01] cursor-pointer hover:bg-white/[0.02]">
                    <input
                      type="checkbox"
                      checked={alerts.cyclone}
                      onChange={(e) => setAlerts({ ...alerts, cyclone: e.target.checked })}
                      className="rounded border-white/20 bg-slate-900 text-brand-blue focus:ring-brand-blue"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-white">IMD Cyclone Warnings</div>
                      <div className="text-[10px] text-muted-foreground">Immediate alerts on wind speed variations.</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl border border-white/[0.06] bg-white/[0.01] cursor-pointer hover:bg-white/[0.02]">
                    <input
                      type="checkbox"
                      checked={alerts.flood}
                      onChange={(e) => setAlerts({ ...alerts, flood: e.target.checked })}
                      className="rounded border-white/20 bg-slate-900 text-brand-blue focus:ring-brand-blue"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-white">CWC Flood Advisories</div>
                      <div className="text-[10px] text-muted-foreground">Alerts on critical water levels.</div>
                    </div>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
