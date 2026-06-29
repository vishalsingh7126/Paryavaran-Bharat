"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Satellite } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

export default function InitializingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [loadingStep, setLoadingStep] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/auth/login");
      return;
    }

    router.prefetch("/dashboard");

    const steps = [
      { duration: 400 }, // BHARAT CLIMATE TWIN
      { duration: 400 }, // Initializing Climate Intelligence...
      { duration: 400 }, // Connecting Digital Twin...
      { duration: 400 }, // Loading Government Datasets...
      { duration: 300 }  // System Ready
    ];
    
    let currentStep = 0;
    const nextStep = () => {
      if (currentStep < steps.length - 1) {
        currentStep++;
        setLoadingStep(currentStep);
        setTimeout(nextStep, steps[currentStep].duration);
      } else {
        setFadeOut(true);
        setTimeout(() => {
          router.push("/dashboard");
        }, 300);
      }
    };
    
    const timer = setTimeout(nextStep, steps[0].duration);
    return () => clearTimeout(timer);
  }, [user, loading, router]);

  return (
    <div 
      className={`fixed inset-0 z-50 bg-[#020617] flex flex-col items-center justify-center transition-opacity duration-300 ${
        fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="absolute inset-0 bg-radar-grid bg-[size:44px_44px] opacity-10 pointer-events-none" />
      
      <div className="relative w-36 h-36 mb-10 flex items-center justify-center">
        {/* Outer rotating ring */}
        <div className="absolute inset-0 rounded-full border border-dashed border-brand-blue/30 animate-slow-orbit" />
        {/* Inner pulsing ring */}
        <div className="absolute inset-2.5 rounded-full border border-brand-highlight/20 hud-pulse-glow" />
        {/* System core icon */}
        <Satellite className="w-10 h-10 text-brand-blue animate-pulse" />
      </div>

      <div className="text-center font-mono space-y-4 relative z-10 px-6">
        <h2 className="font-orbitron text-2xl md:text-3xl font-bold tracking-[0.25em] text-white glow-space-blue uppercase">
          Bharat Climate Twin
        </h2>
        <div className="h-6 flex items-center justify-center">
          <p className="font-rajdhani text-brand-titanium tracking-[0.18em] text-xs md:text-sm uppercase font-semibold">
            {loadingStep === 0 && "Initializing Climate Intelligence..."}
            {loadingStep === 1 && "Connecting Digital Twin..."}
            {loadingStep === 2 && "Loading Government Datasets..."}
            {loadingStep === 3 && "Synchronizing Satellite Feeds..."}
            {loadingStep === 4 && "System Ready"}
          </p>
        </div>
        
        {/* Progress bar */}
        <div className="w-48 h-0.5 mx-auto bg-white/5 rounded-full overflow-hidden">
          <div 
            className="h-full bg-brand-blue transition-all duration-500 rounded-full" 
            style={{ width: `${(loadingStep + 1) * 20}%` }}
          />
        </div>
      </div>

      {/* Observation Logs */}
      <div className="absolute bottom-8 left-8 right-8 justify-between font-mono text-[9px] text-brand-titanium/40 hidden md:flex w-[calc(100%-4rem)] select-none">
        <div className="space-y-1">
          <div>[SECURE CHANNEL] ESTABLISHED TO ISRO SYSTEM</div>
          <div>[DATASTREAM] FEED: INSAT-3DR gridded data</div>
          <div>[STATUS] SYSTEM OPERATIONAL : OK</div>
        </div>
        <div className="text-right space-y-1">
          <div>PLATFORM ADDR: BCT_HUD_LND_V2</div>
          <div>RESOLUTION ACC: 0.25d x 0.25d GRID</div>
          <div>GEOLOCATION: 20.5937° N, 78.9629° E</div>
        </div>
      </div>
    </div>
  );
}
