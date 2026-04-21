import AsyncStorage from "@react-native-async-storage/async-storage";
import { DailyNutritionLog } from "./types";

function nutritionKey(userId: string, dateKey: string): string {
  return `fitnez_nutrition_log_v1_${userId}_${dateKey}`;
}

export function todayDateKey(now = new Date()): string {
  const d = new Date(now);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function getDailyNutritionLog(userId: string, dateKey = todayDateKey()): Promise<DailyNutritionLog> {
  const raw = await AsyncStorage.getItem(nutritionKey(userId, dateKey));
  if (!raw) {
    return { dateKey, meals: [] };
  }

  try {
    const parsed = JSON.parse(raw) as DailyNutritionLog;
    if (!parsed || !Array.isArray(parsed.meals)) {
      return { dateKey, meals: [] };
    }
    return parsed;
  } catch {
    return { dateKey, meals: [] };
  }
}

export async function saveDailyNutritionLog(userId: string, log: DailyNutritionLog): Promise<void> {
  await AsyncStorage.setItem(nutritionKey(userId, log.dateKey), JSON.stringify(log));
}
