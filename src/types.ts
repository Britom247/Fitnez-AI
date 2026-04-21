export type TrainingGoal = "Fat Loss" | "Muscle Gain" | "Strength" | "General Fitness";

export type TrainingLevel = "Beginner" | "Intermediate" | "Advanced";
export type ExerciseDifficulty = TrainingLevel;

export type TrainingLocation = "Gym" | "Home" | "Hybrid";

export type Schedule = "2 days/week" | "3 days/week" | "4 days/week" | "5+ days/week";

export type EquipmentAvailable =
  | "Bodyweight Only"
  | "Dumbbells + Bands"
  | "Basic Home Kit"
  | "Full Gym Access";

export type HeightUnit = "cm" | "ft_in";
export type WeightUnit = "kg" | "lbs";

export interface UserProfile {
  fullName: string;
  email: string;
  goal: TrainingGoal;
  level: TrainingLevel;
  location: TrainingLocation;
  schedule: Schedule;
  equipmentAvailable: EquipmentAvailable;
  heightCm: number | null;
  weightKg: number | null;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
}

export interface AuthUser {
  id: string;
  email: string;
  onboardingCompleted: boolean;
}

export interface DbProfileRow {
  id: string;
  full_name: string;
  goal: TrainingGoal;
  level: TrainingLevel;
  location: TrainingLocation;
  schedule: Schedule;
  equipment_available: EquipmentAvailable | null;
  height_cm: number | null;
  weight_kg: number | null;
  height_unit: string | null;
  weight_unit: WeightUnit | null;
  onboarding_completed: boolean;
  updated_at: string;
}

export interface WorkoutExercise {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  instructions: string[];
  muscle: string;
}

export interface WorkoutPlan {
  dayLabel?: string;
  title: string;
  goal: TrainingGoal;
  location: TrainingLocation;
  generatedAt: string;
  durationMinutes: number;
  warmup: string[];
  exercises: WorkoutExercise[];
  cooldown: string[];
}

export interface WeeklyWorkoutPlan {
  weekTitle: string;
  generatedAt: string;
  days: WorkoutPlan[];
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  location: TrainingLocation | "Both";
  muscle: string;
  equipment: string;
  mediaType: "video" | "gif";
  mediaUrl: string;
  defaultSets: number;
  repRange: string;
  difficulty: ExerciseDifficulty;
  restSeconds: number;
  instructions: string[];
  progressionTip: string;
}

export interface SetLog {
  setNumber: number;
  targetReps: string;
  actualReps: number;
  weightKg: number;
  completedAt: string;
  restSeconds: number;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName: string;
  muscle: string;
  plannedSets: number;
  completedSets: number;
  skipped: boolean;
  sets: SetLog[];
  volume: number;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  planTitle: string;
  goal: TrainingGoal;
  location: TrainingLocation;
  startedAt: string;
  completedAt: string;
  totalVolume: number;
  totalSets: number;
  exerciseLogs: ExerciseLog[];
  syncedAt?: string;
}

export interface ProgressMetrics {
  workoutsCompleted: number;
  currentStreak: number;
  totalVolumeAllTime: number;
  strengthIncreasePercent: number;
  sessionsLast7Days: number;
  totalVolume30Days: number;
  weeklyVolume: Array<{ label: string; volume: number }>;
  weeklyConsistency: Array<{ label: string; sessions: number }>;
  weeklyWeightLifted: Array<{ label: string; weight: number }>;
  prs: Array<{
    exerciseName: string;
    bestWeightKg: number;
    bestVolume: number;
    bestReps: number;
  }>;
  progressInsight: string;
}

export type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snacks";

export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealLogEntry {
  id: string;
  mealType: MealType;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  loggedAt: string;
}

export interface DailyNutritionLog {
  dateKey: string;
  meals: MealLogEntry[];
}

export interface CommunityFriend {
  id: string;
  name: string;
  email: string;
  addedAt: string;
  weeklyWorkouts: number;
}

export interface CommunityUserSearchResult {
  userId: string;
  fullName: string;
  email: string;
}

export interface CommunityFriendRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  respondedAt?: string;
}

export interface CommunityComment {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  text: string;
  workoutSessionId?: string;
  createdAt: string;
  likes: string[];
  comments: CommunityComment[];
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  workoutsThisWeek: number;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string;
  targetWorkouts: number;
  startsOn: string;
  endsOn: string;
}

export interface CommunityChallengeProgress {
  challengeId: string;
  userId: string;
  userName: string;
  completedWorkouts: number;
  updatedAt: string;
}

// ========== Health Tracking & Integrations ==========

export type HealthDataProvider = "google-fit" | "apple-health" | "manual";
export type HealthMetricType = "steps" | "heart_rate" | "calories_burned" | "distance" | "active_minutes";

export interface HealthMetric {
  type: HealthMetricType;
  value: number;
  unit: string;
  timestamp: string;
  provider: HealthDataProvider;
}

export interface DailyHealthSummary {
  dateKey: string;
  steps: number;
  averageHeartRate: number;
  peakHeartRate: number;
  caloriesBurned: number;
  activeMinutes: number;
  distance: number;
  lastSyncedAt: string;
  provider: HealthDataProvider;
}

export interface HealthSyncStatus {
  isConnected: boolean;
  lastSyncedAt: string | null;
  nextSyncAt: string | null;
  status: "idle" | "syncing" | "error";
  errorMessage: string | null;
}

export interface HealthIntegrationConfig {
  googleFitEnabled: boolean;
  appleHealthEnabled: boolean;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
}

export interface HealthInsight {
  title: string;
  description: string;
  icon: string;
  color: string;
  value: string;
  trend: "up" | "down" | "stable";
  recommendation: string;
}
