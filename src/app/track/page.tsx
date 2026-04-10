"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { FoodItem } from "@/types/food";

const DEFAULT_CALORIE_TARGET = 2500;
const DEFAULT_PROTEIN_TARGET = 120;

interface DailyLogRow {
  id: number;
  servings: number;
  food_items: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    name: string;
  };
}

interface DailySummary {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  entryCount: number;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function TrackPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [calorieTarget, setCalorieTarget] = useState(DEFAULT_CALORIE_TARGET);
  const [proteinTarget, setProteinTarget] = useState(DEFAULT_PROTEIN_TARGET);
  const [hasProfile, setHasProfile] = useState(true); // assume true until loaded

  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [summary, setSummary] = useState<DailySummary>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    entryCount: 0,
  });

  const fetchTodaySummary = useCallback(
    async (uid: string) => {
      const today = todayISO();
      const { data, error } = await supabase
        .from("daily_logs")
        .select(
          "id, servings, food_items(calories, protein, carbs, fats, name)",
        )
        .eq("logged_date", today)
        .eq("user_id", uid);

      if (error || !data) return;

      const rows = data as unknown as DailyLogRow[];
      const totals = rows.reduce(
        (acc, row) => ({
          calories: acc.calories + row.food_items.calories * row.servings,
          protein: acc.protein + row.food_items.protein * row.servings,
          carbs: acc.carbs + row.food_items.carbs * row.servings,
          fats: acc.fats + row.food_items.fats * row.servings,
          entryCount: acc.entryCount + 1,
        }),
        { calories: 0, protein: 0, carbs: 0, fats: 0, entryCount: 0 },
      );

      setSummary({
        calories: Math.round(totals.calories),
        protein: Math.round(totals.protein),
        carbs: Math.round(totals.carbs),
        fats: Math.round(totals.fats),
        entryCount: totals.entryCount,
      });
    },
    [],
  );

  useEffect(() => {
    async function init() {
      // Auth guard
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      setUserId(session.user.id);

      // Fetch user profile targets
      const { data: profile } = await supabase
        .from("profiles")
        .select("target_calories, target_protein")
        .eq("id", session.user.id)
        .single();

      if (profile?.target_calories && profile?.target_protein) {
        setCalorieTarget(profile.target_calories);
        setProteinTarget(profile.target_protein);
        setHasProfile(true);
      } else {
        setHasProfile(false);
      }

      // Fetch food catalogue
      const { data, error } = await supabase
        .from("food_items")
        .select("id, name, calories, protein, carbs, fats, is_budget_friendly")
        .order("name");

      if (error) {
        setError(error.message);
      } else {
        setFoods(data as FoodItem[]);
      }
      setLoading(false);

      // Fetch today's logs for this user
      fetchTodaySummary(session.user.id);
    }

    init();
  }, [router, fetchTodaySummary]);

  const filtered = foods.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase()),
  );

  function handleSelect(food: FoodItem) {
    if (selectedFood?.id === food.id) {
      setSelectedFood(null);
    } else {
      setSelectedFood(food);
      setQuantity(1);
    }
  }

  async function handleAddToLog() {
    if (!selectedFood || !userId || submitting) return;

    setSubmitting(true);

    const { error } = await supabase.from("daily_logs").insert({
      food_item_id: selectedFood.id,
      servings: quantity,
      logged_date: todayISO(),
      user_id: userId,
    });

    setSubmitting(false);

    if (error) {
      setToast(`Error: ${error.message}`);
      setTimeout(() => setToast(null), 4000);
      return;
    }

    const foodName = selectedFood.name;
    setSelectedFood(null);
    setQuantity(1);

    setToast(`${foodName} (x${quantity}) added to your daily log!`);
    setTimeout(() => setToast(null), 3000);

    fetchTodaySummary(userId);
  }

  const caloriePct = Math.min(100, (summary.calories / calorieTarget) * 100);
  const proteinPct = Math.min(100, (summary.protein / proteinTarget) * 100);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 pb-48">
      {/* Today's Summary */}
      <div className="rounded-xl border border-foreground/10 bg-background p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold tracking-tight">
            Today&apos;s Summary
          </h2>
          <span className="text-xs text-foreground/50">
            {summary.entryCount} {summary.entryCount === 1 ? "entry" : "entries"} logged
          </span>
        </div>

        {!hasProfile && (
          <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <p className="font-medium">No profile targets set</p>
            <p className="mt-0.5 text-amber-700/80 dark:text-amber-400/70">
              Calculate your bulking targets on the{" "}
              <a href="/" className="font-semibold underline underline-offset-2">
                Home page
              </a>{" "}
              first! Using defaults for now.
            </p>
          </div>
        )}

        {/* Calories bar */}
        <div className="mt-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">Calories</span>
            <span className="text-foreground/60">
              <span className="font-bold text-foreground">
                {summary.calories}
              </span>{" "}
              / {calorieTarget} kcal
            </span>
          </div>
          <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-foreground/10">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${caloriePct}%` }}
            />
          </div>
        </div>

        {/* Protein bar */}
        <div className="mt-3">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">Protein</span>
            <span className="text-foreground/60">
              <span className="font-bold text-foreground">
                {summary.protein}g
              </span>{" "}
              / {proteinTarget}g
            </span>
          </div>
          <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-foreground/10">
            <div
              className="h-full rounded-full bg-blue-500 transition-all duration-500"
              style={{ width: `${proteinPct}%` }}
            />
          </div>
        </div>

        {/* Carbs & Fats row */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-foreground/[0.04] px-3 py-2 text-center">
            <p className="text-lg font-bold">
              {summary.carbs}
              <span className="text-xs font-normal text-foreground/50">g</span>
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/50">
              Carbs
            </p>
          </div>
          <div className="rounded-lg bg-foreground/[0.04] px-3 py-2 text-center">
            <p className="text-lg font-bold">
              {summary.fats}
              <span className="text-xs font-normal text-foreground/50">g</span>
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wide text-foreground/50">
              Fats
            </p>
          </div>
        </div>
      </div>

      <h1 className="mt-8 text-2xl font-bold tracking-tight sm:text-3xl">
        Track Food
      </h1>
      <p className="mt-1 text-sm text-foreground/60">
        Search and browse Kerala foods to track your daily intake.
      </p>

      {/* Search bar */}
      <div className="relative mt-6">
        <svg
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
          />
        </svg>
        <input
          type="text"
          placeholder="Search foods…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-foreground/20 bg-background py-2.5 pl-10 pr-4 text-sm shadow-sm transition-colors placeholder:text-foreground/40 focus:border-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/30"
        />
      </div>

      {/* States */}
      {loading && (
        <p className="mt-10 text-center text-sm text-foreground/50">
          Loading foods…
        </p>
      )}

      {error && (
        <p className="mt-10 text-center text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="mt-10 text-center text-sm text-foreground/50">
          {search ? "No foods match your search." : "No food items found."}
        </p>
      )}

      {/* Food cards */}
      <ul className="mt-6 space-y-3">
        {filtered.map((food) => {
          const isSelected = selectedFood?.id === food.id;
          return (
            <li
              key={food.id}
              role="button"
              tabIndex={0}
              onClick={() => handleSelect(food)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSelect(food);
                }
              }}
              className={`cursor-pointer rounded-xl border-2 p-4 shadow-sm transition-all hover:shadow-md ${
                isSelected
                  ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30 dark:bg-emerald-950/20"
                  : "border-transparent bg-background"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold leading-tight">
                  {food.name}
                </h3>

                {food.is_budget_friendly && (
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                    Student Budget
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                <MacroCell label="Calories" value={food.calories} unit="kcal" />
                <MacroCell label="Protein" value={food.protein} unit="g" />
                <MacroCell label="Carbs" value={food.carbs} unit="g" />
                <MacroCell label="Fats" value={food.fats} unit="g" />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Bottom log panel */}
      {selectedFood && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-foreground/10 bg-background/95 px-4 py-4 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] backdrop-blur-sm">
          <div className="mx-auto flex max-w-2xl flex-col gap-4 sm:flex-row sm:items-end">
            {/* Food name + quantity */}
            <div className="flex-1">
              <p className="text-sm font-semibold">{selectedFood.name}</p>
              <label
                htmlFor="quantity"
                className="mt-1.5 block text-xs text-foreground/60"
              >
                Quantity / Servings
              </label>
              <input
                id="quantity"
                type="number"
                min={0.5}
                step={0.5}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(0.5, Number(e.target.value)))
                }
                className="mt-1 w-24 rounded-lg border border-foreground/20 bg-background px-3 py-2 text-sm shadow-sm focus:border-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/30"
              />
            </div>

            {/* Dynamic macros */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <MacroCell
                label="Calories"
                value={Math.round(selectedFood.calories * quantity)}
                unit="kcal"
              />
              <MacroCell
                label="Protein"
                value={Math.round(selectedFood.protein * quantity)}
                unit="g"
              />
              <MacroCell
                label="Carbs"
                value={Math.round(selectedFood.carbs * quantity)}
                unit="g"
              />
              <MacroCell
                label="Fats"
                value={Math.round(selectedFood.fats * quantity)}
                unit="g"
              />
            </div>

            {/* Add button */}
            <button
              type="button"
              onClick={handleAddToLog}
              disabled={submitting}
              className="w-full shrink-0 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 sm:w-auto"
            >
              {submitting ? "Saving…" : "Add to Daily Log"}
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-foreground px-5 py-3 text-sm font-medium text-background shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function MacroCell({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <div className="rounded-lg bg-foreground/[0.04] px-2 py-2">
      <p className="text-lg font-bold leading-none">
        {value}
        <span className="text-xs font-normal text-foreground/50"> {unit}</span>
      </p>
      <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-foreground/50">
        {label}
      </p>
    </div>
  );
}
