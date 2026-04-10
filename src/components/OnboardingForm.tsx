"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";

type Gender = "male" | "female";
type ActivityLevel = "sedentary" | "light" | "moderate" | "very";

const activityMultipliers: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
};

const activityLabels: Record<ActivityLevel, string> = {
  sedentary: "Sedentary",
  light: "Lightly Active",
  moderate: "Moderately Active",
  very: "Very Active",
};

interface BulkingResult {
  tdee: number;
  bulkingCalories: number;
  proteinTarget: number;
}

function calculateBulkingTargets(
  age: number,
  gender: Gender,
  weightKg: number,
  heightCm: number,
  activity: ActivityLevel,
): BulkingResult {
  const bmr =
    gender === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  const tdee = Math.round(bmr * activityMultipliers[activity]);
  const bulkingCalories = tdee + 500;
  const proteinTarget = Math.round(weightKg * 2);

  return { tdee, bulkingCalories, proteinTarget };
}

const inputClass =
  "w-full rounded-lg border border-zinc-800 bg-transparent px-3.5 py-2.5 text-sm text-white tracking-wide transition-colors duration-200 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500";
const labelClass = "block text-sm font-medium tracking-wide text-zinc-400 mb-2";

export default function OnboardingForm() {
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [activity, setActivity] = useState<ActivityLevel>("moderate");
  const [result, setResult] = useState<BulkingResult | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const ageNum = Number(age);
    const weightNum = Number(weight);
    const heightNum = Number(height);

    if (!ageNum || !weightNum || !heightNum) return;

    const targets = calculateBulkingTargets(
      ageNum,
      gender,
      weightNum,
      heightNum,
      activity,
    );
    setResult(targets);
    setSaved(false);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      const { error } = await supabase.from("profiles").upsert({
        id: session.user.id,
        target_calories: targets.bulkingCalories,
        target_protein: targets.proteinTarget,
      });

      if (!error) {
        setSaved(true);
      }
    }
  }

  return (
    <div className="w-full max-w-md">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-800 p-8 transition-all duration-300 hover:border-zinc-700 hover:shadow-[0_0_15px_rgba(255,255,255,0.03)]"
      >
        <h2 className="mb-6 text-xl font-semibold tracking-wide text-white">
          Calculate Your Bulking Targets
        </h2>

        <div className="grid grid-cols-2 gap-5">
          <div>
            <label htmlFor="age" className={labelClass}>
              Age
            </label>
            <input
              id="age"
              type="number"
              min={10}
              max={100}
              required
              placeholder="e.g. 22"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="gender" className={labelClass}>
              Gender
            </label>
            <select
              id="gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as Gender)}
              className={inputClass}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div>
            <label htmlFor="weight" className={labelClass}>
              Weight (kg)
            </label>
            <input
              id="weight"
              type="number"
              min={20}
              max={300}
              step={0.1}
              required
              placeholder="e.g. 65"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="height" className={labelClass}>
              Height (cm)
            </label>
            <input
              id="height"
              type="number"
              min={100}
              max={250}
              step={0.1}
              required
              placeholder="e.g. 170"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="activity" className={labelClass}>
            Activity Level
          </label>
          <select
            id="activity"
            value={activity}
            onChange={(e) => setActivity(e.target.value as ActivityLevel)}
            className={inputClass}
          >
            {(Object.keys(activityLabels) as ActivityLevel[]).map((key) => (
              <option key={key} value={key}>
                {activityLabels[key]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="mt-8 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold tracking-wide text-black transition-all duration-200 hover:bg-zinc-200"
        >
          Calculate
        </button>
      </form>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mt-8 rounded-xl border border-zinc-800 p-8"
        >
          <h3 className="text-lg font-semibold tracking-wide text-white">
            Your Bulking Targets
          </h3>
          <p className="mt-1.5 text-sm tracking-wide text-zinc-400">
            Maintenance TDEE: {result.tdee} kcal &middot; +500 kcal surplus
          </p>

          <div className="mt-6 grid grid-cols-2 gap-5">
            <div className="rounded-lg border border-zinc-800 p-5 text-center">
              <p className="text-3xl font-bold tracking-tight text-white">
                {result.bulkingCalories}
              </p>
              <p className="mt-2 text-xs font-medium uppercase tracking-widest text-zinc-400">
                Daily Calories
              </p>
            </div>

            <div className="rounded-lg border border-zinc-800 p-5 text-center">
              <p className="text-3xl font-bold tracking-tight text-white">
                {result.proteinTarget}g
              </p>
              <p className="mt-2 text-xs font-medium uppercase tracking-widest text-zinc-400">
                Daily Protein
              </p>
            </div>
          </div>

          {saved && (
            <p className="mt-5 text-center text-sm font-medium tracking-wide text-emerald-400">
              Targets saved to your profile
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}
