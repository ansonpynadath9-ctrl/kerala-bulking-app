"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const inputClass =
  "w-full rounded-lg border border-zinc-800 bg-transparent px-3.5 py-2.5 text-sm text-white tracking-wide transition-colors duration-200 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/track");
  }

  async function handleSignUp() {
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error } = await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage(
      "Account created! Check your email to confirm, then sign in.",
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-20">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-2xl font-bold tracking-wide text-white sm:text-3xl">
          Welcome Back
        </h1>
        <p className="mt-3 text-center text-sm tracking-wide text-zinc-400">
          Sign in to track your Kerala bulking journey
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSignIn();
          }}
          className="mt-10 rounded-xl border border-zinc-800 p-8 transition-all duration-300 hover:border-zinc-700 hover:shadow-[0_0_15px_rgba(255,255,255,0.03)]"
        >
          <div className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium tracking-wide text-zinc-400"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`mt-2 ${inputClass}`}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium tracking-wide text-zinc-400"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`mt-2 ${inputClass}`}
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-900/50 px-4 py-2.5 text-sm tracking-wide text-red-400">
                {error}
              </p>
            )}

            {message && (
              <p className="rounded-lg border border-emerald-900/50 px-4 py-2.5 text-sm tracking-wide text-emerald-400">
                {message}
              </p>
            )}

            <div className="flex gap-3 pt-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold tracking-wide text-black transition-all duration-200 hover:bg-zinc-200 disabled:opacity-50"
              >
                {loading ? "Please wait..." : "Sign In"}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleSignUp}
                className="flex-1 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm font-semibold tracking-wide text-zinc-400 transition-all duration-200 hover:border-zinc-600 hover:text-white disabled:opacity-50"
              >
                Sign Up
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
