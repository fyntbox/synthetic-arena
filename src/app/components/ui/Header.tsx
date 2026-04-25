'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Bell, ChevronDown, Sun, Moon, Settings, LogOut } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

interface HeaderProps {
  children?: React.ReactNode;
}

export function Header({ children }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isDark = theme === 'dark';

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 h-16 backdrop-blur-md border-b px-6 flex items-center justify-between ${
      isDark
        ? 'bg-[#0a0a0a]/80 border-white/5'
        : 'bg-white/85 border-black/5'
    }`}>
      {/* Logo Area */}
      <div className="flex items-center gap-3 shrink-0">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
          isDark 
            ? 'bg-indigo-500/20 border-indigo-500/30' 
            : 'bg-indigo-500/10 border-indigo-500/20'
        }`}>
          <div className="w-3 h-3 bg-indigo-500 rounded-sm animate-pulse" />
        </div>
        <div className="flex flex-col">
          <span className={`text-[11px] font-mono tracking-[0.3em] font-bold uppercase leading-none ${
            isDark ? 'text-indigo-400' : 'text-indigo-600'
          }`}>Synthetic</span>
          <span className={`text-[11px] font-mono tracking-[0.3em] uppercase leading-none mt-1 ${
            isDark ? 'text-white/40' : 'text-black/40'
          }`}>Arena</span>
        </div>
      </div>

      {/* Center Area — slot for toolbar tabs */}
      <div className="flex-1 flex items-center justify-center">
        {children}
      </div>

      {/* Profile Area */}
      <div className="flex items-center gap-6 shrink-0">
        <button className={`transition-colors ${
          isDark ? 'text-white/30 hover:text-white/60' : 'text-black/30 hover:text-black/60'
        }`}>
          <Bell className="w-4 h-4" />
        </button>
        
        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className={`flex items-center gap-3 pl-6 border-l group cursor-pointer ${
              isDark ? 'border-white/10' : 'border-black/10'
            }`}
          >
            <div className="flex flex-col items-end">
              <span className={`text-[11px] font-semibold transition-colors ${
                isDark ? 'text-white/90 group-hover:text-white' : 'text-black/80 group-hover:text-black'
              }`}>Research Director</span>
              <span className={`text-[9px] font-mono uppercase tracking-widest ${
                isDark ? 'text-white/30' : 'text-black/30'
              }`}>Enterprise Tier</span>
            </div>
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center p-[2px]">
                <div className={`w-full h-full rounded-full flex items-center justify-center overflow-hidden ${
                  isDark ? 'bg-[#0a0a0a]' : 'bg-white'
                }`}>
                  <img 
                    src="https://api.dicebear.com/7.x/shapes/svg?seed=Synthetic" 
                    alt="Avatar" 
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 rounded-full ${
                isDark ? 'border-[#0a0a0a]' : 'border-white'
              }`} />
            </div>
            <ChevronDown className={`w-3 h-3 transition-all duration-200 ${
              isProfileOpen ? 'rotate-180' : ''
            } ${isDark ? 'text-white/20 group-hover:text-white/40' : 'text-black/20 group-hover:text-black/40'}`} />
          </button>

          {/* Dropdown Menu */}
          {isProfileOpen && (
            <div className={`absolute right-0 top-full mt-2 w-56 rounded-xl border shadow-2xl overflow-hidden animate-fadeIn ${
              isDark
                ? 'bg-[#111] border-white/10 shadow-black/40'
                : 'bg-white border-black/10 shadow-black/10'
            }`}>
              {/* Theme Toggle */}
              <button
                onClick={() => {
                  toggleTheme();
                  setIsProfileOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isDark
                    ? 'hover:bg-white/5 text-white/70 hover:text-white'
                    : 'hover:bg-black/5 text-black/70 hover:text-black'
                }`}
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-500" />
                )}
                <div className="flex-1">
                  <span className="text-xs font-semibold">Theme</span>
                  <p className={`text-[10px] ${isDark ? 'text-white/30' : 'text-black/40'}`}>
                    Switch to {isDark ? 'Light' : 'Dark'} mode
                  </p>
                </div>
                <div className={`w-8 h-5 rounded-full flex items-center px-0.5 transition-colors ${
                  isDark ? 'bg-indigo-500 justify-end' : 'bg-black/10 justify-start'
                }`}>
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </div>
              </button>

              {/* Divider */}
              <div className={`h-px ${isDark ? 'bg-white/5' : 'bg-black/5'}`} />

              {/* Settings */}
              <button
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isDark
                    ? 'hover:bg-white/5 text-white/70 hover:text-white'
                    : 'hover:bg-black/5 text-black/70 hover:text-black'
                }`}
              >
                <Settings className="w-4 h-4" />
                <div className="flex-1">
                  <span className="text-xs font-semibold">Settings</span>
                  <p className={`text-[10px] ${isDark ? 'text-white/30' : 'text-black/40'}`}>
                    Preferences & configuration
                  </p>
                </div>
              </button>

              {/* Divider */}
              <div className={`h-px ${isDark ? 'bg-white/5' : 'bg-black/5'}`} />

              {/* Sign Out */}
              <button
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isDark
                    ? 'hover:bg-white/5 text-white/70 hover:text-white'
                    : 'hover:bg-black/5 text-black/70 hover:text-black'
                }`}
              >
                <LogOut className="w-4 h-4" />
                <span className="text-xs font-semibold">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
