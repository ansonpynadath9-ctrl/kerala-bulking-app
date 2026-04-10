"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
        <p className="text-sm tracking-wide text-zinc-400">Loading profile...</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto w-full max-w-md px-6 py-14"
    >
      {/* Header */}
      <h1 className="text-2xl font-bold tracking-wide text-white sm:text-3xl">
        User Profile
      </h1>
      <p className="mt-2 text-sm tracking-wide text-zinc-400">{email}</p>

      {/* Bulking targets */}
      <div className="mt-10 rounded-xl border border-zinc-800 p-8 transition-all duration-300 hover:border-zinc-700 hover:shadow-[0_0_15px_rgba(255,255,255,0.03)]">
        <h2 className="text-lg font-semibold tracking-wide text-white">
          Your Bulking Targets
        </h2>

        {profile ? (
          <>
            <div className="mt-6 grid grid-cols-2 gap-5">
              <div className="rounded-lg border border-zinc-800 p-5 text-center">
                <p className="text-3xl font-bold tracking-tight text-white">
                  {profile.target_calories}
                </p>
                <p className="mt-2 text-xs font-medium uppercase tracking-widest text-zinc-400">
                  Daily Calories
                </p>
              </div>

              <div className="rounded-lg border border-zinc-800 p-5 text-center">
                <p className="text-3xl font-bold tracking-tight text-white">
                  {profile.target_protein}g
                </p>
                <p className="mt-2 text-xs font-medium uppercase tracking-widest text-zinc-400">
                  Daily Protein
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-6 w-full rounded-lg border border-zinc-800 px-4 py-2.5 text-sm font-medium tracking-wide text-zinc-400 transition-all duration-200 hover:border-zinc-600 hover:text-white"
            >
              Reset Goals
            </button>
          </>
        ) : (
          <div className="mt-5">
            <p className="text-sm tracking-wide text-zinc-400">
              You haven&apos;t set your bulking targets yet.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-4 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold tracking-wide text-black transition-all duration-200 hover:bg-zinc-200"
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
        className="mt-8 w-full rounded-lg border border-zinc-800 px-4 py-2.5 text-sm font-medium tracking-wide text-zinc-400 transition-all duration-200 hover:border-red-900 hover:text-red-400 disabled:opacity-50"
      >
        {signingOut ? "Signing out..." : "Sign Out"}
      </button>
    </motion.div>
  );
}
