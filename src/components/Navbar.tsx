"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/track", label: "Track Food" },
  { href: "/plans", label: "Student Plans" },
];

export default function Navbar() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setMenuOpen(false);
    router.push("/login");
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-zinc-800/60 bg-black/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="text-lg font-bold tracking-wide text-white"
        >
          Kerala Bulking
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-sm font-medium tracking-wide text-zinc-400 transition-colors duration-200 hover:text-white"
              >
                {link.label}
              </Link>
            </li>
          ))}

          {user ? (
            <>
              <li>
                <Link
                  href="/profile"
                  className="text-sm font-medium tracking-wide text-zinc-400 transition-colors duration-200 hover:text-white"
                >
                  Profile
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-lg border border-zinc-800 px-3.5 py-1.5 text-sm font-medium tracking-wide text-zinc-400 transition-all duration-200 hover:border-zinc-600 hover:text-white"
                >
                  Sign Out
                </button>
              </li>
            </>
          ) : (
            <li>
              <Link
                href="/login"
                className="rounded-lg bg-white px-3.5 py-1.5 text-sm font-medium tracking-wide text-black transition-all duration-200 hover:bg-zinc-200"
              >
                Sign In
              </Link>
            </li>
          )}
        </ul>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md p-2 text-zinc-400 transition-colors duration-200 hover:text-white md:hidden"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            {menuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <ul className="border-t border-zinc-800/60 px-6 pb-5 pt-2 md:hidden">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block py-2.5 text-sm font-medium tracking-wide text-zinc-400 transition-colors duration-200 hover:text-white"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            </li>
          ))}

          {user ? (
            <>
              <li>
                <Link
                  href="/profile"
                  className="block py-2.5 text-sm font-medium tracking-wide text-zinc-400 transition-colors duration-200 hover:text-white"
                  onClick={() => setMenuOpen(false)}
                >
                  Profile
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-2 w-full rounded-lg border border-zinc-800 py-2.5 text-sm font-medium tracking-wide text-zinc-400 transition-all duration-200 hover:border-zinc-600 hover:text-white"
                >
                  Sign Out
                </button>
              </li>
            </>
          ) : (
            <li>
              <Link
                href="/login"
                className="mt-2 block rounded-lg bg-white py-2.5 text-center text-sm font-medium tracking-wide text-black transition-all duration-200 hover:bg-zinc-200"
                onClick={() => setMenuOpen(false)}
              >
                Sign In
              </Link>
            </li>
          )}
        </ul>
      )}
    </nav>
  );
}
