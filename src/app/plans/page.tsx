"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import type { FoodItem } from "@/types/food";

interface MealSlot {
  label: string;
  time: string;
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

  const foodMap = new Map<string, FoodItem>();
  for (const f of budgetFoods) {
    foodMap.set(f.name.toLowerCase(), f);
  }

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
    <div className="mx-auto w-full max-w-2xl px-6 py-10">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-wide text-white sm:text-3xl">
          Student Plans
        </h1>
        <span className="flex items-center gap-2 rounded-full border border-emerald-800 px-3 py-1 text-xs font-medium tracking-wide text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Budget Friendly
        </span>
      </div>
      <p className="mt-3 text-sm leading-relaxed tracking-wide text-zinc-400">
        High-calorie, high-protein meal plans built with affordable Kerala foods
        — designed for students bulking on a tight budget.
      </p>

      {loading && (
        <p className="mt-12 text-center text-sm tracking-wide text-zinc-400">
          Loading budget foods...
        </p>
      )}

      {error && (
        <p className="mt-12 text-center text-sm tracking-wide text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {/* Plan card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-10 rounded-xl border border-zinc-800"
          >
            <div className="border-b border-zinc-800 px-6 py-5">
              <h2 className="text-lg font-bold tracking-wide text-white">
                The 150 Rupee Bulking Day
              </h2>
              <p className="mt-1 text-xs tracking-wide text-zinc-400">
                4 meals &middot; all local &middot; under &#8377;150
              </p>
            </div>

            <div className="divide-y divide-zinc-800/60">
              {MEAL_PLAN.map((slot, i) => {
                const totals = mealTotals[i];
                return (
                  <motion.div
                    key={slot.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.08 }}
                    className="px-6 py-5"
                  >
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold tracking-wide text-white">{slot.label}</h3>
                      <span className="text-xs tracking-wide text-zinc-500">
                        {slot.time}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1.5">
                      {slot.items.map((item) => {
                        const food = foodMap.get(item.name.toLowerCase());
                        return (
                          <li
                            key={item.name}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="tracking-wide text-zinc-400">
                              {item.name}
                              {item.servings > 1 && (
                                <span className="ml-1.5 text-xs text-zinc-500">
                                  x{item.servings}
                                </span>
                              )}
                            </span>
                            {food && (
                              <span className="text-xs tracking-wide text-zinc-400">
                                {Math.round(food.calories * item.servings)} kcal
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-3 flex gap-4 text-[11px] font-medium uppercase tracking-widest text-zinc-500">
                      <span>{Math.round(totals.calories)} kcal</span>
                      <span>{Math.round(totals.protein)}g P</span>
                      <span>{Math.round(totals.carbs)}g C</span>
                      <span>{Math.round(totals.fats)}g F</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          {/* Grand total card */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="mt-6 rounded-xl border border-zinc-800 p-6"
          >
            <h3 className="text-sm font-semibold tracking-wide text-white">
              Daily Plan Totals
            </h3>
            <div className="mt-4 grid grid-cols-4 gap-4 text-center">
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
              />
              <MacroCell
                label="Fats"
                value={Math.round(grandTotal.fats)}
                unit="g"
              />
            </div>
          </motion.div>

          {/* Available budget foods */}
          <h2 className="mt-14 text-lg font-bold tracking-wide text-white">
            All Budget-Friendly Foods
          </h2>
          <p className="mt-2 text-sm tracking-wide text-zinc-400">
            {budgetFoods.length} foods available for student meal plans.
          </p>

          <ul className="mt-6 space-y-3">
            {budgetFoods.map((food, index) => (
              <motion.li
                key={food.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
                className="rounded-xl border border-zinc-800 p-5 transition-all duration-300 hover:border-zinc-700 hover:shadow-[0_0_15px_rgba(255,255,255,0.03)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <h3 className="text-base font-semibold leading-tight tracking-wide text-white">
                      {food.name}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full border border-emerald-800 px-2.5 py-0.5 text-xs font-medium tracking-wide text-emerald-400">
                    Budget
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-3 text-center">
                  <MacroCell
                    label="Calories"
                    value={food.calories}
                    unit="kcal"
                  />
                  <MacroCell label="Protein" value={food.protein} unit="g" />
                  <MacroCell label="Carbs" value={food.carbs} unit="g" />
                  <MacroCell label="Fats" value={food.fats} unit="g" />
                </div>
              </motion.li>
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
    <div className="rounded-lg border border-zinc-800/50 px-2 py-2">
      <p
        className={`text-lg font-bold leading-none ${
          highlight ? "text-emerald-400" : "text-white"
        }`}
      >
        {value}
        <span className="text-xs font-normal text-zinc-400"> {unit}</span>
      </p>
      <p className="mt-1.5 text-[11px] font-medium uppercase tracking-widest text-zinc-400">
        {label}
      </p>
    </div>
  );
}
