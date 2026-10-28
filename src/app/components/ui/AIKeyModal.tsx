"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Sparkles,
  ShieldCheck,
  Cpu,
  ChevronDown,
  Check,
  Bot,
  Zap,
} from "lucide-react";
import {
  getUserAIKey,
  getUserAIModel,
  setUserAIKey,
  clearUserAIKey,
  detectAIProvider,
  AIProviderType,
} from "../../lib/clientAIKey";

interface AIKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
}

// ── Top-End Model Presets Per Provider ─────────────────────────────────────

const OPENROUTER_PRESETS = [
  { label: "Claude 3.7 Sonnet (Hybrid Reasoning)", value: "anthropic/claude-3.7-sonnet", family: "Anthropic" },
  { label: "Claude 3.5 Sonnet (High Accuracy)", value: "anthropic/claude-3.5-sonnet", family: "Anthropic" },
  { label: "GPT-4o (Flagship Omnimodal)", value: "openai/gpt-4o", family: "OpenAI" },
  { label: "Gemini 2.0 Flash (Fast & Free)", value: "google/gemini-2.0-flash-exp:free", family: "Google" },
  { label: "GPT-OSS 120B (Default)", value: "openai/gpt-oss-120b", family: "OpenAI" },
  { label: "Llama 3.3 70B (Open-Source)", value: "meta-llama/llama-3.3-70b-instruct", family: "Meta" },
  { label: "Custom Model String...", value: "custom", family: "Custom" },
];

const OPENAI_PRESETS = [
  { label: "GPT-4o (Flagship Omnimodal, Recommended)", value: "gpt-4o", family: "OpenAI" },
  { label: "GPT-4o Mini (Fast & Cost-Efficient)", value: "gpt-4o-mini", family: "OpenAI" },
  { label: "o3-mini (High-Speed Advanced Reasoning)", value: "o3-mini", family: "OpenAI" },
  { label: "GPT-4 Turbo (128k Context Window)", value: "gpt-4-turbo", family: "OpenAI" },
  { label: "Custom OpenAI Model...", value: "custom", family: "Custom" },
];

const ANTHROPIC_PRESETS = [
  { label: "Claude 3.7 Sonnet (Hybrid Reasoning & Code, Recommended)", value: "claude-3-7-sonnet-20250219", family: "Anthropic" },
  { label: "Claude 3.5 Sonnet (High Intelligence)", value: "claude-3-5-sonnet-20241022", family: "Anthropic" },
  { label: "Claude 3.5 Haiku (Ultra Fast & Lightweight)", value: "claude-3-5-haiku-20241022", family: "Anthropic" },
  { label: "Custom Claude Model...", value: "custom", family: "Custom" },
];

const GEMINI_PRESETS = [
  { label: "Gemini 2.0 Flash (Next-Gen Multimodal, Recommended)", value: "gemini-2.0-flash", family: "Google" },
  { label: "Gemini 1.5 Pro (2M Context, Deep Reasoning)", value: "gemini-1.5-pro", family: "Google" },
  { label: "Gemini 1.5 Flash (Ultra Fast & Cost-Effective)", value: "gemini-1.5-flash", family: "Google" },
  { label: "Custom Gemini Model...", value: "custom", family: "Custom" },
];

function getPresetsForProvider(provider: AIProviderType) {
  switch (provider) {
    case "openai":
      return OPENAI_PRESETS;
    case "anthropic":
      return ANTHROPIC_PRESETS;
    case "gemini":
      return GEMINI_PRESETS;
    case "openrouter":
    default:
      return OPENROUTER_PRESETS;
  }
}

function getDefaultModelForProvider(provider: AIProviderType) {
  switch (provider) {
    case "openai":
      return "gpt-4o";
    case "anthropic":
      return "claude-3-7-sonnet-20250219";
    case "gemini":
      return "gemini-2.0-flash";
    case "openrouter":
    default:
      return "openai/gpt-oss-120b";
  }
}

export function AIKeyModal({ isOpen, onClose }: AIKeyModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("openai/gpt-oss-120b");
  const [customModel, setCustomModel] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [testResult, setTestResult] = useState<{
    valid?: boolean;
    provider?: string;
    label?: string;
    usage?: number;
    error?: string;
  } | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [manualProvider, setManualProvider] = useState<AIProviderType | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Determine effective key and detected provider
  const currentSavedKey = typeof window !== "undefined" ? getUserAIKey() : "";
  const effectiveKey = (apiKey.trim() || currentSavedKey).replace(/^["']|["']$/g, "");
  const autoProvider: AIProviderType = detectAIProvider(effectiveKey);
  const detectedProvider: AIProviderType = manualProvider || autoProvider;

  const activePresets = getPresetsForProvider(detectedProvider);

  useEffect(() => {
    if (isOpen) {
      const storedKey = getUserAIKey();
      const storedModel = getUserAIModel();
      setApiKey(storedKey);
      setManualProvider(null);

      const prov = detectAIProvider(storedKey);
      const presets = getPresetsForProvider(prov);

      if (storedModel) {
        const found = presets.find((m) => m.value === storedModel);
        if (found) {
          setModel(storedModel);
          setCustomModel("");
        } else {
          setModel("custom");
          setCustomModel(storedModel);
        }
      } else {
        setModel(getDefaultModelForProvider(prov));
        setCustomModel("");
      }
      setTestResult(null);
      setSavedSuccess(false);
      setIsDropdownOpen(false);
    }
  }, [isOpen]);

  const handleKeyChange = (val: string) => {
    setApiKey(val);
    setTestResult(null);

    const prevProv = detectedProvider;
    const nextAuto = detectAIProvider(val.trim() || currentSavedKey);
    // If auto detected a provider, clear manual override
    if (nextAuto !== "unknown") {
      setManualProvider(null);
    }
    const nextProv = nextAuto !== "unknown" ? nextAuto : (manualProvider || "openrouter");

    if (nextProv !== prevProv) {
      const defaultMod = getDefaultModelForProvider(nextProv);
      setModel(defaultMod);
      setCustomModel("");
    }
  };

  const handleSelectProvider = (prov: AIProviderType) => {
    setManualProvider(prov);
    setTestResult(null);
    const defaultMod = getDefaultModelForProvider(prov);
    setModel(defaultMod);
    setCustomModel("");
  };

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isDropdownOpen]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        if (isDropdownOpen) {
          setIsDropdownOpen(false);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDropdownOpen, onClose]);

  if (!isOpen) return null;

  const effectiveModel = model === "custom" ? customModel.trim() : model;

  const handleTestKey = async () => {
    const keyToTest = (apiKey.trim() || currentSavedKey).replace(/^["']|["']$/g, "");
    if (!keyToTest) {
      setTestResult({
        valid: false,
        error: "Please enter an API key to test.",
      });
      return;
    }

    try {
      setIsTesting(true);
      setTestResult(null);
      const res = await fetch("/api/ai/verify-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: keyToTest,
          model: effectiveModel,
          provider: detectedProvider !== "unknown" ? detectedProvider : undefined,
        }),
      });

      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({
        valid: false,
        error: err.message || "Network error while validating key",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    const trimmed = apiKey.trim().replace(/^["']|["']$/g, "");
    if (!trimmed) {
      clearUserAIKey();
      setSavedSuccess(true);
      setTimeout(() => {
        onClose();
      }, 700);
      return;
    }

    setUserAIKey(trimmed, effectiveModel);
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 700);
  };

  const handleResetToDefault = () => {
    clearUserAIKey();
    setApiKey("");
    setModel("openai/gpt-oss-120b");
    setCustomModel("");
    setTestResult(null);
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 700);
  };

  const maskKey = (key: string) => {
    if (!key || key.length < 10) return "••••••••";
    return key.slice(0, 8) + "•••••••••••••" + key.slice(-4);
  };

  const getProviderTitle = () => {
    switch (detectedProvider) {
      case "openai":
        return "OpenAI Models";
      case "anthropic":
        return "Claude Models";
      case "gemini":
        return "Google Gemini Models";
      case "openrouter":
      default:
        return "OpenRouter Multi-Model";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg rounded-[8px] border border-(--color-border) bg-(--color-card-bg) text-(--color-text) shadow-2xl transition-all duration-200 z-10 font-sans overflow-visible">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-(--color-border) rounded-t-[8px]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[6px] bg-(--color-primary)/10 border border-(--color-primary)/20 flex items-center justify-center text-(--color-primary) shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold leading-tight flex items-center gap-2 text-(--color-text)">
                Custom AI API Key
                {currentSavedKey && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-semibold">
                    ACTIVE
                  </span>
                )}
              </h3>
              <p className="text-xs text-(--color-text-muted) mt-0.5">
                Supports OpenRouter, OpenAI, Claude, and Gemini API keys.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-[6px] text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-surface) transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {/* Active Status Banner */}
          <div
            className={`p-3 rounded-[6px] border flex items-center justify-between text-xs ${
              currentSavedKey
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-(--color-surface) border-(--color-border) text-(--color-text-secondary)"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {currentSavedKey ? (
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <Cpu className="w-4 h-4 text-(--color-text-muted) shrink-0" />
              )}
              <div>
                <span className="font-semibold block text-(--color-text)">
                  {currentSavedKey
                    ? `${getProviderTitle()} Key is Active`
                    : "No API Key Configured"}
                </span>
                <span className="text-[11px] opacity-80 font-mono text-(--color-text-muted)">
                  {currentSavedKey
                    ? maskKey(currentSavedKey)
                    : "Enter your personal API key below to power all simulations"}
                </span>
              </div>
            </div>
            {currentSavedKey && (
              <button
                type="button"
                onClick={handleResetToDefault}
                className="text-[11px] font-semibold text-rose-500 hover:text-rose-400 underline cursor-pointer"
              >
                Clear / Reset
              </button>
            )}
          </div>

          {/* Supported Providers Badges / Selectors */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-(--color-text-muted) font-medium mr-1">Select Provider:</span>
            <button
              type="button"
              onClick={() => handleSelectProvider("openrouter")}
              className={`text-[10px] px-2 py-0.5 rounded-[4px] border font-mono transition-colors cursor-pointer ${
                detectedProvider === "openrouter"
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400 font-semibold shadow-xs"
                  : "bg-(--color-surface) border-(--color-border) text-(--color-text-muted) hover:text-(--color-text)"
              }`}
              title="Click to select OpenRouter"
            >
              OpenRouter
            </button>
            <button
              type="button"
              onClick={() => handleSelectProvider("openai")}
              className={`text-[10px] px-2 py-0.5 rounded-[4px] border font-mono transition-colors cursor-pointer ${
                detectedProvider === "openai"
                  ? "bg-sky-500/15 border-sky-500/30 text-sky-400 font-semibold shadow-xs"
                  : "bg-(--color-surface) border-(--color-border) text-(--color-text-muted) hover:text-(--color-text)"
              }`}
              title="Click to select OpenAI Direct"
            >
              OpenAI
            </button>
            <button
              type="button"
              onClick={() => handleSelectProvider("anthropic")}
              className={`text-[10px] px-2 py-0.5 rounded-[4px] border font-mono transition-colors cursor-pointer ${
                detectedProvider === "anthropic"
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-400 font-semibold shadow-xs"
                  : "bg-(--color-surface) border-(--color-border) text-(--color-text-muted) hover:text-(--color-text)"
              }`}
              title="Click to select Anthropic Claude"
            >
              Claude
            </button>
            <button
              type="button"
              onClick={() => handleSelectProvider("gemini")}
              className={`text-[10px] px-2 py-0.5 rounded-[4px] border font-mono transition-colors cursor-pointer ${
                detectedProvider === "gemini"
                  ? "bg-purple-500/15 border-purple-500/30 text-purple-400 font-semibold shadow-xs"
                  : "bg-(--color-surface) border-(--color-border) text-(--color-text-muted) hover:text-(--color-text)"
              }`}
              title="Click to select Google Gemini"
            >
              Gemini
            </button>
          </div>

          {/* API Key Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span>API Key</span>
                {detectedProvider === "openrouter" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-semibold flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" /> OpenRouter
                  </span>
                )}
                {detectedProvider === "openai" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25 font-semibold flex items-center gap-1">
                    <Cpu className="w-2.5 h-2.5" /> OpenAI Direct
                  </span>
                )}
                {detectedProvider === "anthropic" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-semibold flex items-center gap-1">
                    <Bot className="w-2.5 h-2.5" /> Claude (Anthropic)
                  </span>
                )}
                {detectedProvider === "gemini" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/25 font-semibold flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5" /> Google Gemini
                  </span>
                )}
              </div>
              <span className="text-[10px] text-(--color-text-muted) font-normal">
                Stored in your browser
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => handleKeyChange(e.target.value)}
                placeholder="sk-or-v1-... (OpenRouter), sk-... (OpenAI), sk-ant-... (Claude), or AIzaSy... (Gemini)"
                className="w-full bg-(--color-surface) border border-(--color-border) rounded-[6px] px-3.5 py-2.5 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-none focus:border-(--color-primary) font-mono pr-20 transition-colors"
              />
              <div className="absolute right-2 flex items-center gap-1">
                {apiKey && (
                  <button
                    type="button"
                    onClick={() => handleKeyChange("")}
                    className="px-1.5 py-0.5 rounded-[4px] text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-surface) text-[11px] transition-colors cursor-pointer"
                    title="Clear input"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="p-1 text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-surface) rounded-[4px] cursor-pointer transition-colors"
                  title={showKey ? "Hide key" : "Show key"}
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Provider Guidance */}
            {detectedProvider === "openrouter" && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>OpenRouter key detected: Gemini, Claude, GPT, and Llama are unlocked below.</span>
              </p>
            )}
            {detectedProvider === "openai" && (
              <p className="text-[11px] text-sky-600 dark:text-sky-400 font-medium flex items-center gap-1.5">
                <Cpu className="w-3 h-3 shrink-0" />
                <span>OpenAI direct key detected: Routed directly to OpenAI GPT-4o & reasoning endpoints.</span>
              </p>
            )}
            {detectedProvider === "anthropic" && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                <Bot className="w-3 h-3 shrink-0" />
                <span>Anthropic key detected: Routed directly to Claude 3.7 & 3.5 Sonnet endpoints.</span>
              </p>
            )}
            {detectedProvider === "gemini" && (
              <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium flex items-center gap-1.5">
                <Zap className="w-3 h-3 shrink-0" />
                <span>Google Gemini key detected: Routed directly to Gemini 2.0 Flash & 1.5 Pro.</span>
              </p>
            )}
            {detectedProvider === "unknown" && (
              <p className="text-[11px] text-(--color-text-muted)">
                Paste your <strong>OpenRouter</strong>, <strong>OpenAI</strong> (<code className="font-mono text-[10px]">sk-...</code>), <strong>Claude</strong> (<code className="font-mono text-[10px]">sk-ant-...</code>), or <strong>Gemini</strong> key.
              </p>
            )}
          </div>

          {/* Model Selector — Custom Dropdown */}
          <div className="space-y-1.5" ref={dropdownRef}>
            <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span>Model Selection</span>
                <span className="text-[10px] px-2 py-0.5 rounded-[4px] bg-(--color-primary)/10 text-(--color-primary) border border-(--color-primary)/25 font-semibold">
                  {getProviderTitle()}
                </span>
              </div>
              <span className="text-[10px] text-(--color-text-muted) font-normal font-mono">
                Default: {getDefaultModelForProvider(detectedProvider)}
              </span>
            </label>

            {/* Custom Dropdown Trigger */}
            <div className={`relative ${isDropdownOpen ? "z-40" : "z-10"}`}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                className={`w-full bg-(--color-surface) border rounded-[6px] px-3.5 py-2.5 text-xs text-(--color-text) flex items-center justify-between transition-colors cursor-pointer ${
                  isDropdownOpen
                    ? "border-(--color-primary)"
                    : "border-(--color-border) hover:border-(--color-primary)/50"
                }`}
                aria-haspopup="listbox"
                aria-expanded={isDropdownOpen}
              >
                <div className="flex items-center gap-2 truncate">
                  <Cpu className="w-3.5 h-3.5 text-(--color-text-muted) shrink-0" />
                  <span className="font-medium truncate">
                    {activePresets.find((p) => p.value === model)?.label || (model === "custom" ? "Custom Model String..." : model)}
                  </span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-(--color-text-muted) shrink-0 transition-transform duration-200 ${
                    isDropdownOpen ? "rotate-180 text-(--color-primary)" : ""
                  }`}
                />
              </button>

              {/* Custom Dropdown Popover */}
              {isDropdownOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 right-0 top-full mt-1.5 bg-(--color-card-bg) border border-(--color-border) rounded-[6px] shadow-2xl py-1 z-50 max-h-64 overflow-y-auto scrollbar-thin animate-fadeIn"
                >
                  {activePresets.map((p) => {
                    const isSelected = model === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setModel(p.value);
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-xs transition-colors cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "bg-(--color-primary)/10 text-(--color-primary) font-semibold"
                            : "text-(--color-text) hover:bg-(--color-surface)"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="block truncate">{p.label}</span>
                            {p.family && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded border border-(--color-border) bg-(--color-surface) text-(--color-text-muted) font-mono">
                                {p.family}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-(--color-text-muted) block font-normal font-mono truncate">
                            {p.value === "custom" ? "Specify your own model slug" : p.value}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-(--color-primary) shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Custom Model Input if custom selected */}
            {model === "custom" && (
              <input
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder={
                  detectedProvider === "openai"
                    ? "e.g. gpt-4o or o3-mini or gpt-4-turbo"
                    : detectedProvider === "anthropic"
                    ? "e.g. claude-3-7-sonnet-20250219 or claude-3-5-haiku-20241022"
                    : detectedProvider === "gemini"
                    ? "e.g. gemini-2.0-flash or gemini-1.5-pro"
                    : "e.g. anthropic/claude-3.7-sonnet or meta-llama/llama-3.3-70b-instruct"
                }
                className="w-full mt-2 bg-(--color-surface) border border-(--color-border) rounded-[6px] px-3.5 py-2 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-none focus:border-(--color-primary) font-mono transition-colors"
                autoFocus
              />
            )}
          </div>

          {/* Validation Feedback */}
          {testResult && (
            <div
              className={`p-3 rounded-[6px] border text-xs flex items-start gap-2.5 ${
                testResult.valid
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400"
              }`}
            >
              {testResult.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="leading-tight">
                <span className="font-semibold block">
                  {testResult.valid
                    ? `Verified successfully with ${testResult.provider || "Provider"}!`
                    : "Key Verification Failed"}
                </span>
                <span className="text-[11px] opacity-80 mt-0.5 block">
                  {testResult.valid
                    ? `Key Label: ${testResult.label || "Active"}${
                        testResult.usage !== undefined
                          ? ` · Total Usage: $${Number(testResult.usage).toFixed(4)}`
                          : ""
                      }`
                    : testResult.error || "Please check your key and try again."}
                </span>
              </div>
            </div>
          )}

          {savedSuccess && (
            <div className="p-3 rounded-[6px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>AI API settings saved successfully! Applying to all generations...</span>
            </div>
          )}
        </div>

        {/* Action Buttons Footer */}
        <div className="px-6 py-4 border-t border-(--color-border) flex items-center justify-between gap-3 bg-(--color-surface)/40 rounded-b-[8px]">
          <button
            type="button"
            onClick={handleTestKey}
            disabled={isTesting || (!apiKey.trim() && !currentSavedKey)}
            className="px-3.5 py-2 rounded-[6px] text-xs font-semibold border border-(--color-border) bg-(--color-surface) hover:bg-(--color-surface)/80 text-(--color-text) transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-2xs"
          >
            {isTesting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            )}
            <span>{isTesting ? "Testing..." : "Test Key"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-[6px] text-xs font-semibold text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-surface) transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="btn-experience-primary px-4 py-2 rounded-[6px] text-xs font-semibold cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Save & Apply</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
