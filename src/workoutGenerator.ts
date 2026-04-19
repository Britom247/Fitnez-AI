import { exerciseDatabase } from "./exerciseDatabase";
import { TrainingGoal, UserProfile, WeeklyWorkoutPlan, WorkoutPlan, WorkoutSession } from "./types";

const dayNames = ["Mon.", "Tue.", "Wed.", "Thu.", "Fri.", "Sat.", "Sun."];

function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

function parseDaysPerWeek(schedule: UserProfile["schedule"]): number {
  if (schedule.startsWith("2")) return 2;
  if (schedule.startsWith("3")) return 3;
  if (schedule.startsWith("4")) return 4;
  return 5;
}

function goalTitle(goal: TrainingGoal): string {
  if (goal === "Fat Loss") return "Conditioning Builder";
  if (goal === "Muscle Gain") return "Hypertrophy Builder";
  if (goal === "Strength") return "Strength Builder";
  return "Fitness Builder";
}

function warmupFor(goal: TrainingGoal): string[] {
  const base = ["Brisk walk or light cardio - 5 min", "Dynamic mobility - 3 min"];
  if (goal === "Strength") return [...base, "Ramp-up sets on first compound movement"];
  if (goal === "Fat Loss") return [...base, "Bodyweight circuit x2 rounds"];
  return [...base, "Movement prep for first 2 exercises"];
}

function cooldownFor(goal: TrainingGoal): string[] {
  if (goal === "Fat Loss") {
    return ["Easy walk 3 min", "Hip flexor stretch 45s/side", "Deep breathing 2 min"];
  }
  return ["Hamstring stretch 45s/side", "Chest/lat stretch 45s/side", "Deep breathing 2 min"];
}

function estimateRecentVolume(history: WorkoutSession[], exerciseName: string): number {
  const last = [...history]
    .reverse()
    .find((session) => session.exerciseLogs.some((log) => log.exerciseName === exerciseName));
  if (!last) return 0;
  const match = last.exerciseLogs.find((log) => log.exerciseName === exerciseName);
  return match?.volume ?? 0;
}

function repsToWorkSeconds(reps: string): number {
  const lower = reps.toLowerCase();
  const match = lower.match(/\d+/);
  const value = match ? parseInt(match[0], 10) : 10;
  if (lower.includes("s")) {
    return value;
  }
  return value * 4;
}

function estimateDurationMinutes(plan: Omit<WorkoutPlan, "durationMinutes">): number {
  const warmupSeconds = plan.warmup.length * 90;
  const cooldownSeconds = plan.cooldown.length * 75;
  const exerciseSeconds = plan.exercises.reduce((sum, exercise) => {
    const workSeconds = repsToWorkSeconds(exercise.reps) * exercise.sets;
    const restSeconds = exercise.restSeconds * Math.max(0, exercise.sets - 1);
    const setupSeconds = 45 * exercise.sets;
    return sum + workSeconds + restSeconds + setupSeconds;
  }, 0);

  return Math.max(20, Math.round((warmupSeconds + exerciseSeconds + cooldownSeconds) / 60));
}

function supportsEquipment(exerciseName: string, equipment: UserProfile["equipmentAvailable"]): boolean {
  if (equipment === "Full Gym Access") return true;
  if (equipment === "Bodyweight Only") {
    return ["Push-Up", "Plank"].some((name) => exerciseName.includes(name));
  }
  if (equipment === "Dumbbells + Bands") {
    return (
      exerciseName.includes("Dumbbell") ||
      exerciseName.includes("Goblet") ||
      exerciseName.includes("Push-Up") ||
      exerciseName.includes("Plank")
    );
  }
  return true;
}

function supportsDifficulty(
  difficulty: "Beginner" | "Intermediate" | "Advanced",
  level: UserProfile["level"]
): boolean {
  if (level === "Advanced") return true;
  if (level === "Intermediate") return difficulty !== "Advanced";
  return difficulty === "Beginner";
}

function poolForProfile(profile: UserProfile) {
  const locationPool = exerciseDatabase.filter((exercise) => {
    if (profile.location === "Hybrid") {
      return exercise.location === "Gym" || exercise.location === "Home" || exercise.location === "Both";
    }
    return exercise.location === profile.location || exercise.location === "Both";
  });
  const byEquipment = locationPool.filter((exercise) => supportsEquipment(exercise.name, profile.equipmentAvailable));
  const byDifficulty = byEquipment.filter((exercise) => supportsDifficulty(exercise.difficulty, profile.level));
  if (byDifficulty.length > 0) return byDifficulty;
  if (byEquipment.length > 0) return byEquipment;
  return locationPool;
}

function createDayPlan(
  profile: UserProfile,
  history: WorkoutSession[],
  dayLabel: string,
  dayIndex: number,
  daysPerWeek: number
): WorkoutPlan {
  const pool = poolForProfile(profile);
  const rotation = shuffle(pool).slice(0, 5);
  const bias = dayIndex % 2 === 0 ? ["Legs", "Chest", "Back"] : ["Back", "Shoulders", "Core"];
  const prioritized = [...rotation].sort((a, b) => bias.indexOf(a.muscle) - bias.indexOf(b.muscle));

  const exercises = prioritized.map((exercise) => {
    const prevVolume = estimateRecentVolume(history, exercise.name);
    const reps = prevVolume > 0 ? `${exercise.repRange} (+progress)` : exercise.repRange;
    const sets = profile.level === "Beginner" ? Math.max(2, exercise.defaultSets - 1) : exercise.defaultSets;
    return {
      exerciseId: exercise.id,
      name: exercise.name,
      sets,
      reps,
      restSeconds: exercise.restSeconds,
      instructions: exercise.instructions,
      muscle: exercise.muscle
    };
  });

  const planBase: Omit<WorkoutPlan, "durationMinutes"> = {
    dayLabel,
    title: `${goalTitle(profile.goal)} Day ${dayIndex + 1}/${daysPerWeek}`,
    goal: profile.goal,
    location: profile.location,
    generatedAt: new Date().toISOString(),
    warmup: warmupFor(profile.goal),
    exercises,
    cooldown: cooldownFor(profile.goal)
  };

  return {
    ...planBase,
    durationMinutes: estimateDurationMinutes(planBase)
  };
}

export function generateWeeklyPlan(profile: UserProfile, history: WorkoutSession[] = []): WeeklyWorkoutPlan {
  const daysPerWeek = parseDaysPerWeek(profile.schedule);
  const days = Array.from({ length: daysPerWeek }, (_, index) =>
    createDayPlan(profile, history, dayNames[index], index, daysPerWeek)
  );

  return {
    weekTitle: `${profile.goal} Weekly Plan - ${profile.location} (${profile.schedule})`,
    generatedAt: new Date().toISOString(),
    days
  };
}

export function generateStarterWorkout(profile: UserProfile, history: WorkoutSession[] = []): WorkoutPlan {
  return generateWeeklyPlan(profile, history).days[0];
}
