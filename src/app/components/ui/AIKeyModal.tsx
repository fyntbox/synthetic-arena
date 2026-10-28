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
  ExternalLink,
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

const OPENROUTER_PRESETS = [
  { label: "Gemini 2.0 Flash (Fast & Free)", value: "google/gemini-2.0-flash-exp:free", family: "Google" },
  { label: "Claude 3.5 Sonnet (High Accuracy)", value: "anthropic/claude-3.5-sonnet", family: "Anthropic" },
  { label: "GPT-OSS 120B (Default)", value: "openai/gpt-oss-120b", family: "OpenAI" },
  { label: "Llama 3.3 70B (Open-Source)", value: "meta-llama/llama-3.3-70b-instruct", family: "Meta" },
  { label: "GPT-4o Mini", value: "openai/gpt-4o-mini", family: "OpenAI" },
  { label: "GPT-4o (High Intelligence)", value: "openai/gpt-4o", family: "OpenAI" },
  { label: "Custom Model String...", value: "custom", family: "Custom" },
];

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

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Determine effective key and detected provider
  const currentSavedKey = typeof window !== "undefined" ? getUserAIKey() : "";
  const effectiveKey = (apiKey.trim() || currentSavedKey).replace(/^["']|["']$/g, "");
  const detectedProvider: AIProviderType = detectAIProvider(effectiveKey);
  const isUnsupportedDirectKey =
    detectedProvider === "openai" ||
    detectedProvider === "anthropic" ||
    detectedProvider === "gemini";

  useEffect(() => {
    if (isOpen) {
      const storedKey = getUserAIKey();
      const storedModel = getUserAIModel();
      setApiKey(storedKey);

      if (storedModel) {
        const found = OPENROUTER_PRESETS.find((m) => m.value === storedModel);
        if (found) {
          setModel(storedModel);
          setCustomModel("");
        } else {
          setModel("custom");
          setCustomModel(storedModel);
        }
      } else {
        setModel("openai/gpt-oss-120b");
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
        error: "Please enter an OpenRouter API key to test.",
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

    if (isUnsupportedDirectKey) {
      setTestResult({
        valid: false,
        error:
          detectedProvider === "openai"
            ? "Direct OpenAI keys are not supported. Please use an OpenRouter API key (sk-or-v1-...)."
            : `Direct ${detectedProvider === "anthropic" ? "Anthropic" : "Gemini"} keys are not supported. Please use an OpenRouter key.`,
      });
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
                OpenRouter API Key
                {currentSavedKey && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-semibold">
                    ACTIVE
                  </span>
                )}
              </h3>
              <p className="text-xs text-(--color-text-muted) mt-0.5">
                Use your personal OpenRouter key for all simulations & artifact generation.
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
                    ? "OpenRouter API Key is Active"
                    : "No API Key Configured"}
                </span>
                <span className="text-[11px] opacity-80 font-mono text-(--color-text-muted)">
                  {currentSavedKey
                    ? maskKey(currentSavedKey)
                    : "Enter your personal OpenRouter API key below to start simulations"}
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

          {/* API Key Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span>OpenRouter API Key</span>
                {detectedProvider === "openrouter" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-semibold flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" /> OpenRouter Key
                  </span>
                )}
                {detectedProvider === "openai" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-semibold">
                    OpenAI Direct (Unsupported)
                  </span>
                )}
                {detectedProvider === "anthropic" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-semibold">
                    Anthropic (Unsupported)
                  </span>
                )}
                {detectedProvider === "gemini" && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[4px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-semibold">
                    Gemini Direct (Unsupported)
                  </span>
                )}
              </div>
              <span className="text-[10px] text-(--color-text-muted) font-normal">
                Stored in your local browser
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => handleKeyChange(e.target.value)}
                placeholder="sk-or-v1-..."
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

            {/* Provider Context Guidance */}
            {detectedProvider === "openrouter" && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>OpenRouter key detected: Gemini, Claude, GPT, and Llama are unlocked below.</span>
              </p>
            )}
            {detectedProvider === "unknown" && (
              <p className="text-[11px] text-(--color-text-muted)">
                Paste your <strong>OpenRouter API key</strong> (<code className="font-mono text-[10px]">sk-or-v1-...</code>) to access OpenAI, Claude, Gemini &amp; open-source models.
              </p>
            )}
          </div>

          {/* Unsupported Direct Key Guidance Banner */}
          {isUnsupportedDirectKey && (
            <div className="p-3 rounded-[6px] border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
              <div className="leading-tight">
                <span className="font-semibold block">
                  {detectedProvider === "openai"
                    ? "Direct OpenAI Key Detected (Unsupported)"
                    : detectedProvider === "anthropic"
                    ? "Anthropic Direct Key Detected (Unsupported)"
                    : "Google Gemini Direct Key Detected (Unsupported)"}
                </span>
                <span className="text-[11px] opacity-90 block mt-1 leading-relaxed">
                  This application routes all AI operations exclusively through{" "}
                  <strong>OpenRouter</strong>. Direct{" "}
                  {detectedProvider === "openai"
                    ? "OpenAI"
                    : detectedProvider === "anthropic"
                    ? "Claude"
                    : "Gemini"}{" "}
                  API keys are not supported. You can run OpenAI (GPT-4o, GPT-OSS 120B), Claude, Gemini, and open-source models with an OpenRouter API key from{" "}
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-semibold hover:text-amber-600 dark:hover:text-amber-200 inline-flex items-center gap-0.5"
                  >
                    openrouter.ai/keys <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                  .
                </span>
              </div>
            </div>
          )}

          {/* Model Selector — Custom Dropdown */}
          {!isUnsupportedDirectKey && (
            <div className="space-y-1.5" ref={dropdownRef}>
              <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>Model Selection</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-[4px] bg-(--color-primary)/10 text-(--color-primary) border border-(--color-primary)/25 font-semibold">
                    OpenRouter Models
                  </span>
                </div>
                <span className="text-[10px] text-(--color-text-muted) font-normal">
                  Default: openai/gpt-oss-120b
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
                      {OPENROUTER_PRESETS.find((p) => p.value === model)?.label || (model === "custom" ? "Custom Model String..." : model)}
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
                    {OPENROUTER_PRESETS.map((p) => {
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
                              {p.value === "custom" ? "Specify your own provider/model slug" : p.value}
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
                  placeholder="e.g. meta-llama/llama-3.3-70b-instruct or deepseek/deepseek-chat"
                  className="w-full mt-2 bg-(--color-surface) border border-(--color-border) rounded-[6px] px-3.5 py-2 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-none focus:border-(--color-primary) font-mono transition-colors"
                  autoFocus
                />
              )}
            </div>
          )}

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
                    ? "Verified successfully with OpenRouter!"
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
              <span>OpenRouter API settings saved successfully! Applying to all generations...</span>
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
