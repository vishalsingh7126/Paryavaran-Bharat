import { motion, AnimatePresence } from "framer-motion";
import React from "react";
import { X } from "lucide-react";

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function GlassModal({ isOpen, onClose, title, subtitle, children }: GlassModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop (Blur + Fade) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-md cursor-pointer"
          />

          {/* Modal Card Container (Scale + Fade) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 320
            }}
            className="relative w-full max-w-2xl bg-[#0a0f1d]/85 backdrop-blur-xl border border-[#4da8da]/30 rounded-2xl shadow-[0_0_50px_rgba(77,168,218,0.2)] overflow-hidden flex flex-col max-h-[85vh] z-10"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-white/[0.08] p-5 bg-slate-950/30">
              <div className="space-y-1 text-left">
                <h2 className="text-xl md:text-2xl font-bold font-sans text-white uppercase tracking-wide glow-blue">
                  {title}
                </h2>
                <p className="text-[10px] md:text-xs text-[#4da8da]/80 tracking-widest font-mono uppercase font-semibold">
                  {subtitle}
                </p>
              </div>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-grow overflow-y-auto p-6 md:p-8 space-y-6 text-slate-300 text-sm leading-relaxed text-left max-h-[50vh] scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {children}
            </div>

            {/* Footer Buttons */}
            <div className="border-t border-white/[0.08] p-5 bg-slate-950/40">
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-lg bg-brand-blue hover:bg-[#3B8EBF] text-white text-xs font-bold transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center shadow-[0_4px_14px_rgba(77,168,218,0.25)] focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
              >
                I Understand
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
