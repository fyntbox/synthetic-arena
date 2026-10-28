"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon, KeyRound, FileUp, Send, Check, Loader2 } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { AIKeyModal } from "./AIKeyModal";
import { getUserAIKey, initFetchKeyInterceptor } from "../../lib/clientAIKey";

interface HeaderProps {
  children?: React.ReactNode;
  onDirectUpload?: () => void;
  isDirectUploading?: boolean;
}

export function Header({ children, onDirectUpload, isDirectUploading }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [hasCustomKey, setHasCustomKey] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<"idle" | "success" | "error">("idle");

  const isDark = theme === "dark";

  const handleSendFeedback = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = feedbackText.trim();
    if (!text || isSendingFeedback) return;

    try {
      setIsSendingFeedback(true);
      setFeedbackStatus("idle");

      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedback: text,
          pageUrl: typeof window !== "undefined" ? window.location.href : "",
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to send feedback");
      }

      setFeedbackStatus("success");
      setFeedbackText("");
      setTimeout(() => setFeedbackStatus("idle"), 3000);
    } catch {
      setFeedbackStatus("error");
      setTimeout(() => setFeedbackStatus("idle"), 3000);
    } finally {
      setIsSendingFeedback(false);
    }
  };

  useEffect(() => {
    initFetchKeyInterceptor();
    const checkKey = () => {
      setHasCustomKey(Boolean(getUserAIKey()));
    };
    checkKey();
    window.addEventListener("sa-ai-key-changed", checkKey);
    return () => window.removeEventListener("sa-ai-key-changed", checkKey);
  }, []);

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-50 h-16 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between"
        style={{ backgroundColor: "var(--color-bg)" }}
      >
        {/* Logo Area */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`w-8 h-8 rounded-[6px] flex items-center justify-center border ${
              isDark
                ? "bg-(--color-primary)/10 border-(--color-primary)/20"
                : "bg-black/5 border-black/10"
            }`}
          >
            <div
              className={`w-3 h-3 rounded-sm ${isDark ? "bg-white" : "bg-black"}`}
            />
          </div>
          <div className="flex flex-col">
            <span
              className={`text-md font-sans font-semibold ${
                isDark ? "text-white" : "text-black"
              }`}
            >
              Synex Flow
            </span>
          </div>
        </div>

        {/* Center Area — desktop: full tabs; mobile: hamburger triggers bottom sheet */}
        {children && (
          <>
            {/* Desktop tabs */}
            <div className="hidden md:flex flex-1 min-w-0 items-center justify-center px-4">
              {children}
            </div>

            {/* Mobile: hamburger button */}
            <button
              className={`md:hidden ml-auto mr-3 p-2 rounded-[6px] border transition-colors ${
                isDark
                  ? "border-white/10 text-white/60 hover:text-white hover:bg-white/5"
                  : "border-black/10 text-black/60 hover:text-black hover:bg-black/5"
              }`}
              onClick={() => setIsMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </>
        )}

        {/* If no children (non-sim pages), spacer */}
        {!children && <div className="flex-1" />}

        {/* Right Action Area (Direct Upload + AI Key + Theme Toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Direct Upload Button (when onDirectUpload provided) */}
          {onDirectUpload && (
            <button
              type="button"
              onClick={onDirectUpload}
              disabled={isDirectUploading}
              className="btn-experience-primary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-[6px] cursor-pointer shadow-xs disabled:opacity-50"
              title="Upload research documents directly (PDF, Word, Markdown) to synthesize Empathy Maps without synthetic agents"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Direct Upload</span>
              <span className="sm:hidden">Upload</span>
            </button>
          )}

          {/* Custom AI API Key Button */}
          <button
            onClick={() => setIsAIModalOpen(true)}
            aria-label="Configure AI API Key"
            title={hasCustomKey ? "Custom AI Key: Active" : "Configure AI API Key"}
            className={`p-2 rounded-[6px] border transition-all duration-200 flex items-center justify-center cursor-pointer relative ${
              hasCustomKey
                ? "border-emerald-500/50 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 shadow-xs shadow-emerald-500/20"
                : isDark
                ? "border-white/10 text-white/70 hover:text-white hover:bg-white/5 bg-white/5"
                : "border-black/10 text-black/70 hover:text-black hover:bg-black/5 bg-black/5"
            }`}
          >
            <KeyRound className="w-4 h-4" />
            {hasCustomKey && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-(--color-bg) animate-pulse" />
            )}
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            title={`Switch to ${isDark ? "Light" : "Dark"} mode`}
            className={`p-2 rounded-[6px] border transition-all duration-200 flex items-center justify-center cursor-pointer ${
              isDark
                ? "border-white/10 text-amber-400 hover:text-amber-300 hover:bg-white/5 bg-white/5"
                : "border-black/10 text-indigo-600 hover:text-indigo-700 hover:bg-black/5 bg-black/5"
            }`}
          >
            {isDark ? (
              <Sun className="w-4 h-4 transition-transform duration-300 hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 transition-transform duration-300 hover:-rotate-12" />
            )}
          </button>

          {/* Feedback Form */}
          <form
            onSubmit={handleSendFeedback}
            className="flex items-center gap-1.5"
          >
            <div className="relative flex items-center">
              <input
                type="text"
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder={feedbackStatus === "success" ? "Sent! Thank you ✓" : "Give feedback..."}
                disabled={isSendingFeedback}
                className={`w-28 sm:w-36 md:w-48 px-2.5 py-1.5 text-xs rounded-[6px] border transition-all ${
                  feedbackStatus === "success"
                    ? "border-emerald-500/50 text-emerald-400 placeholder:text-emerald-400 bg-emerald-500/10"
                    : feedbackStatus === "error"
                    ? "border-rose-500/50 text-rose-400 placeholder:text-rose-400 bg-rose-500/10"
                    : isDark
                    ? "border-white/10 text-white placeholder:text-white/40 bg-white/5 focus:border-(--color-primary)/50 focus:bg-white/10"
                    : "border-black/10 text-black placeholder:text-black/40 bg-black/5 focus:border-(--color-primary)/50 focus:bg-black/10"
                } focus:outline-none`}
              />
            </div>
            <button
              type="submit"
              disabled={isSendingFeedback || !feedbackText.trim()}
              title="Send feedback to fyntbox@gmail.com"
              className={`p-2 rounded-[6px] border transition-all flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                feedbackStatus === "success"
                  ? "border-emerald-500/50 text-emerald-400 bg-emerald-500/10"
                  : isDark
                  ? "border-white/10 text-white/70 hover:text-white hover:bg-white/5 bg-white/5"
                  : "border-black/10 text-black/70 hover:text-black hover:bg-black/5 bg-black/5"
              }`}
            >
              {isSendingFeedback ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : feedbackStatus === "success" ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </form>

          {/* User Name — Click redirects to LinkedIn */}
          <a
            href="https://www.linkedin.com/in/vigneshwargg/"
            target="_blank"
            rel="noopener noreferrer"
            className={`text-xs font-semibold px-2.5 py-1.5 rounded-[6px] border whitespace-nowrap select-none flex items-center transition-all cursor-pointer ${
              isDark
                ? "border-white/10 text-white/85 bg-white/5 hover:bg-white/10 hover:text-white hover:border-white/20"
                : "border-black/10 text-black/85 bg-black/5 hover:bg-black/10 hover:text-black hover:border-black/20"
            }`}
            title="View Vigneshwar GG on LinkedIn"
          >
            Vigneshwar GG
          </a>
        </div>
      </header>

      {/* AI Key Configuration Modal */}
      <AIKeyModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        isDark={isDark}
      />

      {/* Mobile Navigation Bottom Sheet */}
      {isMobileNavOpen && children && (
        <>
          <div
            className="mobile-sheet-overlay"
            onClick={() => setIsMobileNavOpen(false)}
          />
          <div
            className={`fixed bottom-0 left-0 right-0 z-[60] rounded-t-2xl border-t border-(--color-border) p-4 pb-8 animate-slideUp ${
              isDark ? "bg-(--color-card-bg)" : "bg-white"
            }`}
          >
            {/* Handle bar */}
            <div className="flex justify-center mb-4">
              <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/20" : "bg-black/20"}`} />
            </div>
            <p className={`text-[11px] font-semibold mb-3 ${isDark ? "text-white/30" : "text-black/30"}`}>
              NAVIGATION
            </p>
            {/* Render tabs list on mobile, close sheet on click */}
            <div onClick={() => setIsMobileNavOpen(false)}>
              {children}
            </div>
          </div>
        </>
      )}
    </>
  );
}
