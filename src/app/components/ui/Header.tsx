"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Bell,
  ChevronDown,
  Sun,
  Moon,
  Settings,
  LogOut,
  History,
  LogIn,
} from "lucide-react";
import { useTheme } from "../../hooks/useTheme";
import { useRouter } from "next/navigation";
import { useSubscription } from "../../hooks/useSubscription";
import { PLAN_LIMITS, PlanType } from "../../lib/subscription";

interface HeaderProps {
  children?: React.ReactNode;
}

export function Header({ children }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<{ name: string; email: string } | null>({
    name: "Guest User",
    email: "guest@example.com",
  });
  const router = useRouter();
  const { subscription } = useSubscription();

  const planName = subscription?.plan ? subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1) : 'Free';
  const planLimits = subscription?.plan ? PLAN_LIMITS[subscription.plan as PlanType] : PLAN_LIMITS['free'];


  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsProfileOpen(false);
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDark = theme === "dark";

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 h-16 backdrop-blur-md border-b border-(--color-border) px-4 sm:px-6 flex items-center justify-between ${
          isDark ? "bg-(--color-header-bg)" : "bg-white/85"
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

        {/* Profile Area */}
        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          {/* Bell — hidden on xs */}
          <button
            className={`hidden sm:block transition-colors ${
              isDark
                ? "text-white/30 hover:text-white/60"
                : "text-black/30 hover:text-black/60"
            }`}
          >
            <Bell className="w-4 h-4" />
          </button>

          {user && subscription && (
            <div className={`hidden lg:flex flex-col text-right mr-4`}>
              <span className={`text-xs font-semibold ${isDark ? "text-white/90" : "text-black/90"}`}>
                {planName} Plan
              </span>
              <span className={`text-[10px] ${isDark ? "text-white/50" : "text-black/50"}`}>
                {planLimits?.agents || 10} Agents max
              </span>
            </div>
          )}

          {user ? (
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className={`flex items-center gap-2 sm:gap-3 sm:pl-6 sm:border-l group cursor-pointer ${
                  isDark ? "border-white/10" : "border-black/10"
                }`}
              >
                {/* Name/email — desktop only */}
                <div className="hidden sm:flex flex-col items-end">
                  <span
                    className={`text-xs font-semibold transition-colors ${
                      isDark
                        ? "text-white/90 group-hover:text-white"
                        : "text-black/80 group-hover:text-black"
                    }`}
                  >
                    {user.name || "User"}
                  </span>
                  <span
                    className={`text-xs font-sans ${
                      isDark ? "text-white/30" : "text-black/30"
                    }`}
                  >
                    {user.email}
                  </span>
                </div>
                <div className="relative">
                  <div className="w-9 h-9 rounded-full bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center p-[2px]">
                    <div
                      className={`w-full h-full rounded-full flex items-center justify-center overflow-hidden ${
                        isDark ? "bg-[#0a0a0a]" : "bg-white"
                      }`}
                    >
                      <img
                        src={`https://api.dicebear.com/7.x/shapes/svg?seed=${user.name || "User"}`}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 rounded-full ${
                      isDark ? "border-[#0a0a0a]" : "border-white"
                    }`}
                  />
                </div>
                <ChevronDown
                  className={`hidden sm:block w-3 h-3 transition-all duration-200 ${
                    isProfileOpen ? "rotate-180" : ""
                  } ${isDark ? "text-white/20 group-hover:text-white/40" : "text-black/20 group-hover:text-black/40"}`}
                />
              </button>

              {/* Dropdown Menu */}
              {isProfileOpen && (
                <div
                  className={`absolute right-0 top-full mt-2 w-56 rounded-[6px] border border-(--color-border) overflow-hidden animate-fadeIn ${
                    theme === "dark" ? "bg-(--color-card-bg)" : "bg-white"
                  }`}
                >
                  {/* Theme Toggle */}
                  <button
                    onClick={() => {
                      toggleTheme();
                      setIsProfileOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      isDark
                        ? "hover:bg-white/5 text-white/70 hover:text-white"
                        : "hover:bg-black/5 text-black/70 hover:text-black"
                    }`}
                  >
                    {isDark ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-indigo-500" />
                    )}
                    <div className="flex-1">
                      <span className="text-xs font-semibold">Theme</span>
                      <p
                        className={`text-xs ${isDark ? "text-white/30" : "text-black/40"}`}
                      >
                        Switch to {isDark ? "Light" : "Dark"} mode
                      </p>
                    </div>
                    <div
                      className={`w-8 h-5 rounded-full flex items-center px-0.5 transition-colors ${
                        isDark
                          ? "bg-indigo-500 justify-end"
                          : "bg-black/10 justify-start"
                      }`}
                    >
                      <div className="w-4 h-4 rounded-full bg-white" />
                    </div>
                  </button>

                  {/* Divider */}
                  <div
                    className={`h-px ${isDark ? "bg-white/5" : "bg-black/5"}`}
                  />

                  {/* Settings */}
                  <button
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      isDark
                        ? "hover:bg-white/5 text-white/70 hover:text-white"
                        : "hover:bg-black/5 text-black/70 hover:text-black"
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    <div className="flex-1">
                      <span className="text-xs font-semibold">Settings</span>
                      <p
                        className={`text-xs ${isDark ? "text-white/30" : "text-black/40"}`}
                      >
                        Preferences & configuration
                      </p>
                    </div>
                  </button>

                  {/* Divider */}
                  <div
                    className={`h-px ${isDark ? "bg-white/5" : "bg-black/5"}`}
                  />

                  {/* Sign Out */}
                  <button
                    onClick={handleSignOut}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      isDark
                        ? "hover:bg-white/5 text-white/70 hover:text-white"
                        : "hover:bg-black/5 text-black/70 hover:text-black"
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="text-xs font-semibold">Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => router.push("/auth/signin")}
              className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-(--color-primary) text-(--color-bg) rounded-lg text-xs font-semibold hover:opacity-90 transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}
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
