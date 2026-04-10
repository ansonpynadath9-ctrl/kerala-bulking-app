"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import type { FoodItem } from "@/types/food";

const DEFAULT_CALORIE_TARGET = 2500;
const DEFAULT_PROTEIN_TARGET = 120;
const HIGH_CALORIE_THRESHOLD = 400;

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
  const [hasProfile, setHasProfile] = useState(true);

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

  const [summaryKey, setSummaryKey] = useState(0);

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

      setSummaryKey((k) => k + 1);
    },
    [],
  );

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      setUserId(session.user.id);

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
    <div className="mx-auto w-full max-w-2xl px-6 py-10 pb-52">
      {/* Today's Summary */}
      <div className="rounded-xl border border-zinc-800 p-6 transition-all duration-300 hover:border-zinc-700 hover:shadow-[0_0_15px_rgba(255,255,255,0.03)]">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold tracking-wide text-white">
            Today&apos;s Summary
          </h2>
          <span className="text-xs tracking-wide text-zinc-400">
            {summary.entryCount} {summary.entryCount === 1 ? "entry" : "entries"} logged
          </span>
        </div>

        {!hasProfile && (
          <div className="mt-5 rounded-lg border border-amber-900/40 px-4 py-3 text-sm tracking-wide text-amber-400">
            <p className="font-medium">No profile targets set</p>
            <p className="mt-1 text-amber-400/70">
              Calculate your bulking targets on the{" "}
              <a href="/" className="font-semibold underline underline-offset-2">
                Home page
              </a>{" "}
              first! Using defaults for now.
            </p>
          </div>
        )}

        {/* Calories bar */}
        <div className="mt-6">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium tracking-wide text-zinc-400">Calories</span>
            <span className="tracking-wide text-zinc-400">
              <span className="font-semibold text-white">
                {summary.calories}
              </span>{" "}
              / {calorieTarget} kcal
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <motion.div
              key={`cal-${summaryKey}`}
              className="h-full rounded-full bg-emerald-500"
              initial={{ width: 0 }}
              animate={{ width: `${caloriePct}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Protein bar */}
        <div className="mt-5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium tracking-wide text-zinc-400">Protein</span>
            <span className="tracking-wide text-zinc-400">
              <span className="font-semibold text-white">
                {summary.protein}g
              </span>{" "}
              / {proteinTarget}g
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <motion.div
              key={`pro-${summaryKey}`}
              className="h-full rounded-full bg-emerald-500"
              initial={{ width: 0 }}
              animate={{ width: `${proteinPct}%` }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
            />
          </div>
        </div>

        {/* Carbs & Fats */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-zinc-800 px-4 py-3 text-center">
            <p className="text-lg font-bold text-white">
              {summary.carbs}
              <span className="text-xs font-normal text-zinc-400">g</span>
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-widest text-zinc-400">
              Carbs
            </p>
          </div>
          <div className="rounded-lg border border-zinc-800 px-4 py-3 text-center">
            <p className="text-lg font-bold text-white">
              {summary.fats}
              <span className="text-xs font-normal text-zinc-400">g</span>
            </p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-widest text-zinc-400">
              Fats
            </p>
          </div>
        </div>
      </div>

      <h1 className="mt-12 text-2xl font-bold tracking-wide text-white sm:text-3xl">
        Track Food
      </h1>
      <p className="mt-2 text-sm tracking-wide text-zinc-400">
        Search and browse Kerala foods to track your daily intake.
      </p>

      {/* Search bar */}
      <div className="relative mt-8">
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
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
          placeholder="Search foods..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-transparent py-2.5 pl-10 pr-4 text-sm tracking-wide text-white transition-colors duration-200 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />
      </div>

      {/* States */}
      {loading && (
        <p className="mt-12 text-center text-sm tracking-wide text-zinc-400">
          Loading foods...
        </p>
      )}

      {error && (
        <p className="mt-12 text-center text-sm tracking-wide text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="mt-12 text-center text-sm tracking-wide text-zinc-400">
          {search ? "No foods match your search." : "No food items found."}
        </p>
      )}

      {/* Food cards */}
      <ul className="mt-6 space-y-3">
        {filtered.map((food, index) => {
          const isSelected = selectedFood?.id === food.id;
          const isHighCal = food.calories >= HIGH_CALORIE_THRESHOLD;
          return (
            <motion.li
              key={food.id}
              role="button"
              tabIndex={0}
              onClick={() => handleSelect(food)}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSelect(food);
                }
              }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.03 }}
              className={`cursor-pointer rounded-xl border p-5 transition-all duration-300 ${
                isSelected
                  ? "border-zinc-600 shadow-[0_0_20px_rgba(255,255,255,0.05)]"
                  : "border-zinc-800 hover:border-zinc-700 hover:shadow-[0_0_15px_rgba(255,255,255,0.03)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {food.is_budget_friendly && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  )}
                  {isHighCal && !food.is_budget_friendly && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />
                  )}
                  <h3 className="text-base font-semibold leading-tight tracking-wide text-white">
                    {food.name}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {food.is_budget_friendly && (
                    <span className="shrink-0 rounded-full border border-emerald-800 px-2.5 py-0.5 text-xs font-medium tracking-wide text-emerald-400">
                      Budget
                    </span>
                  )}
                  {isHighCal && (
                    <span className="shrink-0 rounded-full border border-orange-800 px-2.5 py-0.5 text-xs font-medium tracking-wide text-orange-400">
                      High-Cal
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-3 text-center">
                <MacroCell label="Calories" value={food.calories} unit="kcal" />
                <MacroCell label="Protein" value={food.protein} unit="g" />
                <MacroCell label="Carbs" value={food.carbs} unit="g" />
                <MacroCell label="Fats" value={food.fats} unit="g" />
              </div>
            </motion.li>
          );
        })}
      </ul>

      {/* Bottom log panel */}
      {selectedFood && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-black/95 px-6 py-5 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-2xl flex-col gap-5 sm:flex-row sm:items-end">
            <div className="flex-1">
              <p className="text-sm font-semibold tracking-wide text-white">{selectedFood.name}</p>
              <label
                htmlFor="quantity"
                className="mt-2 block text-xs tracking-wide text-zinc-400"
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
                className="mt-1.5 w-24 rounded-lg border border-zinc-800 bg-transparent px-3 py-2 text-sm tracking-wide text-white transition-colors duration-200 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              />
            </div>

            <div className="grid grid-cols-4 gap-3 text-center">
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

            <button
              type="button"
              onClick={handleAddToLog}
              disabled={submitting}
              className="w-full shrink-0 rounded-lg bg-white px-5 py-2.5 text-sm font-bold tracking-wide text-black transition-all duration-200 hover:bg-zinc-200 disabled:opacity-50 sm:w-auto"
            >
              {submitting ? "Saving..." : "Add to Daily Log"}
            </button>
          </div>
        </motion.div>
      )}

      {/* Toast */}
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-medium tracking-wide text-white shadow-2xl"
        >
          {toast}
        </motion.div>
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
    <div className="rounded-lg border border-zinc-800/50 px-2 py-2">
      <p className="text-lg font-bold leading-none text-white">
        {value}
        <span className="text-xs font-normal text-zinc-400"> {unit}</span>
      </p>
      <p className="mt-1.5 text-[11px] font-medium uppercase tracking-widest text-zinc-400">
        {label}
      </p>
    </div>
  );
}
