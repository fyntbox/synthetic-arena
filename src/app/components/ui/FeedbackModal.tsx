"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { MessageSquare, X, Send, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
}

export function FeedbackModal({ isOpen, onClose, isDark = true }: FeedbackModalProps) {
  const [mounted, setMounted] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setFeedback("");
      setEmail("");
      setStatus("idle");
      setErrorMessage("");
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (isOpen && mounted) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [isOpen, mounted]);

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = feedback.trim();
    if (!trimmed) return;

    try {
      setIsSubmitting(true);
      setStatus("idle");
      setErrorMessage("");

      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedback: trimmed,
          email: email.trim() || undefined,
          pageUrl: typeof window !== "undefined" ? window.location.href : "",
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit feedback. Please try again.");
      }

      setStatus("success");
      setTimeout(() => {
        onClose();
      }, 1600);
    } catch (err: any) {
      setStatus("error");
      setErrorMessage(err.message || "Failed to submit feedback. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      {/* Full-screen Dark Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={!isSubmitting ? onClose : undefined}
      />

      {/* Center Modal Dialog */}
      <div className="relative w-full max-w-lg rounded-xl border border-(--color-border) bg-(--color-card-bg) shadow-2xl transition-all animate-scaleUp z-10 font-sans overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between p-6 border-b border-(--color-border)">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-(--color-primary)/10 border border-(--color-primary)/20 flex items-center justify-center text-(--color-primary) shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-(--color-text) leading-tight">
                Share Your Feedback
              </h3>
              <p className="text-xs text-(--color-text-muted) mt-0.5">
                Your thoughts, bug reports, and ideas directly shape Synex Flow.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-md text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-surface) transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body Form */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {/* Status Feedback Banners */}
            {status === "success" && (
              <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs flex items-center gap-2.5 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="font-medium">
                  Thank you! Your feedback has been sent directly to our team.
                </span>
              </div>
            )}

            {status === "error" && (
              <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs flex items-center gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{errorMessage}</span>
              </div>
            )}

            {/* Textarea Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
                <span>Feedback Message</span>
                <span className="text-[10px] text-rose-400 font-medium">Required</span>
              </label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="What's working well? What needs improvement, or what features would help your workflow?"
                rows={5}
                required
                disabled={isSubmitting || status === "success"}
                className="w-full bg-(--color-surface) border border-(--color-border) rounded-lg p-3 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-none focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary)/30 transition-all resize-y leading-relaxed"
                autoFocus
              />
            </div>

            {/* Optional Email Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-(--color-text) flex items-center justify-between">
                <span>Your Email Address</span>
                <span className="text-[10px] text-(--color-text-muted) font-normal">Optional</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com (if you'd like us to respond)"
                disabled={isSubmitting || status === "success"}
                className="w-full bg-(--color-surface) border border-(--color-border) rounded-lg px-3 py-2 text-xs text-(--color-text) placeholder:text-(--color-text-muted) focus:outline-none focus:border-(--color-primary) focus:ring-1 focus:ring-(--color-primary)/30 transition-all"
              />
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-(--color-border) bg-(--color-surface)/30">
            <span className="text-[11px] text-(--color-text-muted)">
              Sent to: <span className="font-mono text-(--color-text-secondary)">vigneshgg13041998@gmail.com</span>
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg border border-(--color-border) bg-(--color-surface) text-xs font-semibold text-(--color-text) hover:bg-(--color-surface)/80 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !feedback.trim() || status === "success"}
                className="px-5 py-2 rounded-lg text-xs font-semibold bg-(--color-primary) text-(--color-bg) hover:opacity-90 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : status === "success" ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-(--color-bg)" />
                    <span>Sent!</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Feedback</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

