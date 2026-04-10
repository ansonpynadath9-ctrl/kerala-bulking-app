"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { FoodItem } from "@/types/food";

interface MealSlot {
  label: string;
  time: string;
  /** food name → number of servings */
  items: { name: string; servings: number }[];
}

const MEAL_PLAN: MealSlot[] = [
  {
    label: "Breakfast",
    time: "7:30 AM",
    items: [
      { name: "Puttu", servings: 2 },
      { name: "Kadala Curry", servings: 1 },
      { name: "Nendran Pazham", servings: 2 },
    ],
  },
  {
    label: "Lunch",
    time: "12:30 PM",
    items: [
      { name: "Rice", servings: 2 },
      { name: "Sambar", servings: 1 },
      { name: "Egg", servings: 3 },
    ],
  },
  {
    label: "Post-Workout",
    time: "5:00 PM",
    items: [
      { name: "Milk", servings: 2 },
      { name: "Nendran Pazham", servings: 2 },
      { name: "Egg", servings: 2 },
    ],
  },
  {
    label: "Dinner",
    time: "8:30 PM",
    items: [
      { name: "Kappa", servings: 2 },
      { name: "Cherupayar Curry", servings: 1 },
      { name: "Egg", servings: 2 },
    ],
  },
];

interface MealTotals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

function resolveSlotMacros(
  slot: MealSlot,
  foodMap: Map<string, FoodItem>,
): MealTotals {
  return slot.items.reduce(
    (acc, item) => {
      const food = foodMap.get(item.name.toLowerCase());
      if (!food) return acc;
      return {
        calories: acc.calories + food.calories * item.servings,
        protein: acc.protein + food.protein * item.servings,
        carbs: acc.carbs + food.carbs * item.servings,
        fats: acc.fats + food.fats * item.servings,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );
}

export default function PlansPage() {
  const [budgetFoods, setBudgetFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetch() {
      const { data, error } = await supabase
        .from("food_items")
        .select("id, name, calories, protein, carbs, fats, is_budget_friendly")
        .eq("is_budget_friendly", true)
        .order("name");

      if (error) {
        setError(error.message);
      } else {
        setBudgetFoods(data as FoodItem[]);
      }
      setLoading(false);
    }

    fetch();
  }, []);

  // Build a lookup map keyed by lowercase name
  const foodMap = new Map<string, FoodItem>();
  for (const f of budgetFoods) {
    foodMap.set(f.name.toLowerCase(), f);
  }

  // Per-meal and grand totals
  const mealTotals = MEAL_PLAN.map((slot) => resolveSlotMacros(slot, foodMap));
  const grandTotal = mealTotals.reduce(
    (acc, t) => ({
      calories: acc.calories + t.calories,
      protein: acc.protein + t.protein,
      carbs: acc.carbs + t.carbs,
      fats: acc.fats + t.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Student Plans
        </h1>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
          Budget Friendly
        </span>
      </div>
      <p className="mt-2 text-sm text-foreground/60">
        High-calorie, high-protein meal plans built with affordable Kerala foods
        — designed for students bulking on a tight budget.
      </p>

      {loading && (
        <p className="mt-10 text-center text-sm text-foreground/50">
          Loading budget foods…
        </p>
      )}

      {error && (
        <p className="mt-10 text-center text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {/* Plan card */}
          <div className="mt-8 rounded-xl border border-foreground/10 bg-background shadow-sm">
            <div className="border-b border-foreground/10 px-5 py-4">
              <h2 className="text-lg font-bold tracking-tight">
                The 150 Rupee Bulking Day
              </h2>
              <p className="mt-0.5 text-xs text-foreground/50">
                4 meals &middot; all local &middot; under ₹150
              </p>
            </div>

            <div className="divide-y divide-foreground/[0.06]">
              {MEAL_PLAN.map((slot, i) => {
                const totals = mealTotals[i];
                return (
                  <div key={slot.label} className="px-5 py-4">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold">{slot.label}</h3>
                      <span className="text-xs text-foreground/40">
                        {slot.time}
                      </span>
                    </div>

                    <ul className="mt-2 space-y-1">
                      {slot.items.map((item) => {
                        const food = foodMap.get(item.name.toLowerCase());
                        return (
                          <li
                            key={item.name}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-foreground/80">
                              {item.name}
                              {item.servings > 1 && (
                                <span className="ml-1 text-xs text-foreground/40">
                                  x{item.servings}
                                </span>
                              )}
                            </span>
                            {food && (
                              <span className="text-xs text-foreground/50">
                                {Math.round(food.calories * item.servings)} kcal
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    {/* Meal subtotal */}
                    <div className="mt-2.5 flex gap-3 text-[11px] font-medium uppercase tracking-wide text-foreground/40">
                      <span>{Math.round(totals.calories)} kcal</span>
                      <span>{Math.round(totals.protein)}g P</span>
                      <span>{Math.round(totals.carbs)}g C</span>
                      <span>{Math.round(totals.fats)}g F</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grand total card */}
          <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-50 p-5 dark:bg-emerald-950/30">
            <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              Daily Plan Totals
            </h3>
            <div className="mt-3 grid grid-cols-4 gap-3 text-center">
              <MacroCell
                label="Calories"
                value={Math.round(grandTotal.calories)}
                unit="kcal"
                highlight
              />
              <MacroCell
                label="Protein"
                value={Math.round(grandTotal.protein)}
                unit="g"
                highlight
              />
              <MacroCell
                label="Carbs"
                value={Math.round(grandTotal.carbs)}
                unit="g"
                highlight
              />
              <MacroCell
                label="Fats"
                value={Math.round(grandTotal.fats)}
                unit="g"
                highlight
              />
            </div>
          </div>

          {/* Available budget foods */}
          <h2 className="mt-10 text-lg font-bold tracking-tight">
            All Budget-Friendly Foods
          </h2>
          <p className="mt-1 text-sm text-foreground/60">
            {budgetFoods.length} foods available for student meal plans.
          </p>

          <ul className="mt-4 space-y-3">
            {budgetFoods.map((food) => (
              <li
                key={food.id}
                className="rounded-xl border border-foreground/10 bg-background p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold leading-tight">
                    {food.name}
                  </h3>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                    Student Budget
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <MacroCell
                    label="Calories"
                    value={food.calories}
                    unit="kcal"
                  />
                  <MacroCell label="Protein" value={food.protein} unit="g" />
                  <MacroCell label="Carbs" value={food.carbs} unit="g" />
                  <MacroCell label="Fats" value={food.fats} unit="g" />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function MacroCell({
  label,
  value,
  unit,
  highlight,
}: {
  label: string;
  value: number;
  unit: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg px-2 py-2 ${
        highlight
          ? "bg-white/80 shadow-sm dark:bg-white/5"
          : "bg-foreground/[0.04]"
      }`}
    >
      <p
        className={`text-lg font-bold leading-none ${
          highlight
            ? "text-emerald-700 dark:text-emerald-300"
            : "text-foreground"
        }`}
      >
        {value}
        <span
          className={`text-xs font-normal ${
            highlight
              ? "text-emerald-600/60 dark:text-emerald-400/60"
              : "text-foreground/50"
          }`}
        >
          {" "}
          {unit}
        </span>
      </p>
      <p
        className={`mt-1 text-[11px] font-medium uppercase tracking-wide ${
          highlight
            ? "text-emerald-600/70 dark:text-emerald-400/60"
            : "text-foreground/50"
        }`}
      >
        {label}
      </p>
    </div>
  );
}
