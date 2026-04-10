"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Profile {
  target_calories: number;
  target_protein: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      setEmail(session.user.email ?? "");

      const { data } = await supabase
        .from("profiles")
        .select("target_calories, target_protein")
        .eq("id", session.user.id)
        .single();

      if (data?.target_calories && data?.target_protein) {
        setProfile(data as Profile);
      }

      setLoading(false);
    }

    init();
  }, [router]);

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/");
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-foreground/50">Loading profile…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      {/* Header */}
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        User Profile
      </h1>
      <p className="mt-1 text-sm text-foreground/60">{email}</p>

      {/* Bulking targets */}
      <div className="mt-8 rounded-xl border border-emerald-500/30 bg-emerald-50 p-6 dark:bg-emerald-950/30">
        <h2 className="text-lg font-semibold text-emerald-800 dark:text-emerald-300">
          Your Bulking Targets
        </h2>

        {profile ? (
          <>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-white/80 p-4 text-center shadow-sm dark:bg-white/5">
                <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                  {profile.target_calories}
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-emerald-600/70 dark:text-emerald-400/60">
                  Daily Calories
                </p>
              </div>

              <div className="rounded-lg bg-white/80 p-4 text-center shadow-sm dark:bg-white/5">
                <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                  {profile.target_protein}g
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-emerald-600/70 dark:text-emerald-400/60">
                  Daily Protein
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-5 w-full rounded-lg border border-emerald-500/30 px-4 py-2.5 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-100/60 dark:text-emerald-300 dark:hover:bg-emerald-900/30"
            >
              Reset Goals
            </button>
          </>
        ) : (
          <div className="mt-4">
            <p className="text-sm text-emerald-700/80 dark:text-emerald-400/70">
              You haven&apos;t set your bulking targets yet.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Calculate Your Targets
            </button>
          </div>
        )}
      </div>

      {/* Sign out */}
      <button
        type="button"
        disabled={signingOut}
        onClick={handleSignOut}
        className="mt-8 w-full rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
      >
        {signingOut ? "Signing out…" : "Sign Out"}
      </button>
    </div>
  );
}
