import { supabase } from "./supabase";
import { DailyNutritionLog, MealLogEntry, MealType } from "./types";

type DbNutritionMealRow = {
  id: string;
  meal_type: MealType;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  logged_at: string;
};

const mealOrder: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snacks"];

function mapDbMeal(row: DbNutritionMealRow): MealLogEntry {
  return {
    id: row.id,
    mealType: row.meal_type,
    description: row.description,
    calories: Number(row.calories) || 0,
    protein: Number(row.protein) || 0,
    carbs: Number(row.carbs) || 0,
    fat: Number(row.fat) || 0,
    loggedAt: row.logged_at
  };
}

export async function fetchDailyNutritionLogRemote(userId: string, dateKey: string): Promise<DailyNutritionLog> {
  const { data, error } = await supabase
    .from("nutrition_meals")
    .select("id,meal_type,description,calories,protein,carbs,fat,logged_at")
    .eq("user_id", userId)
    .eq("date_key", dateKey);

  if (error) {
    throw new Error(error.message || "Could not fetch nutrition logs.");
  }

  const meals = ((data as DbNutritionMealRow[] | null) ?? [])
    .map(mapDbMeal)
    .sort((a, b) => mealOrder.indexOf(a.mealType) - mealOrder.indexOf(b.mealType));

  return {
    dateKey,
    meals
  };
}

export async function upsertNutritionMealRemote(userId: string, dateKey: string, meal: MealLogEntry): Promise<void> {
  const payload = {
    user_id: userId,
    date_key: dateKey,
    meal_type: meal.mealType,
    description: meal.description,
    calories: meal.calories,
    protein: meal.protein,
    carbs: meal.carbs,
    fat: meal.fat,
    logged_at: meal.loggedAt
  };

  const { error } = await supabase.from("nutrition_meals").upsert(payload, {
    onConflict: "user_id,date_key,meal_type"
  });

  if (error) {
    throw new Error(error.message || "Could not sync meal log.");
  }
}

export async function syncDailyNutritionLogRemote(userId: string, log: DailyNutritionLog): Promise<void> {
  const payload = log.meals.map((meal) => ({
    user_id: userId,
    date_key: log.dateKey,
    meal_type: meal.mealType,
    description: meal.description,
    calories: meal.calories,
    protein: meal.protein,
    carbs: meal.carbs,
    fat: meal.fat,
    logged_at: meal.loggedAt
  }));

  if (payload.length > 0) {
    const { error } = await supabase.from("nutrition_meals").upsert(payload, {
      onConflict: "user_id,date_key,meal_type"
    });

    if (error) {
      throw new Error(error.message || "Could not sync meal logs.");
    }
  }

  const keptMealTypes = payload.map((row) => row.meal_type);
  const deleteQuery = supabase.from("nutrition_meals").delete().eq("user_id", userId).eq("date_key", log.dateKey);
  const { error: deleteError } =
    keptMealTypes.length > 0 ? await deleteQuery.not("meal_type", "in", `(${keptMealTypes.map((m) => `"${m}"`).join(",")})`) : await deleteQuery;

  if (deleteError) {
    throw new Error(deleteError.message || "Could not remove stale meal logs.");
  }
}

export async function deleteNutritionMealRemote(userId: string, dateKey: string, mealType: MealType): Promise<void> {
  const { error } = await supabase
    .from("nutrition_meals")
    .delete()
    .eq("user_id", userId)
    .eq("date_key", dateKey)
    .eq("meal_type", mealType);

  if (error) {
    throw new Error(error.message || "Could not delete meal log.");
  }
}
