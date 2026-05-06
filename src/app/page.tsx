"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowRight } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/dashboard");
      } else {
        setError(data.error || "Failed to sign up");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-(--color-bg) p-6">
      <div className="w-full max-w-md bg-(--color-surface) rounded-2xl border border-(--color-border) p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-(--color-text) mb-2">
            Create Account
          </h1>
          <p className="text-sm text-(--color-text-muted)">
            Join Synex Flow to get started
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-sm px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-(--color-text-muted) mb-2">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-(--color-bg) border border-(--color-border) rounded-lg px-4 py-3 text-sm text-(--color-text) focus:outline-none focus:border-(--color-primary) transition-colors"
              placeholder="John Doe"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-(--color-text-muted) mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-(--color-bg) border border-(--color-border) rounded-lg px-4 py-3 text-sm text-(--color-text) focus:outline-none focus:border-(--color-primary) transition-colors"
              placeholder="john@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-(--color-text-muted) mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-(--color-bg) border border-(--color-border) rounded-lg px-4 py-3 text-sm text-(--color-text) focus:outline-none focus:border-(--color-primary) transition-colors"
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-(--color-text-muted) mb-2">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-(--color-bg) border border-(--color-border) rounded-lg px-4 py-3 text-sm text-(--color-text) focus:outline-none focus:border-(--color-primary) transition-colors"
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-(--color-primary) text-(--color-bg) rounded-lg px-4 py-3 text-sm font-semibold mt-4 flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Create Account"
            )}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="text-center text-sm text-(--color-text-muted) mt-8">
          Already have an account?{" "}
          <Link
            href="/auth/signin"
            className="text-(--color-primary) hover:underline font-semibold"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
