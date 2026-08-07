"use client";

import React, { useState } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

interface HeaderProps {
  children?: React.ReactNode;
}

export function Header({ children }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const isDark = theme === "dark";

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 h-16 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between ${
          isDark ? "bg-(--color-header-bg)" : "bg-(--color-header-bg)"
        }`}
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
            <div className="hidden md:flex flex-1 items-center justify-center overflow-x-auto px-4">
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

        {/* Theme Toggle Button (Outside Header Area) */}
        <div className="flex items-center shrink-0">
          <button
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            title={`Switch to ${isDark ? "Light" : "Dark"} mode`}
            className={`p-2.5 rounded-[8px] border transition-all duration-200 flex items-center justify-center cursor-pointer ${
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
        </div>
      </header>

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
