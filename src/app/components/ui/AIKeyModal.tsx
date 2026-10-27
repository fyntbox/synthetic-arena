"use client";

import React, { useState, useEffect } from "react";
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  Cpu,
} from "lucide-react";
import {
  getUserAIKey,
  getUserAIModel,
  setUserAIKey,
  clearUserAIKey,
} from "../../lib/clientAIKey";

interface AIKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
}

const MODEL_PRESETS = [
  { label: "GPT-OSS 120B (Default)", value: "openai/gpt-oss-120b" },
  { label: "Gemini 2.0 Flash (Fast & Free)", value: "google/gemini-2.0-flash-exp:free" },
  { label: "Claude 3.5 Sonnet (High Accuracy)", value: "anthropic/claude-3.5-sonnet" },
  { label: "Llama 3.3 70B (Open-Source)", value: "meta-llama/llama-3.3-70b-instruct" },
  { label: "GPT-4o Mini (OpenAI)", value: "openai/gpt-4o-mini" },
  { label: "Custom Model String...", value: "custom" },
];

export function AIKeyModal({ isOpen, onClose, isDark = true }: AIKeyModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("openai/gpt-oss-120b");
  const [customModel, setCustomModel] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    valid?: boolean;
    provider?: string;
    label?: string;
    usage?: number;
    error?: string;
  } | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const storedKey = getUserAIKey();
      const storedModel = getUserAIModel();
      setApiKey(storedKey);
      if (storedModel) {
        const found = MODEL_PRESETS.find((m) => m.value === storedModel);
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
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentSavedKey = getUserAIKey();
  const effectiveModel = model === "custom" ? customModel.trim() : model;

  const handleTestKey = async () => {
    const keyToTest = apiKey.trim() || currentSavedKey;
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
    const trimmed = apiKey.trim();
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className={`relative w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden transition-all duration-200 z-10 ${
          isDark
            ? "bg-[#111318] border-white/10 text-white"
            : "bg-white border-black/10 text-black"
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-(--color-border)">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold leading-tight flex items-center gap-2">
                Custom AI API Key
                {currentSavedKey && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
                    ACTIVE
                  </span>
                )}
              </h3>
              <p className="text-xs text-(--color-text-muted) mt-0.5">
                Use your personal AI key for all simulation & artifact generation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-(--color-text-muted) hover:text-(--color-text) hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* Active Status Banner */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
              currentSavedKey
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                : "bg-white/5 border-white/10 text-(--color-text-secondary)"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {currentSavedKey ? (
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Cpu className="w-4 h-4 text-(--color-text-muted) shrink-0" />
              )}
              <div>
                <span className="font-semibold block">
                  {currentSavedKey
                    ? "Personal API Key is Active"
                    : "Using Server Default Key (.env)"}
                </span>
                <span className="text-[11px] opacity-80 font-mono">
                  {currentSavedKey
                    ? maskKey(currentSavedKey)
                    : "OpenRouter default (openai/gpt-oss-120b)"}
                </span>
              </div>
            </div>
            {currentSavedKey && (
              <button
                type="button"
                onClick={handleResetToDefault}
                className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 underline cursor-pointer"
              >
                Clear / Reset
              </button>
            )}
          </div>

          {/* API Key Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
              <span>Your API Key</span>
              <span className="text-[10px] text-(--color-text-muted) font-normal">
                Stored securely in your local browser
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setTestResult(null);
                }}
                placeholder="sk-or-v1-... or sk-..."
                className="w-full bg-(--color-card-bg) border border-(--color-border) rounded-xl px-3.5 py-2.5 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-hidden focus:border-indigo-500 font-mono pr-20"
              />
              <div className="absolute right-2 flex items-center gap-1">
                {apiKey && (
                  <button
                    type="button"
                    onClick={() => setApiKey("")}
                    className="p-1 rounded text-(--color-text-muted) hover:text-(--color-text) text-[11px]"
                    title="Clear input"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="p-1 text-(--color-text-muted) hover:text-(--color-text) rounded cursor-pointer"
                  title={showKey ? "Hide key" : "Show key"}
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-(--color-text-muted)">
              Paste your OpenRouter API key or OpenAI key.
            </p>
          </div>

          {/* Model Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
              <span>Model Selection (Optional)</span>
              <span className="text-[10px] text-(--color-text-muted) font-normal">
                Default: openai/gpt-oss-120b
              </span>
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full bg-(--color-card-bg) border border-(--color-border) rounded-xl px-3.5 py-2.5 text-xs text-(--color-text) focus:outline-hidden focus:border-indigo-500 cursor-pointer"
            >
              {MODEL_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>

            {model === "custom" && (
              <input
                type="text"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="e.g. meta-llama/llama-3.1-405b-instruct"
                className="w-full mt-2 bg-(--color-card-bg) border border-(--color-border) rounded-xl px-3.5 py-2 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-hidden focus:border-indigo-500 font-mono"
              />
            )}
          </div>

          {/* Validation Feedback */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 animate-fadeIn ${
                testResult.valid
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-300"
              }`}
            >
              {testResult.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="leading-tight">
                <span className="font-semibold block">
                  {testResult.valid
                    ? `Verified successfully with ${testResult.provider || "OpenRouter"}!`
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
            <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-400" />
              <span>AI API settings saved successfully! Applying to all generations...</span>
            </div>
          )}
        </div>

        {/* Action Buttons Footer */}
        <div className="px-6 py-4 border-t border-(--color-border) flex items-center justify-between gap-3 bg-(--color-surface)/50">
          <button
            type="button"
            onClick={handleTestKey}
            disabled={isTesting || (!apiKey.trim() && !currentSavedKey)}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-(--color-border) hover:bg-white/5 transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer text-(--color-text)"
          >
            {isTesting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            )}
            <span>{isTesting ? "Testing..." : "Test Key"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-(--color-text-muted) hover:text-(--color-text) transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md shadow-indigo-600/20 cursor-pointer flex items-center gap-1.5"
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
