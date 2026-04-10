"use client";

import { useState } from "react";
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
  // Mifflin-St Jeor equation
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
  "w-full rounded-lg border border-foreground/20 bg-background px-3 py-2.5 text-sm text-foreground shadow-sm transition-colors focus:border-foreground/50 focus:outline-none focus:ring-1 focus:ring-foreground/30";
const labelClass = "block text-sm font-medium text-foreground/80 mb-1.5";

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

    // If logged in, upsert to profiles table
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
        className="rounded-xl border border-foreground/10 bg-background p-6 shadow-sm"
      >
        <h2 className="mb-5 text-xl font-semibold tracking-tight">
          Calculate Your Bulking Targets
        </h2>

        <div className="grid grid-cols-2 gap-4">
          {/* Age */}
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

          {/* Gender */}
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

          {/* Weight */}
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

          {/* Height */}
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

        {/* Activity Level — full width */}
        <div className="mt-4">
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
          className="mt-6 w-full rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
        >
          Calculate
        </button>
      </form>

      {/* Results card */}
      {result && (
        <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-50 p-6 dark:bg-emerald-950/30">
          <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-300">
            Your Bulking Targets
          </h3>
          <p className="mt-1 text-sm text-emerald-700/70 dark:text-emerald-400/70">
            Maintenance TDEE: {result.tdee} kcal &middot; +500 kcal surplus
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-white/80 p-4 text-center shadow-sm dark:bg-white/5">
              <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                {result.bulkingCalories}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-emerald-600/70 dark:text-emerald-400/60">
                Daily Calories
              </p>
            </div>

            <div className="rounded-lg bg-white/80 p-4 text-center shadow-sm dark:bg-white/5">
              <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                {result.proteinTarget}g
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-emerald-600/70 dark:text-emerald-400/60">
                Daily Protein
              </p>
            </div>
          </div>

          {saved && (
            <p className="mt-4 text-center text-sm font-medium text-emerald-700 dark:text-emerald-300">
              Targets saved to your profile!
            </p>
          )}
        </div>
      )}
    </div>
  );
}
