import { DailyNutritionLog, NutritionTargets, TrainingGoal, UserProfile } from "./types";

export interface NutritionTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

function round(n: number): number {
  return Math.round(n);
}

export function calculateNutritionTargets(profile: UserProfile): NutritionTargets {
  const weightKg = Math.max(profile.weightKg ?? 0, 45);
  const maintenanceCalories = weightKg * 33;
  const targetCalories =
    profile.goal === "Fat Loss"
      ? maintenanceCalories - 400
      : profile.goal === "Muscle Gain"
        ? maintenanceCalories + 250
        : profile.goal === "Strength"
          ? maintenanceCalories + 100
          : maintenanceCalories;

  const proteinPerKg = profile.goal === "Fat Loss" ? 2.2 : 1.9;
  const protein = weightKg * proteinPerKg;
  const fat = weightKg * 0.8;
  const remainingCalories = Math.max(targetCalories - protein * 4 - fat * 9, 0);
  const carbs = remainingCalories / 4;

  return {
    calories: round(targetCalories),
    protein: round(protein),
    carbs: round(carbs),
    fat: round(fat)
  };
}

export function calculateNutritionTotals(log: DailyNutritionLog): NutritionTotals {
  return log.meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function getLocalNutritionCoachTips(goal: TrainingGoal, targets: NutritionTargets, totals: NutritionTotals): string[] {
  const tips: string[] = [];
  const proteinRatio = targets.protein > 0 ? totals.protein / targets.protein : 0;
  const calorieRatio = targets.calories > 0 ? totals.calories / targets.calories : 0;

  if (proteinRatio < 0.8) {
    tips.push("Eat more protein today. Add lean meat, eggs, yogurt, tofu, or whey.");
  } else {
    tips.push("Protein intake is on track. Keep portions consistent across meals.");
  }

  if (goal === "Fat Loss" && calorieRatio > 1.05) {
    tips.push("Reduce calories slightly: trim liquid calories and late-night snacks.");
  } else if (goal === "Muscle Gain" && calorieRatio < 0.9) {
    tips.push("Increase calories with quality carbs and protein to support muscle gain.");
  } else {
    tips.push("Calorie balance looks solid for your current goal.");
  }

  if (goal === "Muscle Gain" || goal === "Strength") {
    tips.push("Meal idea: rice + chicken + vegetables, then yogurt and fruit as a snack.");
  } else if (goal === "Fat Loss") {
    tips.push("Meal idea: grilled fish/chicken, big salad, potatoes, and high-fiber snacks.");
  } else {
    tips.push("Meal idea: balanced plate with protein, whole carbs, vegetables, and healthy fats.");
  }

  return tips;
}
