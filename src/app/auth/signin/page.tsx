"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, LogIn } from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/dashboard");
      } else {
        setError(data.error || "Failed to sign in");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setEmail("demo@example.com");
    setPassword("password123");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "demo@example.com",
          password: "password123",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push("/dashboard");
      } else {
        setError(data.error || "Failed to sign in");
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
            Welcome Back
          </h1>
          <p className="text-sm text-(--color-text-muted)">
            Sign in to Synex Flow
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
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-(--color-primary) text-(--color-bg) rounded-lg px-4 py-3 text-sm font-semibold mt-4 flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Sign In"}
            {!loading && <LogIn className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-(--color-border)">
          <button
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full bg-(--color-surface) border border-(--color-border) text-(--color-text) rounded-lg px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-(--color-border)/20 disabled:opacity-50 transition-all"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Sign in with Demo Account"
            )}
          </button>
        </div>

        <p className="text-center text-sm text-(--color-text-muted) mt-8">
          Don&apos;t have an account?{" "}
          <Link
            href="/"
            className="text-(--color-primary) hover:underline font-semibold"
          >
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
