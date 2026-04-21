import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, Dimensions, Easing, Linking, Modal, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, Vibration, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Chip, ChipOption, EmbeddedVideo, MemoChipGroup, MetricPill } from "./src/components/ui";
import { CommunityTab } from "./src/components/tabs/CommunityTab";
import { AuthScreen } from "./src/components/screens/AuthScreen";
import { LandingScreen } from "./src/components/screens/LandingScreen";
import { WorkoutPlayerScreen } from "./src/components/screens/WorkoutPlayerScreen";
import { HomeTab } from "./src/components/tabs/HomeTab";
import { NutritionTab } from "./src/components/tabs/NutritionTab";
import { ProfileTab } from "./src/components/tabs/ProfileTab";
import { WorkoutTab } from "./src/components/tabs/WorkoutTab";
import { clearSession, restoreSession, saveUserProfile, signIn, signInWithGoogle, signUp } from "./src/authService";
import { fetchAIChatReply, fetchAIInsights } from "./src/aiCoachClient";
import { RemoteBadgeState, syncUserBadgesRemote } from "./src/badgeService";
import {
  addPostComment,
  buildLeaderboard,
  cancelOutgoingFriendRequest,
  createTextPost,
  fetchWeeklyLeaderboard,
  getCommunityState,
  incrementChallengeProgress,
  removeFriendConnection,
  respondToFriendRequest,
  searchCommunityUserByEmail,
  sendFriendRequest,
  shareWorkoutPost,
  togglePostLike
} from "./src/communityService";
import { exerciseDatabase } from "./src/exerciseDatabase";
import { calculateNutritionTargets, calculateNutritionTotals, getLocalNutritionCoachTips } from "./src/nutritionCoach";
import {
  deleteNutritionMealRemote,
  fetchDailyNutritionLogRemote,
  syncDailyNutritionLogRemote
} from "./src/nutritionService";
import { getDailyNutritionLog, saveDailyNutritionLog, todayDateKey } from "./src/nutritionStorage";
import { saveDailyHealthSummary } from "./src/healthService";
import { fetchFromAppleHealth, fetchFromGoogleFit } from "./src/healthSyncService";
import {
  isHealthKitAuthorized,
  requestHealthKitPermissions,
  revokeHealthKitAccess
} from "./src/integrations/appleHealthClient";
import {
  connectGoogleFit,
  isGoogleFitAuthenticated,
  revokeGoogleFitAccess
} from "./src/integrations/googleFitClient";
import { isSupabaseConfigured, supabase } from "./src/supabase";
import {
  AdaptiveAdjustment,
  Badge,
  CoachRecommendation,
  getAdaptiveAdjustment,
  getChatCoachResponse,
  getMotivationBadges,
  getSmartRecommendations
} from "./src/smartCoach";
import { generateWeeklyPlan } from "./src/workoutGenerator";
import { fetchWorkoutSessionsRemote, upsertWorkoutSessionRemote } from "./src/workoutSyncService";
import {
  calculateProgressMetrics,
  getUnsyncedWorkoutSessions,
  getWorkoutHistory,
  markWorkoutSessionSynced,
  mergeWorkoutHistory,
  saveWorkoutHistory,
  saveWorkoutSession
} from "./src/workoutStorage";
import {
  AuthUser,
  CommunityChallenge,
  CommunityChallengeProgress,
  CommunityFriend,
  CommunityFriendRequest,
  CommunityPost,
  CommunityUserSearchResult,
  DailyNutritionLog,
  EquipmentAvailable,
  ExerciseLog,
  HeightUnit,
  MealLogEntry,
  MealType,
  NutritionTargets,
  Schedule,
  SetLog,
  TrainingGoal,
  TrainingLevel,
  TrainingLocation,
  UserProfile,
  WeightUnit,
  WorkoutExercise,
  WorkoutPlan,
  WeeklyWorkoutPlan,
  WorkoutSession
} from "./src/types";

type Screen = "landing" | "login" | "onboarding" | "dashboard" | "workoutPlayer";
type AuthMode = "signin" | "signup";
type DashboardTab = "Home" | "Workout" | "Progress" | "Nutrition" | "Community" | "Profile";
type SetInputState = Record<string, { reps: string; weightKg: string }>;
type SetLogsState = Record<string, SetLog[]>;
type SkippedState = Record<string, boolean>;
type ChatMessage = { role: "user" | "coach"; text: string };
type MealDraft = { description: string; calories: string; protein: string; carbs: string; fat: string };
type MealDraftState = Record<MealType, MealDraft>;
type MealActionState = Record<MealType, { isSaving: boolean; isDeleting: boolean }>;
type CommentDraftState = Record<string, string>;
type ThemePreference = "light" | "dark" | "system";
type IntegrationSettings = {
  smartwatchConnected: boolean;
  googleFitConnected: boolean;
  appleHealthConnected: boolean;
  stepTrackingEnabled: boolean;
  heartRateTrackingEnabled: boolean;
  todaySteps: number;
  currentHeartRate: number;
  lastSyncedAt: string | null;
};
type IntegrationAvailability = {
  googleFitAvailable: boolean;
  appleHealthAvailable: boolean;
};

const goals: TrainingGoal[] = ["Fat Loss", "Muscle Gain", "Strength", "General Fitness"];
const levels: TrainingLevel[] = ["Beginner", "Intermediate", "Advanced"];
const locations: TrainingLocation[] = ["Home", "Gym", "Hybrid"];
const schedules: Schedule[] = ["2 days/week", "3 days/week", "4 days/week", "5+ days/week"];
const equipmentOptions: EquipmentAvailable[] = [
  "Bodyweight Only",
  "Dumbbells + Bands",
  "Basic Home Kit",
  "Full Gym Access"
];
const heightUnits: HeightUnit[] = ["cm", "ft_in"];
const weightUnits: WeightUnit[] = ["kg", "lbs"];
const mealTypes: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snacks"];

const THEME_PREF_KEY = "fitnez_theme_preference_v1";
const FAVORITES_KEY_PREFIX = "fitnez_favorite_exercises_v1_";
const INTEGRATIONS_KEY_PREFIX = "fitnez_integrations_v1_";
const LIGHT_COLORS = {
  bg: "#F3F4F6",
  card: "#FFFFFF",
  text: "#111827",
  muted: "#6B7280",
  primary: "#0EA5E9",
  primaryDark: "#0284C7",
  border: "#D1D5DB",
  success: "#0F766E",
  danger: "#B91C1C",
  warning: "#B45309"
};

const DARK_COLORS = {
  bg: "#0B1220",
  card: "#111827",
  text: "#E5E7EB",
  muted: "#94A3B8",
  primary: "#38BDF8",
  primaryDark: "#0EA5E9",
  border: "#334155",
  success: "#34D399",
  danger: "#F87171",
  warning: "#FBBF24"
};
const recommendationPalette = [
  { bg: "#ECFEFF", border: "#67E8F9", iconBg: "#CFFAFE", iconColor: "#0E7490" },
  { bg: "#EEF2FF", border: "#A5B4FC", iconBg: "#E0E7FF", iconColor: "#4338CA" },
  { bg: "#F0FDF4", border: "#86EFAC", iconBg: "#DCFCE7", iconColor: "#166534" },
  { bg: "#FFF7ED", border: "#FDBA74", iconBg: "#FFEDD5", iconColor: "#9A3412" }
] as const;

const dashboardTabs: Array<{ key: DashboardTab; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: "Home", icon: "home-outline" },
  { key: "Workout", icon: "barbell-outline" },
  { key: "Progress", icon: "stats-chart-outline" },
  { key: "Nutrition", icon: "nutrition-outline" },
  { key: "Community", icon: "people-outline" },
  { key: "Profile", icon: "person-outline" }
];
const dashboardTabDescriptions: Record<DashboardTab, string> = {
  Home: "Your daily fitness overview, streak, and smart recommendations.",
  Workout: "Generate, start, and track today's workout plan with adaptive guidance.",
  Progress: "Review completed workouts, volume trends, PRs, and consistency insights.",
  Nutrition: "Build better eating habits with simple meal and hydration guidance.",
  Community: "Chat with your AI coach and stay motivated with support tools.",
  Profile: "Manage your personal details, training preferences, and account settings."
};
const DEFAULT_CARD_WIDTH = Math.min(Dimensions.get("window").width - 120, 320);
const CARD_GAP = 12;
const LOCAL_EXERCISE_MEDIA: Record<string, any> = {
  barbell_back_squat: require("./assets/Videos/Barbell Squats.mp4"),
  bench_press: require("./assets/Videos/Bench Press.mp4"),
  dumbbell_row: require("./assets/Videos/Dumbbell Row.mp4"),
  lat_pulldown: require("./assets/Videos/Lat Pulldown.mp4"),
  romanian_deadlift: require("./assets/Videos/Romanian deadlift.mp4"),
  overhead_press: require("./assets/Videos/Overhead Press.mp4"),
  plank: require("./assets/Videos/Plank.mp4"),
  push_up: require("./assets/Videos/Push Up.mp4"),
  walking_lunge: require("./assets/Videos/Walking Lunges.mp4"),
  bodyweight_lunge: require("./assets/Videos/Lunge.mp4")
};

function defaultProfile(email = ""): UserProfile {
  return {
    fullName: "",
    email,
    goal: "General Fitness",
    level: "Beginner",
    location: "Gym",
    schedule: "3 days/week",
    equipmentAvailable: "Basic Home Kit",
    heightCm: null,
    weightKg: null,
    heightUnit: "cm",
    weightUnit: "kg"
  };
}

function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.max(0, cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round((totalInches - feet * 12) * 10) / 10;
  return { feet, inches };
}

function feetInchesToCm(feet: number, inches: number): number {
  const safeFeet = Math.max(0, feet);
  const safeInches = Math.max(0, inches);
  return (safeFeet * 12 + safeInches) * 2.54;
}

function kgToLbs(kg: number): number {
  return kg * 2.2046226218;
}

function lbsToKg(lbs: number): number {
  return lbs / 2.2046226218;
}

function formatOneDecimal(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}

function heightUnitLabel(unit: HeightUnit): string {
  return unit === "cm" ? "cm" : "ft, in";
}

function locationLabel(location: TrainingLocation): string {
  return location === "Hybrid" ? "Hybrid (Home + Gym)" : location;
}

function muscleTagsFor(exercise: (typeof exerciseDatabase)[number]): string[] {
  const tags = [exercise.muscle];
  const lower = exercise.name.toLowerCase();
  if (lower.includes("squat") || lower.includes("lunge")) tags.push("Glutes", "Quads");
  if (lower.includes("press")) tags.push("Triceps");
  if (lower.includes("row") || lower.includes("pulldown")) tags.push("Lats");
  if (lower.includes("plank")) tags.push("Core Stability");
  return Array.from(new Set(tags));
}

function usedInWorkoutsFor(exercise: (typeof exerciseDatabase)[number]): string[] {
  const muscle = exercise.muscle.toLowerCase();
  if (muscle.includes("leg")) return ["Leg Day", "Lower Body Day"];
  if (muscle.includes("chest")) return ["Push Day", "Upper Body Day"];
  if (muscle.includes("back")) return ["Pull Day", "Back Day"];
  if (muscle.includes("shoulder")) return ["Shoulder Day", "Push Day"];
  if (muscle.includes("core")) return ["Core Day", "Conditioning Day"];
  return ["Full Body Day", "General Fitness Day"];
}

function difficultyFor(exercise: (typeof exerciseDatabase)[number]): "Beginner" | "Intermediate" | "Advanced" {
  return exercise.difficulty;
}

function resolveExerciseVideoSource(exercise: (typeof exerciseDatabase)[number]) {
  return LOCAL_EXERCISE_MEDIA[exercise.id] ?? exercise.mediaUrl;
}

function formatHeight(profile: UserProfile): string {
  if (profile.heightCm == null) {
    return "Not set";
  }
  if (profile.heightUnit === "cm") {
    return `${formatOneDecimal(profile.heightCm)} cm`;
  }
  const imperial = cmToFeetInches(profile.heightCm);
  return `${imperial.feet} ft ${formatOneDecimal(imperial.inches)} in`;
}

function defaultIntegrationSettings(): IntegrationSettings {
  return {
    smartwatchConnected: false,
    googleFitConnected: false,
    appleHealthConnected: false,
    stepTrackingEnabled: false,
    heartRateTrackingEnabled: false,
    todaySteps: 0,
    currentHeartRate: 0,
    lastSyncedAt: null
  };
}

function recommendationIcon(title: string): keyof typeof Ionicons.glyphMap {
  const t = title.toLowerCase();
  if (t.includes("rest") || t.includes("recovery") || t.includes("deload")) return "bed-outline";
  if (t.includes("volume") || t.includes("increase")) return "trending-up-outline";
  if (t.includes("swap") || t.includes("workout")) return "swap-horizontal-outline";
  if (t.includes("focus") || t.includes("today")) return "today-outline";
  return "sparkles-outline";
}

function firstNumber(value: string): number {
  const found = value.match(/\d+/);
  return found ? parseInt(found[0], 10) : 10;
}

function isTimeBasedTarget(value: string): boolean {
  const lower = value.toLowerCase();
  return lower.includes("s") || lower.includes("sec") || lower.includes("seconds");
}

function normalizeEquipmentCategory(equipment: string): string {
  const value = equipment.toLowerCase();
  if (value.includes("bodyweight")) return "Bodyweight";
  if (value.includes("dumbbell") || value.includes("kettlebell")) return "Dumbbells/Kettlebells";
  if (value.includes("barbell") || value.includes("ez bar")) return "Barbell";
  if (value.includes("cable")) return "Cable";
  if (value.includes("machine") || value.includes("press machine")) return "Machines";
  if (value.includes("bench")) return "Bench";
  if (value.includes("pull-up bar") || value.includes("dip bars")) return "Bars";
  return "Other";
}

function sessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildExerciseLog(exercise: WorkoutExercise, logs: SetLog[]): ExerciseLog {
  return {
    exerciseId: exercise.exerciseId,
    exerciseName: exercise.name,
    muscle: exercise.muscle,
    plannedSets: exercise.sets,
    completedSets: logs.length,
    skipped: false,
    sets: logs,
    volume: logs.reduce((sum, set) => sum + set.actualReps * set.weightKg, 0)
  };
}

function emptyMealDrafts(): MealDraftState {
  return {
    Breakfast: { description: "", calories: "", protein: "", carbs: "", fat: "" },
    Lunch: { description: "", calories: "", protein: "", carbs: "", fat: "" },
    Dinner: { description: "", calories: "", protein: "", carbs: "", fat: "" },
    Snacks: { description: "", calories: "", protein: "", carbs: "", fat: "" }
  };
}

function defaultMealActionState(): MealActionState {
  return {
    Breakfast: { isSaving: false, isDeleting: false },
    Lunch: { isSaving: false, isDeleting: false },
    Dinner: { isSaving: false, isDeleting: false },
    Snacks: { isSaving: false, isDeleting: false }
  };
}

function parsePositiveNumber(value: string): number {
  const parsed = parseFloat(value.trim());
  return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

function mealEntryId(mealType: MealType): string {
  return `meal_${mealType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [themePreference, setThemePreference] = useState<ThemePreference>("system");
  const systemColorScheme = useColorScheme();
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [showLaunchSplash, setShowLaunchSplash] = useState(true);
  const [screen, setScreen] = useState<Screen>("landing");
  const [activeTab, setActiveTab] = useState<DashboardTab>("Home");
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile());
  const [integrationSettings, setIntegrationSettings] = useState<IntegrationSettings>(defaultIntegrationSettings());
  const [isSyncingIntegrations, setIsSyncingIntegrations] = useState(false);
  const [integrationMessage, setIntegrationMessage] = useState("");
  const [integrationBannerMessage, setIntegrationBannerMessage] = useState("");
  const [integrationAvailability, setIntegrationAvailability] = useState<IntegrationAvailability>({
    googleFitAvailable: Platform.OS === "android",
    appleHealthAvailable: Platform.OS === "ios"
  });

  const [workoutHistory, setWorkoutHistory] = useState<WorkoutSession[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [workoutStartedAt, setWorkoutStartedAt] = useState<string>("");
  const [setInputs, setSetInputs] = useState<SetInputState>({});
  const [setLogs, setSetLogs] = useState<SetLogsState>({});
  const [skippedExercises, setSkippedExercises] = useState<SkippedState>({});
  const [playerMessage, setPlayerMessage] = useState("");
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("All");
  const [equipmentFilter, setEquipmentFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState<"All" | TrainingLocation>("All");
  const [libraryCardIndex, setLibraryCardIndex] = useState(0);
  const [libraryViewportWidth, setLibraryViewportWidth] = useState(DEFAULT_CARD_WIDTH);
  const [favoriteExerciseIds, setFavoriteExerciseIds] = useState<string[]>([]);
  const [selectedExerciseMedia, setSelectedExerciseMedia] = useState<(typeof exerciseDatabase)[number] | null>(null);
  const [isMediaModalVisible, setIsMediaModalVisible] = useState(false);
  const [modalVideoToken, setModalVideoToken] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: "coach",
      text: "I am your AI Coach. Ask me what to train, equipment swaps, or short workout options."
    }
  ]);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [aiAdaptive, setAiAdaptive] = useState<AdaptiveAdjustment | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<CoachRecommendation[] | null>(null);
  const [dailyNutritionLog, setDailyNutritionLog] = useState<DailyNutritionLog>({
    dateKey: todayDateKey(),
    meals: []
  });
  const [mealDrafts, setMealDrafts] = useState<MealDraftState>(emptyMealDrafts());
  const [mealActionState, setMealActionState] = useState<MealActionState>(defaultMealActionState());
  const [nutritionMessage, setNutritionMessage] = useState("");
  const [isLoadingNutrition, setIsLoadingNutrition] = useState(false);
  const [isNutritionAIThinking, setIsNutritionAIThinking] = useState(false);
  const [aiNutritionTips, setAiNutritionTips] = useState<string[]>([]);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [aiRefreshTick, setAiRefreshTick] = useState(0);
  const [remoteBadgeState, setRemoteBadgeState] = useState<RemoteBadgeState>({});
  const [friends, setFriends] = useState<CommunityFriend[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [communityChallenges, setCommunityChallenges] = useState<CommunityChallenge[]>([]);
  const [challengeProgress, setChallengeProgress] = useState<CommunityChallengeProgress[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<CommunityFriendRequest[]>([]);
  const [outgoingFriendRequests, setOutgoingFriendRequests] = useState<CommunityFriendRequest[]>([]);
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<{
    userId: string;
    userName: string;
    workoutsThisWeek: number;
  }[]>([]);
  const [friendSearchEmailInput, setFriendSearchEmailInput] = useState("");
  const [friendSearchResult, setFriendSearchResult] = useState<CommunityUserSearchResult | null>(null);
  const [isLoadingCommunity, setIsLoadingCommunity] = useState(false);
  const [communityMessage, setCommunityMessage] = useState("");
  const [postInput, setPostInput] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<CommentDraftState>({});
  const resolvedTheme: Exclude<ThemePreference, "system"> =
    themePreference === "system" ? (systemColorScheme === "dark" ? "dark" : "light") : themePreference;
  const isDarkTheme = resolvedTheme === "dark";
  const colors = isDarkTheme ? DARK_COLORS : LIGHT_COLORS;
  const styles = useMemo(() => createStyles(colors, isDarkTheme), [colors, isDarkTheme]);
  const landingContentOpacity = useRef(new Animated.Value(0)).current;
  const landingContentTranslateY = useRef(new Animated.Value(24)).current;
  const landingBadgeScale = useRef(new Animated.Value(0.9)).current;
  const landingOrbShift = useRef(new Animated.Value(0)).current;
  const landingCtaScale = useRef(new Animated.Value(1)).current;
  const communityRealtimeRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const weeklyPlan: WeeklyWorkoutPlan = useMemo(
    () => generateWeeklyPlan(profile, workoutHistory),
    [profile, workoutHistory]
  );
  const workoutPlan = weeklyPlan.days[Math.min(selectedDayIndex, Math.max(weeklyPlan.days.length - 1, 0))];
  const progress = useMemo(() => calculateProgressMetrics(workoutHistory), [workoutHistory]);
  const indexedExercises = useMemo(
    () =>
      exerciseDatabase.map((exercise) => {
        const equipmentCategory = normalizeEquipmentCategory(exercise.equipment);
        return {
          exercise,
          equipmentCategory,
          searchText: `${exercise.name} ${exercise.muscle} ${exercise.equipment}`.toLowerCase()
        };
      }),
    []
  );
  const muscleOptions = useMemo(
    () => ["All", ...Array.from(new Set(indexedExercises.map((item) => item.exercise.muscle))).sort()],
    []
  );
  const equipmentOptionsForFilter = useMemo(
    () => ["All", ...Array.from(new Set(indexedExercises.map((item) => item.equipmentCategory))).sort()],
    [indexedExercises]
  );
  const locationOptionsForFilter = useMemo(
    () => (["All", ...locations] as Array<"All" | TrainingLocation>).map((option) => ({
      key: option,
      label: option === "All" ? "All" : locationLabel(option)
    })),
    []
  );
  const muscleOptionsForFilter = useMemo(
    () => muscleOptions.map((option) => ({ key: option, label: option })),
    [muscleOptions]
  );
  const equipmentOptionsForFilterChips = useMemo(
    () => equipmentOptionsForFilter.map((option) => ({ key: option, label: option })),
    [equipmentOptionsForFilter]
  );
  const handleSelectMuscleFilter = useCallback((option: string) => setMuscleFilter(option), []);
  const handleSelectEquipmentFilter = useCallback((option: string) => setEquipmentFilter(option), []);
  const handleSelectLocationFilter = useCallback(
    (option: string) => setLocationFilter(option as "All" | TrainingLocation),
    []
  );
  const filteredExercises = useMemo(() => {
    const query = exerciseSearch.trim().toLowerCase();
    return indexedExercises
      .filter(({ exercise, equipmentCategory, searchText }) => {
        const matchesSearch = query.length === 0 || searchText.includes(query);
        const matchesMuscle = muscleFilter === "All" || exercise.muscle === muscleFilter;
        const matchesEquipment = equipmentFilter === "All" || equipmentCategory === equipmentFilter;
        const matchesLocation =
          locationFilter === "All"
            ? true
            : locationFilter === "Hybrid"
              ? exercise.location === "Gym" || exercise.location === "Home" || exercise.location === "Both"
              : exercise.location === locationFilter || exercise.location === "Both";
        return matchesSearch && matchesMuscle && matchesEquipment && matchesLocation;
      })
      .map((item) => item.exercise);
  }, [equipmentFilter, exerciseSearch, indexedExercises, locationFilter, muscleFilter]);
  const activeLibraryExercise = filteredExercises[libraryCardIndex] ?? null;
  const libraryCardWidth = Math.min(340, Math.max(220, libraryViewportWidth - 6));
  const libraryHorizontalInset = Math.max(0, (libraryViewportWidth - libraryCardWidth) / 2);
  const relatedSuggestions = useMemo(() => {
    if (!activeLibraryExercise) return [];
    return exerciseDatabase
      .filter(
        (exercise) =>
          exercise.id !== activeLibraryExercise.id &&
          exercise.muscle === activeLibraryExercise.muscle &&
          (exercise.location === "Both" || exercise.location === profile.location || profile.location === "Hybrid")
      )
      .slice(0, 3);
  }, [activeLibraryExercise, profile.location]);
  const isWorkoutReadyToFinish = useMemo(() => {
    if (!activePlan) return false;
    return activePlan.exercises.every((exercise) => {
      const loggedCount = setLogs[exercise.exerciseId]?.length ?? 0;
      return loggedCount >= exercise.sets;
    });
  }, [activePlan, setLogs]);
  const goalChipOptions = useMemo(() => goals.map((goal) => ({ key: goal, label: goal })), []);
  const levelChipOptions = useMemo(() => levels.map((level) => ({ key: level, label: level })), []);
  const locationChipOptions = useMemo(
    () => locations.map((location) => ({ key: location, label: locationLabel(location) })),
    []
  );
  const scheduleChipOptions = useMemo(() => schedules.map((schedule) => ({ key: schedule, label: schedule })), []);
  const equipmentChipOptions = useMemo(
    () => equipmentOptions.map((equipment) => ({ key: equipment, label: equipment })),
    []
  );
  const fallbackAdaptive = useMemo(() => getAdaptiveAdjustment(workoutHistory), [workoutHistory]);
  const fallbackRecommendations = useMemo(
    () => getSmartRecommendations(profile, workoutHistory, weeklyPlan),
    [profile, workoutHistory, weeklyPlan]
  );
  const computedBadges: Badge[] = useMemo(
    () => getMotivationBadges(profile, workoutHistory, progress.currentStreak),
    [profile, workoutHistory, progress.currentStreak]
  );
  const badges: Badge[] = useMemo(
    () =>
      computedBadges.map((badge) => {
        const remote = remoteBadgeState[badge.id];
        return {
          ...badge,
          title: remote?.title || badge.title,
          unlocked: Boolean(remote?.unlocked) || badge.unlocked,
          progressText: badge.progressText,
          progressPercent: badge.progressPercent,
          unlockedAt: remote?.unlockedAt
        };
      }),
    [computedBadges, remoteBadgeState]
  );
  const badgeHighlights: Badge[] = useMemo(
    () =>
      [...badges]
        .sort((a, b) => {
          if (b.progressPercent !== a.progressPercent) {
            return b.progressPercent - a.progressPercent;
          }
          const aUnlock = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
          const bUnlock = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
          if (bUnlock !== aUnlock) {
            return bUnlock - aUnlock;
          }
          return a.title.localeCompare(b.title);
        })
        .slice(0, 4),
    [badges]
  );
  const adaptive = aiAdaptive ?? fallbackAdaptive;
  const recommendations = aiRecommendations ?? fallbackRecommendations;
  const nutritionTargets: NutritionTargets = useMemo(() => calculateNutritionTargets(profile), [profile]);
  const nutritionTotals = useMemo(() => calculateNutritionTotals(dailyNutritionLog), [dailyNutritionLog]);
  const localNutritionTips = useMemo(
    () => getLocalNutritionCoachTips(profile.goal, nutritionTargets, nutritionTotals),
    [profile.goal, nutritionTargets, nutritionTotals]
  );
  const nutritionTips = aiNutritionTips.length > 0 ? aiNutritionTips : localNutritionTips;
  const fallbackCommunityLeaderboard = useMemo(
    () =>
      buildLeaderboard(
        currentUser?.id ?? "guest_user",
        profile.fullName.trim() || "You",
        {
          friends,
          incomingFriendRequests,
          outgoingFriendRequests,
          posts: communityPosts,
          challenges: communityChallenges,
          challengeProgress
        },
        workoutHistory
      ),
    [
      challengeProgress,
      communityChallenges,
      communityPosts,
      currentUser?.id,
      friends,
      incomingFriendRequests,
      outgoingFriendRequests,
      profile.fullName,
      workoutHistory
    ]
  );
  const communityLeaderboard = weeklyLeaderboard.length > 0 ? weeklyLeaderboard : fallbackCommunityLeaderboard;

  useEffect(() => {
    async function loadThemePreference() {
      const stored = await AsyncStorage.getItem(THEME_PREF_KEY);
      if (stored === "light" || stored === "dark" || stored === "system") {
        setThemePreference(stored);
      }
    }
    void loadThemePreference();
  }, []);

  async function updateThemePreference(next: ThemePreference) {
    setThemePreference(next);
    await AsyncStorage.setItem(THEME_PREF_KEY, next);
  }

  useEffect(() => {
    async function loadFavorites() {
      if (!currentUser?.id) {
        setFavoriteExerciseIds([]);
        return;
      }
      const stored = await AsyncStorage.getItem(`${FAVORITES_KEY_PREFIX}${currentUser.id}`);
      if (!stored) {
        setFavoriteExerciseIds([]);
        return;
      }
      try {
        const parsed = JSON.parse(stored) as string[];
        setFavoriteExerciseIds(Array.isArray(parsed) ? parsed : []);
      } catch {
        setFavoriteExerciseIds([]);
      }
    }
    void loadFavorites();
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    void AsyncStorage.setItem(`${FAVORITES_KEY_PREFIX}${currentUser.id}`, JSON.stringify(favoriteExerciseIds));
  }, [favoriteExerciseIds, currentUser?.id]);

  useEffect(() => {
    async function loadIntegrations() {
      if (!currentUser?.id) {
        setIntegrationSettings(defaultIntegrationSettings());
        setIntegrationMessage("");
        setIsSyncingIntegrations(false);
        return;
      }
      const [googleAuth, appleAuth] = await Promise.all([
        isGoogleFitAuthenticated().catch(() => false),
        isHealthKitAuthorized().catch(() => false)
      ]);
      setIntegrationAvailability({
        googleFitAvailable: Platform.OS === "android",
        appleHealthAvailable: Platform.OS === "ios"
      });
      const raw = await AsyncStorage.getItem(`${INTEGRATIONS_KEY_PREFIX}${currentUser.id}`);
      if (!raw) {
        setIntegrationSettings((prev) => ({
          ...defaultIntegrationSettings(),
          smartwatchConnected: prev.smartwatchConnected,
          googleFitConnected: googleAuth,
          appleHealthConnected: appleAuth
        }));
        return;
      }
      try {
        const parsed = JSON.parse(raw) as Partial<IntegrationSettings>;
        setIntegrationSettings({
          ...defaultIntegrationSettings(),
          ...parsed,
          googleFitConnected: googleAuth,
          appleHealthConnected: appleAuth
        });
      } catch {
        setIntegrationSettings((prev) => ({
          ...defaultIntegrationSettings(),
          smartwatchConnected: prev.smartwatchConnected,
          googleFitConnected: googleAuth,
          appleHealthConnected: appleAuth
        }));
      }
    }
    void loadIntegrations();
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    void AsyncStorage.setItem(`${INTEGRATIONS_KEY_PREFIX}${currentUser.id}`, JSON.stringify(integrationSettings));
  }, [integrationSettings, currentUser?.id]);

  useEffect(() => {
    if (filteredExercises.length === 0) {
      setLibraryCardIndex(0);
      return;
    }
    setLibraryCardIndex((prev) => Math.min(prev, filteredExercises.length - 1));
  }, [filteredExercises.length]);

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowLaunchSplash(false);
    }, 1400);
    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    if (screen !== "landing") {
      return;
    }

    landingContentOpacity.setValue(0);
    landingContentTranslateY.setValue(24);
    landingBadgeScale.setValue(0.9);

    Animated.parallel([
      Animated.timing(landingContentOpacity, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(landingContentTranslateY, {
        toValue: 0,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(landingBadgeScale, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true
      })
    ]).start();

    const orbLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(landingOrbShift, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(landingOrbShift, {
          toValue: -1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(landingOrbShift, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );
    orbLoop.start();

    const ctaLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(landingCtaScale, {
          toValue: 1.03,
          duration: 1300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(landingCtaScale, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        })
      ])
    );
    ctaLoop.start();

    return () => {
      orbLoop.stop();
      ctaLoop.stop();
      landingOrbShift.setValue(0);
      landingCtaScale.setValue(1);
    };
  }, [
    landingBadgeScale,
    landingContentOpacity,
    landingContentTranslateY,
    landingCtaScale,
    landingOrbShift,
    screen
  ]);

  useEffect(() => {
    async function bootstrapAuth() {
      if (!isSupabaseConfigured) {
        setAuthMessage("Supabase is not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.");
        setIsBootstrapping(false);
        return;
      }

      try {
        const existingSession = await restoreSession();
        if (!existingSession) {
          return;
        }

        setCurrentUser(existingSession.user);
        setEmail(existingSession.user.email);
        setProfile(existingSession.profile ?? defaultProfile(existingSession.user.email));
        setScreen(existingSession.user.onboardingCompleted ? "dashboard" : "onboarding");

        // Sync health data to backend (non-blocking)
        const { syncLocalHealthDataToBackend } = await import("./src/healthSyncService");
        syncLocalHealthDataToBackend(existingSession.user.id)
          .then(result => {
            if (result.synced > 0) {
              console.log(`📊 Synced ${result.synced} health records to backend`);
            }
          })
          .catch(err => console.warn("Health sync on launch failed:", err));
      } catch {
        setAuthMessage("Could not restore session. Please sign in again.");
      } finally {
        setIsBootstrapping(false);
      }
    }

    void bootstrapAuth();
  }, []);

  useEffect(() => {
    async function loadHistory() {
      if (!currentUser?.id) {
        setWorkoutHistory([]);
        setPendingSyncCount(0);
        return;
      }
      setIsLoadingHistory(true);
      const localHistory = await getWorkoutHistory(currentUser.id);
      let mergedHistory = localHistory;

      if (isSupabaseConfigured) {
        try {
          const remoteHistory = await fetchWorkoutSessionsRemote(currentUser.id);
          mergedHistory = mergeWorkoutHistory(localHistory, remoteHistory);
          await saveWorkoutHistory(currentUser.id, mergedHistory);
          setIsOfflineMode(false);
          setAiRefreshTick((prev) => prev + 1);
        } catch {
          setIsOfflineMode(true);
        }
      }

      setWorkoutHistory(mergedHistory);
      setPendingSyncCount(getUnsyncedWorkoutSessions(mergedHistory).length);
      setIsLoadingHistory(false);
    }

    void loadHistory();
  }, [currentUser?.id]);

  useEffect(() => {
    async function loadNutritionLog() {
      if (!currentUser?.id) {
        setDailyNutritionLog({ dateKey: todayDateKey(), meals: [] });
        return;
      }
      setIsLoadingNutrition(true);
      const dateKey = todayDateKey();
      try {
        const remoteLog = await fetchDailyNutritionLogRemote(currentUser.id, dateKey);
        setDailyNutritionLog(remoteLog);
        await saveDailyNutritionLog(currentUser.id, remoteLog);
        setIsOfflineMode(false);
      } catch {
        const localLog = await getDailyNutritionLog(currentUser.id, dateKey);
        setDailyNutritionLog(localLog);
        setIsOfflineMode(true);
      }
      setIsLoadingNutrition(false);
    }

    void loadNutritionLog();
  }, [currentUser?.id]);

  useEffect(() => {
    async function loadCommunity() {
      if (!currentUser?.id) {
        setFriends([]);
        setIncomingFriendRequests([]);
        setOutgoingFriendRequests([]);
        setWeeklyLeaderboard([]);
        setFriendSearchResult(null);
        setCommunityPosts([]);
        setCommunityChallenges([]);
        setChallengeProgress([]);
        setIsLoadingCommunity(false);
        return;
      }
      setIsLoadingCommunity(true);
      try {
        const [state, leaderboard] = await Promise.all([
          getCommunityState(currentUser.id),
          fetchWeeklyLeaderboard(currentUser.id)
        ]);
        setFriends(state.friends);
        setIncomingFriendRequests(state.incomingFriendRequests);
        setOutgoingFriendRequests(state.outgoingFriendRequests);
        setCommunityPosts(state.posts);
        setCommunityChallenges(state.challenges);
        setChallengeProgress(state.challengeProgress);
        setWeeklyLeaderboard(leaderboard);
      } catch {
        const state = await getCommunityState(currentUser.id);
        setFriends(state.friends);
        setIncomingFriendRequests(state.incomingFriendRequests);
        setOutgoingFriendRequests(state.outgoingFriendRequests);
        setCommunityPosts(state.posts);
        setCommunityChallenges(state.challenges);
        setChallengeProgress(state.challengeProgress);
        setWeeklyLeaderboard([]);
      }
      setIsLoadingCommunity(false);
    }

    void loadCommunity();
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id || !isSupabaseConfigured) {
      setRemoteBadgeState({});
      return;
    }
    const userId = currentUser.id;
    let cancelled = false;
    async function syncBadges() {
      try {
        const state = await syncUserBadgesRemote(userId, computedBadges);
        if (!cancelled) {
          setRemoteBadgeState(state);
        }
      } catch {
        if (!cancelled) {
          setRemoteBadgeState({});
        }
      }
    }
    void syncBadges();
    return () => {
      cancelled = true;
    };
  }, [computedBadges, currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id || !isSupabaseConfigured) {
      return;
    }

    const queueCommunityRefresh = () => {
      if (communityRealtimeRefreshTimer.current) {
        clearTimeout(communityRealtimeRefreshTimer.current);
      }
      communityRealtimeRefreshTimer.current = setTimeout(() => {
        if (currentUser?.id) {
          void refreshCommunityState(currentUser.id);
        }
      }, 450);
    };

    const channel = supabase
      .channel(`community_live_${currentUser.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_posts" }, queueCommunityRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_post_likes" }, queueCommunityRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_post_comments" }, queueCommunityRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_friends" }, queueCommunityRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_friend_requests" }, queueCommunityRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_challenge_progress" }, queueCommunityRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "community_challenge_logs" }, queueCommunityRefresh)
      .subscribe();

    return () => {
      if (communityRealtimeRefreshTimer.current) {
        clearTimeout(communityRealtimeRefreshTimer.current);
        communityRealtimeRefreshTimer.current = null;
      }
      void supabase.removeChannel(channel);
    };
  }, [currentUser?.id]);

  useEffect(() => {
    if (restSecondsLeft <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [restSecondsLeft]);

  useEffect(() => {
    if (!currentUser) {
      setAiAdaptive(null);
      setAiRecommendations(null);
      return;
    }

    let cancelled = false;
    async function refreshAIInsights() {
      try {
        const ai = await fetchAIInsights(profile, weeklyPlan, workoutHistory);
        if (!cancelled) {
          setAiAdaptive(ai.adaptive);
          setAiRecommendations(ai.recommendations);
        }
      } catch {
        if (!cancelled) {
          setAiAdaptive(null);
          setAiRecommendations(null);
        }
      }
    }

    void refreshAIInsights();
    return () => {
      cancelled = true;
    };
  }, [aiRefreshTick, currentUser, profile, weeklyPlan, workoutHistory]);

  async function runBackgroundSync(userId: string, nutritionLogOverride?: DailyNutritionLog): Promise<boolean> {
    if (!isSupabaseConfigured) {
      return false;
    }

    try {
      const localHistory = await getWorkoutHistory(userId);
      let nextHistory = localHistory;
      for (const unsynced of getUnsyncedWorkoutSessions(localHistory)) {
        const syncedAt = await upsertWorkoutSessionRemote(userId, unsynced);
        nextHistory = nextHistory.map((session) =>
          session.id === unsynced.id ? markWorkoutSessionSynced(session, syncedAt) : session
        );
      }
      await saveWorkoutHistory(userId, nextHistory);
      setWorkoutHistory(nextHistory);
      setPendingSyncCount(getUnsyncedWorkoutSessions(nextHistory).length);

      const logToSync = nutritionLogOverride ?? dailyNutritionLog;
      await syncDailyNutritionLogRemote(userId, logToSync);
      const refreshedNutrition = await fetchDailyNutritionLogRemote(userId, logToSync.dateKey);
      setDailyNutritionLog(refreshedNutrition);
      await saveDailyNutritionLog(userId, refreshedNutrition);

      setIsOfflineMode(false);
      setAiRefreshTick((prev) => prev + 1);
      return true;
    } catch (error) {
      console.warn("[Nutrition Sync] Background sync failed", error);
      setNutritionMessage("Nutrition sync is offline right now. Your entries are saved locally and will retry.");
      setIsOfflineMode(true);
      return false;
    }
  }

  useEffect(() => {
    if (!currentUser?.id || !isSupabaseConfigured) {
      return;
    }
    const userId = currentUser.id;
    let cancelled = false;

    async function syncNow() {
      if (cancelled) {
        return;
      }
      await runBackgroundSync(userId);
    }

    void syncNow();
    const timer = setInterval(() => {
      void syncNow();
    }, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [currentUser?.id, dailyNutritionLog]);

  useEffect(() => {
    if (!integrationMessage) {
      setIntegrationBannerMessage("");
      return;
    }
    setIntegrationBannerMessage(integrationMessage);
    const timer = setTimeout(() => {
      setIntegrationBannerMessage("");
    }, 5000);
    return () => clearTimeout(timer);
  }, [integrationMessage]);

  const canAuthSubmit = email.trim().length > 3 && password.trim().length >= 6;
  const canCompleteOnboarding =
    profile.fullName.trim().length >= 2 &&
    (profile.heightCm ?? 0) > 0 &&
    (profile.weightKg ?? 0) > 0;
  const displayedHeightCm = profile.heightCm == null ? null : profile.heightCm;
  const displayedHeightFeetInches = profile.heightCm == null ? null : cmToFeetInches(profile.heightCm);
  const displayedWeight =
    profile.weightKg == null ? null : profile.weightUnit === "kg" ? profile.weightKg : kgToLbs(profile.weightKg);

  async function handleAuthSubmit() {
    setAuthMessage("");
    setIsSubmittingAuth(true);
    try {
      const result = authMode === "signup" ? await signUp(email, password) : await signIn(email, password);

      if (!result.user) {
        setAuthMessage(result.error ?? "Unable to continue. Try again.");
        return;
      }

      const user = result.user;
      setCurrentUser(user);
      setEmail(user.email);
      setProfile(result.profile ?? defaultProfile(user.email));
      setScreen(user.onboardingCompleted ? "dashboard" : "onboarding");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed on this device. Please try again.";
      setAuthMessage(message);
    } finally {
      setIsSubmittingAuth(false);
    }
  }

  async function handleGoogleAuth() {
    setAuthMessage("");
    setIsSubmittingAuth(true);
    try {
      const result = await signInWithGoogle();
      if (!result.user) {
        setAuthMessage(result.error ?? "Google sign-in failed. Please try again.");
        return;
      }

      const user = result.user;
      setCurrentUser(user);
      setEmail(user.email);
      setProfile(result.profile ?? defaultProfile(user.email));
      setScreen(user.onboardingCompleted ? "dashboard" : "onboarding");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google sign-in failed. Please try again.";
      setAuthMessage(message);
    } finally {
      setIsSubmittingAuth(false);
    }
  }

  async function handleSaveOnboarding() {
    if (!currentUser) {
      setAuthMessage("No active account found. Please sign in again.");
      setScreen("login");
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await saveUserProfile(currentUser, {
        ...profile,
        email: currentUser.email
      });

      if (!updated.user || !updated.profile) {
        setAuthMessage(updated.error ?? "Could not save profile. Please sign in again.");
        setScreen("onboarding");
        return;
      }

      setCurrentUser(updated.user);
      setProfile(updated.profile);
      setScreen("dashboard");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Profile save failed on this device. Please try again.";
      setAuthMessage(message);
      setScreen("onboarding");
    } finally {
      setIsSavingProfile(false);
    }
  }

  function startWorkout(plan = workoutPlan) {
    const inputs: SetInputState = {};
    for (const exercise of plan.exercises) {
      inputs[exercise.exerciseId] = {
        reps: `${firstNumber(exercise.reps)}`,
        weightKg: "0"
      };
    }
    setActivePlan(plan);
    setWorkoutStartedAt(new Date().toISOString());
    setSetInputs(inputs);
    setSetLogs({});
    setSkippedExercises({});
    setCurrentExerciseIndex(0);
    setPlayerMessage("");
    setRestSecondsLeft(0);
    setScreen("workoutPlayer");
  }

  function openExerciseMediaModal(exercise: (typeof exerciseDatabase)[number]) {
    setSelectedExerciseMedia(exercise);
    setModalVideoToken((prev) => prev + 1);
    setIsMediaModalVisible(true);
  }

  function closeExerciseMediaModal() {
    setIsMediaModalVisible(false);
    setTimeout(() => setSelectedExerciseMedia(null), 220);
  }

  function toggleExerciseFavorite(exerciseId: string) {
    setFavoriteExerciseIds((prev) =>
      prev.includes(exerciseId) ? prev.filter((id) => id !== exerciseId) : [...prev, exerciseId]
    );
  }

  function toggleIntegration(
    field:
      | "smartwatchConnected"
      | "stepTrackingEnabled"
      | "heartRateTrackingEnabled"
  ) {
    setIntegrationSettings((prev) => {
      if (field === "smartwatchConnected" && !prev.smartwatchConnected) {
        const providerConnected =
          (Platform.OS === "android" && prev.googleFitConnected) ||
          (Platform.OS === "ios" && prev.appleHealthConnected);
        if (!providerConnected) {
          setIntegrationMessage(
            Platform.OS === "android"
              ? "Connect Google Fit first, then connect your watch."
              : "Connect Apple Health first, then connect your watch."
          );
          return prev;
        }
      }
      const next = { ...prev, [field]: !prev[field] };
      if (field === "smartwatchConnected" && !next.smartwatchConnected) {
        next.stepTrackingEnabled = false;
        next.heartRateTrackingEnabled = false;
      }
      return next;
    });
  }

  async function handleToggleGoogleFitIntegration() {
    if (Platform.OS !== "android") {
      setIntegrationMessage("Google Fit is available on Android only.");
      return;
    }
    if (integrationSettings.googleFitConnected) {
      await revokeGoogleFitAccess();
      setIntegrationSettings((prev) => ({ ...prev, googleFitConnected: false }));
      setIntegrationMessage("Google Fit disconnected.");
      return;
    }
    const result = await connectGoogleFit();
    if (!result.success) {
      setIntegrationMessage(result.error ?? "Could not connect Google Fit.");
      return;
    }
    const verified = await isGoogleFitAuthenticated().catch(() => false);
    setIntegrationSettings((prev) => ({ ...prev, googleFitConnected: verified }));
    if (!verified) {
      setIntegrationMessage("Google Fit connection could not be verified in this runtime.");
      return;
    }
    setIntegrationMessage("Google Fit connected.");
  }

  async function handleToggleAppleHealthIntegration() {
    if (Platform.OS !== "ios") {
      setIntegrationMessage("Apple Health is available on iOS only.");
      return;
    }
    if (integrationSettings.appleHealthConnected) {
      await revokeHealthKitAccess();
      setIntegrationSettings((prev) => ({ ...prev, appleHealthConnected: false }));
      setIntegrationMessage("Apple Health disconnected.");
      return;
    }
    const granted = await requestHealthKitPermissions();
    if (!granted) {
      setIntegrationMessage("Could not connect Apple Health. Ensure permissions are granted.");
      return;
    }
    const verified = await isHealthKitAuthorized().catch(() => false);
    setIntegrationSettings((prev) => ({ ...prev, appleHealthConnected: verified }));
    if (!verified) {
      setIntegrationMessage("Apple Health connection could not be verified in this runtime.");
      return;
    }
    setIntegrationMessage("Apple Health connected.");
  }

  async function syncIntegrationsNow() {
    if (!currentUser?.id) {
      setIntegrationMessage("Sign in first to sync integrations.");
      return;
    }
    setIsSyncingIntegrations(true);
    setIntegrationMessage("");
    try {
      if (!integrationSettings.stepTrackingEnabled && !integrationSettings.heartRateTrackingEnabled) {
        setIntegrationMessage("Enable Step Tracking or Heart Rate before syncing.");
        return;
      }
      const dateKey = todayDateKey();
      let summary = null as Awaited<ReturnType<typeof fetchFromGoogleFit>> | null;

      if (integrationSettings.googleFitConnected && Platform.OS === "android") {
        summary = await fetchFromGoogleFit(currentUser.id, dateKey);
      }
      if (!summary && integrationSettings.appleHealthConnected && Platform.OS === "ios") {
        summary = await fetchFromAppleHealth(currentUser.id, dateKey);
      }

      if (!summary) {
        setIntegrationMessage("No health data returned. Confirm device permissions and provider connection.");
        return;
      }

      await saveDailyHealthSummary(summary, currentUser.id);

      setIntegrationSettings((prev) => ({
        ...prev,
        todaySteps: prev.stepTrackingEnabled ? summary.steps : prev.todaySteps,
        currentHeartRate: prev.heartRateTrackingEnabled ? summary.averageHeartRate : prev.currentHeartRate,
        lastSyncedAt: summary.lastSyncedAt
      }));

      setIntegrationMessage(
        `Synced ${summary.provider === "google-fit" ? "Google Fit" : "Apple Health"} data successfully.`
      );
    } catch {
      setIntegrationMessage("Could not sync integrations right now. Try again.");
    } finally {
      setIsSyncingIntegrations(false);
    }
  }

  function startWorkoutFromExercise(exerciseId: string) {
    const base = exerciseDatabase.find((item) => item.id === exerciseId);
    if (!base) return;
    const pool = exerciseDatabase.filter(
      (item) =>
        item.id !== base.id &&
        (item.location === "Both" || profile.location === "Hybrid" || item.location === profile.location)
    );
    const pick = [base, ...pool.slice(0, 5)];
    const plan: WorkoutPlan = {
      dayLabel: "Now",
      title: `Interactive Workout - ${base.muscle} Focus`,
      goal: profile.goal,
      location: profile.location,
      generatedAt: new Date().toISOString(),
      durationMinutes: Math.max(20, pick.reduce((sum, item) => sum + item.restSeconds / 30 + item.defaultSets * 2, 0)),
      warmup: ["2-3 min easy cardio", "Dynamic mobility for target muscle"],
      exercises: pick.map((item) => ({
        exerciseId: item.id,
        name: item.name,
        sets: item.defaultSets,
        reps: item.repRange,
        restSeconds: item.restSeconds,
        instructions: item.instructions,
        muscle: item.muscle
      })),
      cooldown: ["Light stretch 3 min", "Easy breathing 1-2 min"]
    };
    startWorkout(plan);
  }

  function logSet(exercise: WorkoutExercise) {
    if (restSecondsLeft > 0) {
      setPlayerMessage(`Rest in progress. Wait ${restSecondsLeft}s before logging the next set.`);
      return;
    }
    if (skippedExercises[exercise.exerciseId]) {
      setPlayerMessage("This exercise is marked as skipped.");
      return;
    }
    const existing = setLogs[exercise.exerciseId] ?? [];
    if (existing.length >= exercise.sets) {
      setPlayerMessage(`All planned sets logged for ${exercise.name}.`);
      return;
    }

    const input = setInputs[exercise.exerciseId] ?? { reps: `${firstNumber(exercise.reps)}`, weightKg: "0" };
    const actualReps = parseInt(input.reps, 10);
    const weightKg = parseFloat(input.weightKg);
    if (Number.isNaN(actualReps) || actualReps <= 0) {
      setPlayerMessage("Enter reps greater than 0.");
      return;
    }
    if (Number.isNaN(weightKg) || weightKg < 0) {
      setPlayerMessage("Enter weight as 0 or a positive number.");
      return;
    }

    const nextSet: SetLog = {
      setNumber: existing.length + 1,
      targetReps: exercise.reps,
      actualReps,
      weightKg,
      completedAt: new Date().toISOString(),
      restSeconds: exercise.restSeconds
    };

    setSetLogs((prev) => ({
      ...prev,
      [exercise.exerciseId]: [...existing, nextSet]
    }));
    Vibration.vibrate(25);
    setPlayerMessage(`${exercise.name} set ${nextSet.setNumber} logged.`);
    setRestSecondsLeft(exercise.restSeconds);
  }

  function undoLastSet(exercise: WorkoutExercise) {
    const existing = setLogs[exercise.exerciseId] ?? [];
    if (existing.length === 0) {
      return;
    }
    setSetLogs((prev) => ({
      ...prev,
      [exercise.exerciseId]: existing.slice(0, -1)
    }));
    setPlayerMessage(`Removed latest set for ${exercise.name}.`);
  }

  function skipCurrentExercise() {
    if (!activePlan) {
      return;
    }
    const exercise = activePlan.exercises[currentExerciseIndex];
    if (!exercise) {
      return;
    }
    setSkippedExercises((prev) => ({ ...prev, [exercise.exerciseId]: true }));
    setPlayerMessage(`${exercise.name} skipped.`);
    setCurrentExerciseIndex((prev) => Math.min(prev + 1, activePlan.exercises.length - 1));
  }

  async function finishWorkout() {
    if (!currentUser || !activePlan || !workoutStartedAt) {
      return;
    }

    const exerciseLogs = activePlan.exercises
      .map((exercise) => {
        const logs = setLogs[exercise.exerciseId] ?? [];
        const base = buildExerciseLog(exercise, logs);
        return {
          ...base,
          skipped: skippedExercises[exercise.exerciseId] ?? false
        };
      })
      .filter((log) => log.sets.length > 0 || log.skipped);

    if (exerciseLogs.length === 0) {
      setPlayerMessage("Log at least one set before finishing workout.");
      return;
    }

    const session: WorkoutSession = {
      id: sessionId(),
      userId: currentUser.id,
      planTitle: activePlan.title,
      goal: activePlan.goal,
      location: activePlan.location,
      startedAt: workoutStartedAt,
      completedAt: new Date().toISOString(),
      totalVolume: exerciseLogs.reduce((sum, log) => sum + log.volume, 0),
      totalSets: exerciseLogs.reduce((sum, log) => sum + log.sets.length, 0),
      exerciseLogs,
      syncedAt: undefined
    };

    try {
      let nextHistory = [...workoutHistory.filter((item) => item.id !== session.id), session].sort(
        (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
      );

      setWorkoutHistory(nextHistory);
      setPendingSyncCount(getUnsyncedWorkoutSessions(nextHistory).length);
      await saveWorkoutSession(currentUser.id, session);

      if (isSupabaseConfigured) {
        try {
          const syncedAt = await upsertWorkoutSessionRemote(currentUser.id, session);
          nextHistory = nextHistory.map((item) => (item.id === session.id ? { ...item, syncedAt } : item));
          setWorkoutHistory(nextHistory);
          setPendingSyncCount(getUnsyncedWorkoutSessions(nextHistory).length);
          await saveWorkoutHistory(currentUser.id, nextHistory);
          setIsOfflineMode(false);
          setAiRefreshTick((prev) => prev + 1);
        } catch {
          void runBackgroundSync(currentUser.id);
          setIsOfflineMode(true);
        }
      }

      setPlayerMessage("Workout saved. Progress updated.");
      setActivePlan(null);
      setSetInputs({});
      setSetLogs({});
      setSkippedExercises({});
      setCurrentExerciseIndex(0);
      setWorkoutStartedAt("");
      setRestSecondsLeft(0);
      setScreen("dashboard");
      setActiveTab("Progress");
    } catch {
      setPlayerMessage("Unable to save this workout right now. Please try again.");
    }
  }

  function goToNextExercise() {
    if (!activePlan) {
      return;
    }

    setCurrentExerciseIndex((prev) => {
      const next = prev + 1;
      if (next >= activePlan.exercises.length) {
        setPlayerMessage("You are on the last exercise. Finish workout when done.");
        return prev;
      }
      return next;
    });
  }

  async function sendChatMessage() {
    const input = chatInput.trim();
    if (!input) {
      return;
    }
    setChatMessages((prev) => [...prev, { role: "user", text: input }]);
    setChatInput("");
    setIsAIThinking(true);
    try {
      const response = await fetchAIChatReply(input, profile, weeklyPlan, workoutHistory, chatMessages);
      setChatMessages((prev) => [...prev, { role: "coach", text: response }]);
      setIsOfflineMode(false);
    } catch {
      const fallback = getChatCoachResponse(input, profile, weeklyPlan, workoutHistory);
      setChatMessages((prev) => [...prev, { role: "coach", text: fallback }]);
      setIsOfflineMode(true);
    } finally {
      setIsAIThinking(false);
    }
  }

  function updateMealDraft(mealType: MealType, field: keyof MealDraft, value: string) {
    setMealDrafts((prev) => ({
      ...prev,
      [mealType]: {
        ...prev[mealType],
        [field]: value
      }
    }));
  }

  async function saveMealLog(mealType: MealType) {
    if (!currentUser?.id) {
      setNutritionMessage("Sign in first to save your meals.");
      return;
    }

    const draft = mealDrafts[mealType];
    if (!draft.description.trim()) {
      setNutritionMessage(`Add a short ${mealType.toLowerCase()} description before saving.`);
      return;
    }

    setMealActionState((prev) => ({
      ...prev,
      [mealType]: { ...prev[mealType], isSaving: true }
    }));
    try {
      const entry: MealLogEntry = {
        id: mealEntryId(mealType),
        mealType,
        description: draft.description.trim(),
        calories: parsePositiveNumber(draft.calories),
        protein: parsePositiveNumber(draft.protein),
        carbs: parsePositiveNumber(draft.carbs),
        fat: parsePositiveNumber(draft.fat),
        loggedAt: new Date().toISOString()
      };

      const nextMeals = [...dailyNutritionLog.meals.filter((meal) => meal.mealType !== mealType), entry].sort(
        (a, b) => mealTypes.indexOf(a.mealType) - mealTypes.indexOf(b.mealType)
      );
      const nextLog: DailyNutritionLog = {
        dateKey: dailyNutritionLog.dateKey,
        meals: nextMeals
      };
      await saveDailyNutritionLog(currentUser.id, nextLog);
      setDailyNutritionLog(nextLog);
      setMealDrafts((prev) => ({
        ...prev,
        [mealType]: {
          description: "",
          calories: "",
          protein: "",
          carbs: "",
          fat: ""
        }
      }));
      if (!isSupabaseConfigured) {
        setNutritionMessage(`${mealType} logged locally. Connect Supabase to enable sync.`);
      } else {
        const synced = await runBackgroundSync(currentUser.id, nextLog);
        setNutritionMessage(
          synced ? `${mealType} logged and synced.` : `${mealType} logged locally. Will sync when connection is available.`
        );
      }
      setAiNutritionTips([]);
    } finally {
      setMealActionState((prev) => ({
        ...prev,
        [mealType]: { ...prev[mealType], isSaving: false }
      }));
    }
  }

  async function deleteMealLog(mealType: MealType) {
    if (!currentUser?.id) {
      setNutritionMessage("Sign in first to delete your meals.");
      return;
    }

    setMealActionState((prev) => ({
      ...prev,
      [mealType]: { ...prev[mealType], isDeleting: true }
    }));
    try {
      const nextMeals = dailyNutritionLog.meals.filter((meal) => meal.mealType !== mealType);
      const nextLog: DailyNutritionLog = {
        dateKey: dailyNutritionLog.dateKey,
        meals: nextMeals
      };
      await saveDailyNutritionLog(currentUser.id, nextLog);
      setDailyNutritionLog(nextLog);

      if (!isSupabaseConfigured) {
        setNutritionMessage(`${mealType} deleted locally. Connect Supabase to enable sync.`);
        return;
      }

      await deleteNutritionMealRemote(currentUser.id, nextLog.dateKey, mealType);
      const synced = await runBackgroundSync(currentUser.id, nextLog);
      setNutritionMessage(
        synced ? `${mealType} deleted and synced.` : `${mealType} deleted locally. Will sync when connection is available.`
      );
    } catch (error) {
      console.warn("[Nutrition Delete] Could not delete meal remotely", error);
      setNutritionMessage(`${mealType} deleted locally. Remote delete will retry on next sync.`);
      setIsOfflineMode(true);
    } finally {
      setMealActionState((prev) => ({
        ...prev,
        [mealType]: { ...prev[mealType], isDeleting: false }
      }));
    }
  }

  async function askNutritionCoach() {
    setNutritionMessage("");
    setIsNutritionAIThinking(true);
    try {
      const prompt = `Goal: ${profile.goal}. Target calories/macros: ${nutritionTargets.calories} kcal, protein ${nutritionTargets.protein}g, carbs ${nutritionTargets.carbs}g, fat ${nutritionTargets.fat}g. Today consumed: ${Math.round(nutritionTotals.calories)} kcal, protein ${Math.round(nutritionTotals.protein)}g, carbs ${Math.round(nutritionTotals.carbs)}g, fat ${Math.round(nutritionTotals.fat)}g. Meals: ${dailyNutritionLog.meals.map((m) => `${m.mealType}: ${m.description}`).join(" | ") || "none"}. Give 3 short actionable suggestions including protein, calories, and one meal idea.`;
      const reply = await fetchAIChatReply(prompt, profile, weeklyPlan, workoutHistory, chatMessages);
      const tips = reply
        .split("\n")
        .map((line) => line.replace(/^[-*•\d.\s]+/, "").trim())
        .filter((line) => line.length > 0)
        .slice(0, 4);
      setAiNutritionTips(tips.length > 0 ? tips : [reply.trim()]);
      setIsOfflineMode(false);
    } catch (error) {
      console.warn("[Nutrition AI] Falling back to local coach tips", error);
      setAiNutritionTips([]);
      setNutritionMessage("Using local coach tips right now.");
      setIsOfflineMode(true);
    } finally {
      setIsNutritionAIThinking(false);
    }
  }

  async function refreshCommunityState(userId: string) {
    try {
      const [state, leaderboard] = await Promise.all([getCommunityState(userId), fetchWeeklyLeaderboard(userId)]);
      setFriends(state.friends);
      setIncomingFriendRequests(state.incomingFriendRequests);
      setOutgoingFriendRequests(state.outgoingFriendRequests);
      setCommunityPosts(state.posts);
      setCommunityChallenges(state.challenges);
      setChallengeProgress(state.challengeProgress);
      setWeeklyLeaderboard(leaderboard);
    } catch {
      const state = await getCommunityState(userId);
      setFriends(state.friends);
      setIncomingFriendRequests(state.incomingFriendRequests);
      setOutgoingFriendRequests(state.outgoingFriendRequests);
      setCommunityPosts(state.posts);
      setCommunityChallenges(state.challenges);
      setChallengeProgress(state.challengeProgress);
      setWeeklyLeaderboard([]);
    }
  }

  async function handleRefreshCommunity() {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to refresh community feed.");
      return;
    }
    setIsLoadingCommunity(true);
    try {
      await refreshCommunityState(currentUser.id);
      setCommunityMessage("Community feed refreshed.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not refresh community feed.";
      setCommunityMessage(message);
    } finally {
      setIsLoadingCommunity(false);
    }
  }

  async function handleSearchFriendByEmail() {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to search users.");
      return;
    }
    const email = friendSearchEmailInput.trim().toLowerCase();
    if (!email.includes("@")) {
      setCommunityMessage("Enter a valid email to search.");
      return;
    }
    try {
      const result = await searchCommunityUserByEmail(currentUser.id, email);
      setFriendSearchResult(result);
      if (!result) {
        setCommunityMessage("No user found with that email.");
        return;
      }
      if (friends.some((friend) => friend.email.toLowerCase() === result.email.toLowerCase())) {
        setCommunityMessage(`${result.fullName} is already in your connected friends.`);
        return;
      }
      setCommunityMessage(`Found ${result.fullName}. Send a request to connect.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not search user right now.";
      setCommunityMessage(message);
    }
  }

  async function handleSendFriendRequest() {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to send requests.");
      return;
    }
    if (!friendSearchResult) {
      setCommunityMessage("Search and select a real user first.");
      return;
    }
    try {
      await sendFriendRequest(
        currentUser.id,
        profile.fullName.trim() || "User",
        currentUser.email || profile.email,
        friendSearchResult
      );
      await refreshCommunityState(currentUser.id);
      setFriendSearchEmailInput("");
      setFriendSearchResult(null);
      setCommunityMessage(`Friend request sent to ${friendSearchResult.fullName}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not send friend request right now.";
      setCommunityMessage(message);
    }
  }

  async function handleRespondToFriendRequest(requestId: string, action: "accept" | "reject") {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to respond to requests.");
      return;
    }
    try {
      await respondToFriendRequest(currentUser.id, requestId, action);
      await refreshCommunityState(currentUser.id);
      setCommunityMessage(action === "accept" ? "Friend request accepted." : "Friend request rejected.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update request right now.";
      setCommunityMessage(message);
    }
  }

  async function handleCancelOutgoingRequest(requestId: string) {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to cancel requests.");
      return;
    }
    try {
      await cancelOutgoingFriendRequest(currentUser.id, requestId);
      await refreshCommunityState(currentUser.id);
      setCommunityMessage("Friend request cancelled.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not cancel request right now.";
      setCommunityMessage(message);
    }
  }

  async function handleRemoveFriend(friendEmail: string) {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to remove friends.");
      return;
    }
    const currentEmail = (currentUser.email || profile.email || "").trim().toLowerCase();
    if (!currentEmail) {
      setCommunityMessage("Your account email is missing. Please re-login and try again.");
      return;
    }
    try {
      await removeFriendConnection(currentUser.id, currentEmail, friendEmail);
      await refreshCommunityState(currentUser.id);
      setCommunityMessage("Friend removed successfully.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not remove friend right now.";
      setCommunityMessage(message);
    }
  }

  async function handleShareLatestWorkout() {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to share workouts.");
      return;
    }
    const latest = workoutHistory[workoutHistory.length - 1];
    if (!latest) {
      setCommunityMessage("Complete at least one workout before sharing.");
      return;
    }
    try {
      await shareWorkoutPost(currentUser.id, profile.fullName.trim() || "You", latest, postInput);
      await refreshCommunityState(currentUser.id);
      setPostInput("");
      setCommunityMessage("Workout shared to community feed.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not share workout right now.";
      setCommunityMessage(message);
    }
  }

  async function handleCreatePost() {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to post updates.");
      return;
    }
    if (!postInput.trim()) {
      setCommunityMessage("Write a short post before sharing.");
      return;
    }
    try {
      await createTextPost(currentUser.id, profile.fullName.trim() || "You", postInput);
      await refreshCommunityState(currentUser.id);
      setPostInput("");
      setCommunityMessage("Post shared.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not create post right now.";
      setCommunityMessage(message);
    }
  }

  async function handleToggleLike(postId: string) {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to like posts.");
      return;
    }
    try {
      await togglePostLike(currentUser.id, postId);
      await refreshCommunityState(currentUser.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update like right now.";
      setCommunityMessage(message);
    }
  }

  async function handleAddComment(postId: string) {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to comment.");
      return;
    }
    const text = (commentDrafts[postId] ?? "").trim();
    if (!text) {
      return;
    }
    try {
      await addPostComment(currentUser.id, profile.fullName.trim() || "You", postId, text);
      await refreshCommunityState(currentUser.id);
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not add comment right now.";
      setCommunityMessage(message);
    }
  }

  async function handleChallengeWorkout(challengeId: string) {
    if (!currentUser?.id) {
      setCommunityMessage("Sign in first to join challenges.");
      return;
    }
    try {
      await incrementChallengeProgress(currentUser.id, profile.fullName.trim() || "You", challengeId);
      await refreshCommunityState(currentUser.id);
      setCommunityMessage("Challenge progress updated.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update challenge progress.";
      setCommunityMessage(message);
    }
  }

  async function handleLogout() {
    await clearSession();
    setCurrentUser(null);
    setEmail("");
    setPassword("");
    setAuthMessage("");
    setAuthMode("signin");
    setProfile(defaultProfile());
    setWorkoutHistory([]);
    setActivePlan(null);
    setSetLogs({});
    setSetInputs({});
    setSkippedExercises({});
    setCurrentExerciseIndex(0);
    setWorkoutStartedAt("");
    setRestSecondsLeft(0);
    setChatInput("");
    setChatMessages([
      {
        role: "coach",
        text: "I am your AI Coach. Ask me what to train, equipment swaps, or short workout options."
      }
    ]);
    setDailyNutritionLog({ dateKey: todayDateKey(), meals: [] });
    setMealDrafts(emptyMealDrafts());
    setMealActionState(defaultMealActionState());
    setNutritionMessage("");
    setAiNutritionTips([]);
    setIsLoadingNutrition(false);
    setIsNutritionAIThinking(false);
    setIsOfflineMode(false);
    setPendingSyncCount(0);
    setAiRefreshTick(0);
    setRemoteBadgeState({});
    setFriends([]);
    setIncomingFriendRequests([]);
    setOutgoingFriendRequests([]);
    setWeeklyLeaderboard([]);
    setCommunityPosts([]);
    setCommunityChallenges([]);
    setChallengeProgress([]);
    setIsLoadingCommunity(false);
    setCommunityMessage("");
    setFriendSearchEmailInput("");
    setFriendSearchResult(null);
    setPostInput("");
    setCommentDrafts({});
    setIntegrationSettings(defaultIntegrationSettings());
    setIsSyncingIntegrations(false);
    setIntegrationMessage("");
    setScreen("landing");
  }

  function handleGetStarted() {
    setAuthMessage("");
    if (currentUser) {
      setScreen(currentUser.onboardingCompleted ? "dashboard" : "onboarding");
      return;
    }
    setAuthMode("signup");
    setScreen("login");
  }

  const maxWeeklyVolume = Math.max(...progress.weeklyVolume.map((item) => item.volume), 1);

  if (showLaunchSplash || isBootstrapping) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar barStyle="light-content" />
        <View style={styles.launchSplashWrap}>
          <View style={styles.launchSplashBadge}>
            <Text style={styles.launchSplashBadgeText}>AI</Text>
          </View>
          <Text style={styles.launchSplashBrand}>Fitnez AI</Text>
          <Text style={styles.launchSplashSubtitle}>Personalized training, every day.</Text>
          {isBootstrapping ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.launchSplashLoadingText}>Loading your account...</Text>
            </>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle={screen === "landing" || isDarkTheme ? "light-content" : "dark-content"} />
      {integrationBannerMessage ? (
        <View style={styles.topNotice}>
          <Text style={styles.topNoticeText}>{integrationBannerMessage}</Text>
          <TouchableOpacity onPress={() => setIntegrationBannerMessage("")} style={styles.topNoticeClose}>
            <Ionicons name="close" size={16} color={isDarkTheme ? "#F8FAFC" : "#0F172A"} />
          </TouchableOpacity>
        </View>
      ) : null}

      {screen === "landing" ? (
        <LandingScreen
          styles={styles}
          landingOrbShift={landingOrbShift}
          landingContentOpacity={landingContentOpacity}
          landingContentTranslateY={landingContentTranslateY}
          landingBadgeScale={landingBadgeScale}
          landingCtaScale={landingCtaScale}
          handleGetStarted={handleGetStarted}
        />
      ) : null}

      {screen === "login" ? (
        <AuthScreen
          styles={styles}
          authMode={authMode}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          colors={colors}
          canAuthSubmit={canAuthSubmit}
          isSubmittingAuth={isSubmittingAuth}
          handleAuthSubmit={handleAuthSubmit}
          handleGoogleAuth={handleGoogleAuth}
          authMessage={authMessage}
          setAuthMessage={setAuthMessage}
          setAuthMode={setAuthMode}
        />
      ) : null}

      {screen === "onboarding" ? (
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.brand}>Fitnez AI</Text>
          <Text style={styles.heading}>Quick onboarding</Text>
          <Text style={styles.subheading}>We use this to generate your workout and progression plan.</Text>

          <View style={styles.card}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              value={profile.fullName}
              onChangeText={(value) => setProfile((prev) => ({ ...prev, fullName: value }))}
              style={styles.input}
              placeholder="Your name"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>Goal</Text>
            <MemoChipGroup
              options={goalChipOptions}
              selectedKey={profile.goal}
              onSelect={(goal) => setProfile((prev) => ({ ...prev, goal: goal as TrainingGoal }))}
              optionWrapStyle={styles.optionWrap}
              chipStyle={styles.chip}
              chipActiveStyle={styles.chipActive}
              chipTextStyle={styles.chipText}
              chipTextActiveStyle={styles.chipTextActive}
            />

            <Text style={styles.label}>Experience Level</Text>
            <MemoChipGroup
              options={levelChipOptions}
              selectedKey={profile.level}
              onSelect={(level) => setProfile((prev) => ({ ...prev, level: level as TrainingLevel }))}
              optionWrapStyle={styles.optionWrap}
              chipStyle={styles.chip}
              chipActiveStyle={styles.chipActive}
              chipTextStyle={styles.chipText}
              chipTextActiveStyle={styles.chipTextActive}
            />

            <Text style={styles.label}>Workout Location</Text>
            <MemoChipGroup
              options={locationChipOptions}
              selectedKey={profile.location}
              onSelect={(location) => setProfile((prev) => ({ ...prev, location: location as TrainingLocation }))}
              optionWrapStyle={styles.optionWrap}
              chipStyle={styles.chip}
              chipActiveStyle={styles.chipActive}
              chipTextStyle={styles.chipText}
              chipTextActiveStyle={styles.chipTextActive}
            />

            <Text style={styles.label}>Days Per Week</Text>
            <MemoChipGroup
              options={scheduleChipOptions}
              selectedKey={profile.schedule}
              onSelect={(schedule) => setProfile((prev) => ({ ...prev, schedule: schedule as Schedule }))}
              optionWrapStyle={styles.optionWrap}
              chipStyle={styles.chip}
              chipActiveStyle={styles.chipActive}
              chipTextStyle={styles.chipText}
              chipTextActiveStyle={styles.chipTextActive}
            />

            <Text style={styles.label}>Equipment Available</Text>
            <MemoChipGroup
              options={equipmentChipOptions}
              selectedKey={profile.equipmentAvailable}
              onSelect={(equipment) =>
                setProfile((prev) => ({ ...prev, equipmentAvailable: equipment as EquipmentAvailable }))
              }
              optionWrapStyle={styles.optionWrap}
              chipStyle={styles.chip}
              chipActiveStyle={styles.chipActive}
              chipTextStyle={styles.chipText}
              chipTextActiveStyle={styles.chipTextActive}
            />

            <View style={styles.inlineForm}>
              <View style={styles.inlineField}>
                <Text style={styles.label}>Height ({heightUnitLabel(profile.heightUnit)})</Text>
                <View style={styles.optionWrap}>
                  {heightUnits.map((unit) => (
                    <Chip
                      key={unit}
                      active={profile.heightUnit === unit}
                      label={heightUnitLabel(unit)}
                      onPress={() => setProfile((prev) => ({ ...prev, heightUnit: unit }))}
                      chipStyle={styles.chip}
                      chipActiveStyle={styles.chipActive}
                      chipTextStyle={styles.chipText}
                      chipTextActiveStyle={styles.chipTextActive}
                    />
                  ))}
                </View>
                {profile.heightUnit === "cm" ? (
                  <TextInput
                    value={displayedHeightCm == null ? "" : formatOneDecimal(displayedHeightCm)}
                    keyboardType="decimal-pad"
                    placeholder="Enter height in cm"
                    placeholderTextColor={colors.muted}
                    onChangeText={(value) =>
                      setProfile((prev) => {
                        const cleaned = value.trim();
                        if (!cleaned) {
                          return { ...prev, heightCm: null };
                        }
                        const parsed = Math.max(0, parseFloat(cleaned) || 0);
                        return { ...prev, heightCm: parsed };
                      })
                    }
                    style={styles.input}
                  />
                ) : (
                  <View style={styles.inlineForm}>
                    <View style={styles.inlineField}>
                      <Text style={styles.label}>Feet</Text>
                      <TextInput
                        value={displayedHeightFeetInches == null ? "" : `${displayedHeightFeetInches.feet}`}
                        keyboardType="number-pad"
                        placeholder="ft"
                        placeholderTextColor={colors.muted}
                        onChangeText={(value) =>
                          setProfile((prev) => {
                            const current = prev.heightCm == null ? { feet: 0, inches: 0 } : cmToFeetInches(prev.heightCm);
                            const feetInput = value.trim();
                            const inchesInput = prev.heightCm == null ? "" : `${current.inches}`;
                            if (!feetInput && !inchesInput) {
                              return { ...prev, heightCm: null };
                            }
                            const nextFeet = Math.max(0, parseInt(feetInput || "0", 10) || 0);
                            return { ...prev, heightCm: feetInchesToCm(nextFeet, current.inches) };
                          })
                        }
                        style={styles.input}
                      />
                    </View>
                    <View style={styles.inlineField}>
                      <Text style={styles.label}>Inches</Text>
                      <TextInput
                        value={displayedHeightFeetInches == null ? "" : formatOneDecimal(displayedHeightFeetInches.inches)}
                        keyboardType="decimal-pad"
                        placeholder="in"
                        placeholderTextColor={colors.muted}
                        onChangeText={(value) =>
                          setProfile((prev) => {
                            const current = prev.heightCm == null ? { feet: 0, inches: 0 } : cmToFeetInches(prev.heightCm);
                            const inchesInput = value.trim();
                            const feetInput = prev.heightCm == null ? "" : `${current.feet}`;
                            if (!feetInput && !inchesInput) {
                              return { ...prev, heightCm: null };
                            }
                            const nextInches = Math.max(0, parseFloat(inchesInput || "0") || 0);
                            return { ...prev, heightCm: feetInchesToCm(current.feet, nextInches) };
                          })
                        }
                        style={styles.input}
                      />
                    </View>
                  </View>
                )}
              </View>
              <View style={styles.inlineField}>
                <Text style={styles.label}>Weight ({profile.weightUnit})</Text>
                <View style={styles.optionWrap}>
                  {weightUnits.map((unit) => (
                    <Chip
                      key={unit}
                      active={profile.weightUnit === unit}
                      label={unit}
                      onPress={() => setProfile((prev) => ({ ...prev, weightUnit: unit }))}
                      chipStyle={styles.chip}
                      chipActiveStyle={styles.chipActive}
                      chipTextStyle={styles.chipText}
                      chipTextActiveStyle={styles.chipTextActive}
                    />
                  ))}
                </View>
                <TextInput
                  value={displayedWeight == null ? "" : formatOneDecimal(displayedWeight)}
                  keyboardType="decimal-pad"
                  placeholder={`Enter weight in ${profile.weightUnit}`}
                  placeholderTextColor={colors.muted}
                  onChangeText={(value) =>
                    setProfile((prev) => {
                      const cleaned = value.trim();
                      if (!cleaned) {
                        return { ...prev, weightKg: null };
                      }
                      const parsed = Math.max(0, parseFloat(cleaned) || 0);
                      return {
                        ...prev,
                        weightKg: prev.weightUnit === "kg" ? parsed : lbsToKg(parsed)
                      };
                    })
                  }
                  style={styles.input}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, (!canCompleteOnboarding || isSavingProfile) && styles.disabledBtn]}
              disabled={!canCompleteOnboarding || isSavingProfile}
              onPress={() => void handleSaveOnboarding()}
            >
              <Text style={styles.primaryBtnText}>{isSavingProfile ? "Saving..." : "Save Profile & Continue"}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => void handleLogout()} style={styles.secondaryAction}>
              <Text style={styles.secondaryActionText}>Sign out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : null}

      {screen === "dashboard" ? (
        <View style={styles.dashboardShell}>
          <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.brand}>Fitnez AI</Text>
            <Text style={styles.heading}>{activeTab}</Text>
            <Text style={styles.subheading}>{dashboardTabDescriptions[activeTab]}</Text>
            {isOfflineMode || pendingSyncCount > 0 ? (
              <View style={styles.offlineBanner}>
                <Text style={styles.offlineBannerTitle}>{isOfflineMode ? "Offline Mode Active" : "Sync Pending"}</Text>
                <Text style={styles.offlineBannerText}>
                  {isOfflineMode
                    ? "Workout plans, timer, exercise instructions, and logging work offline. Progress, AI updates, and cloud backup will sync automatically when internet returns."
                    : `${pendingSyncCount} workout session(s) waiting for cloud sync.`}
                </Text>
              </View>
            ) : null}

            {activeTab === "Home" ? (
              <HomeTab
                styles={styles}
                profileName={profile.fullName}
                weekTitle={weeklyPlan.weekTitle}
                accountEmail={currentUser?.email ?? profile.email}
                progress={progress}
                recommendations={recommendations}
                recommendationPalette={recommendationPalette}
                recommendationIcon={recommendationIcon}
                onGoWorkout={() => setActiveTab("Workout")}
                badges={badges}
                badgeHighlights={badgeHighlights}
              />
            ) : null}

            {activeTab === "Workout" ? (
              <WorkoutTab
                styles={styles}
                adaptive={adaptive}
                recommendationPalette={recommendationPalette}
                weeklyPlan={weeklyPlan}
                selectedDayIndex={selectedDayIndex}
                setSelectedDayIndex={setSelectedDayIndex}
                workoutPlan={workoutPlan}
                isTimeBasedTarget={isTimeBasedTarget}
                startWorkout={startWorkout}
                exerciseSearch={exerciseSearch}
                setExerciseSearch={setExerciseSearch}
                colors={colors}
                muscleOptionsForFilter={muscleOptionsForFilter}
                muscleFilter={muscleFilter}
                handleSelectMuscleFilter={handleSelectMuscleFilter}
                equipmentOptionsForFilterChips={equipmentOptionsForFilterChips}
                equipmentFilter={equipmentFilter}
                handleSelectEquipmentFilter={handleSelectEquipmentFilter}
                locationOptionsForFilter={locationOptionsForFilter}
                locationFilter={locationFilter}
                handleSelectLocationFilter={handleSelectLocationFilter}
                filteredExercises={filteredExercises}
                libraryCardIndex={libraryCardIndex}
                libraryViewportWidth={libraryViewportWidth}
                setLibraryViewportWidth={setLibraryViewportWidth}
                libraryCardWidth={libraryCardWidth}
                CARD_GAP={CARD_GAP}
                libraryHorizontalInset={libraryHorizontalInset}
                setLibraryCardIndex={setLibraryCardIndex}
                favoriteExerciseIds={favoriteExerciseIds}
                muscleTagsFor={muscleTagsFor}
                usedInWorkoutsFor={usedInWorkoutsFor}
                openExerciseMediaModal={openExerciseMediaModal}
                toggleExerciseFavorite={toggleExerciseFavorite}
                difficultyFor={difficultyFor}
                startWorkoutFromExercise={startWorkoutFromExercise}
                activeLibraryExercise={activeLibraryExercise}
                relatedSuggestions={relatedSuggestions}
              />
            ) : null}

            {activeTab === "Progress" ? (
              <>
                <View style={styles.card}>
                  <View style={styles.recommendationHeader}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
                        <Ionicons name="speedometer-outline" size={16} color="#1D4ED8" />
                      </View>
                      <Text style={[styles.sectionTitle, { marginLeft: 10 }]}>Progress Snapshot</Text>
                    </View>
                    <View style={styles.recommendationHeaderTag}>
                      <Text style={styles.recommendationHeaderTagText}>Live Metrics</Text>
                    </View>
                  </View>
                  <View style={styles.workoutInsightCard}>
                    <View style={[styles.metricRow, { marginTop: 0 }]}>
                      <MetricPill
                        label="Workouts Completed"
                        value={`${progress.workoutsCompleted}`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                      <MetricPill
                        label="Streak"
                        value={`${progress.currentStreak} days`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                      <MetricPill
                        label="Total Volume"
                        value={`${Math.round(progress.totalVolumeAllTime)} kg`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                      <MetricPill
                        label="Strength Increase"
                        value={`${progress.strengthIncreasePercent >= 0 ? "+" : ""}${Math.round(
                          progress.strengthIncreasePercent
                        )}%`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                    </View>
                  </View>
                </View>
                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
                        <Ionicons name="analytics-outline" size={16} color="#1D4ED8" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Weekly Progress</Text>
                    </View>
                    {progress.weeklyVolume.map((item) => (
                      <View key={item.label} style={styles.chartRow}>
                        <Text style={styles.chartLabel}>{item.label}</Text>
                        <View style={styles.chartBarTrack}>
                          <View
                            style={[
                              styles.chartBarFill,
                              {
                                width: `${Math.max(6, (item.volume / maxWeeklyVolume) * 100)}%`
                              }
                            ]}
                          />
                        </View>
                        <Text style={styles.chartValue}>{Math.round(item.volume)}</Text>
                      </View>
                    ))}
                    {workoutHistory.length === 0 ? <Text style={styles.tintedHelper}>No workouts logged yet.</Text> : null}
                  </View>
                </View>
                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#CFFAFE" }]}>
                        <Ionicons name="barbell-outline" size={16} color="#0E7490" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Weight Lifted</Text>
                    </View>
                    {progress.weeklyWeightLifted.map((item) => (
                      <View key={item.label} style={styles.chartRow}>
                        <Text style={styles.chartLabel}>{item.label}</Text>
                        <View style={styles.chartBarTrack}>
                          <View
                            style={[
                              styles.chartBarFill,
                              {
                                width: `${Math.max(
                                  6,
                                  (item.weight /
                                    Math.max(...progress.weeklyWeightLifted.map((x) => x.weight), 1)) *
                                    100
                                )}%`
                              }
                            ]}
                          />
                        </View>
                        <Text style={styles.chartValue}>{Math.round(item.weight)}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#F0FDF4", borderColor: "#86EFAC" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DCFCE7" }]}>
                        <Ionicons name="calendar-outline" size={16} color="#166534" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Consistency</Text>
                    </View>
                    {progress.weeklyConsistency.map((item) => (
                      <View key={item.label} style={styles.chartRow}>
                        <Text style={styles.chartLabel}>{item.label}</Text>
                        <View style={styles.chartBarTrack}>
                          <View
                            style={[
                              styles.chartBarFill,
                              {
                                width: `${Math.max(
                                  6,
                                  (item.sessions /
                                    Math.max(...progress.weeklyConsistency.map((x) => x.sessions), 1)) *
                                    100
                                )}%`
                              }
                            ]}
                          />
                        </View>
                        <Text style={styles.chartValue}>{item.sessions}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#FAF5FF", borderColor: "#C4B5FD" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#EDE9FE" }]}>
                        <Ionicons name="ribbon-outline" size={16} color="#6D28D9" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Motivation Badges</Text>
                    </View>
                    {badgeHighlights.map((badge) => (
                      <View key={badge.id} style={styles.progressBadgeRow}>
                        <View style={styles.progressBadgeTitleRow}>
                          <Text style={styles.progressBadgeTitle}>{badge.title}</Text>
                          {badge.unlockedAt &&
                          Date.now() - new Date(badge.unlockedAt).getTime() <= 24 * 60 * 60 * 1000 ? (
                            <View style={styles.badgeNewChip}>
                              <Text style={styles.badgeNewChipText}>New</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={[styles.progressBadgeState, badge.unlocked && styles.progressBadgeStateUnlocked]}>
                          {badge.unlocked ? "Unlocked" : "In progress"} - {badge.progressText}
                        </Text>
                        {badge.unlockedAt ? (
                          <Text style={styles.helper}>Unlocked on {new Date(badge.unlockedAt).toLocaleDateString()}</Text>
                        ) : null}
                      </View>
                    ))}
                  </View>
                </View>
                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#FFF7ED", borderColor: "#FDBA74" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#FFEDD5" }]}>
                        <Ionicons name="trophy-outline" size={16} color="#9A3412" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Personal Records</Text>
                    </View>
                    {progress.prs.map((pr) => (
                      <View key={pr.exerciseName} style={styles.dailyWorkoutRow}>
                        <Text style={styles.dailyWorkoutName}>{pr.exerciseName}</Text>
                        <Text style={styles.dailyWorkoutMeta}>
                          {Math.round(pr.bestWeightKg)} kg | {pr.bestReps} reps | {Math.round(pr.bestVolume)} volume
                        </Text>
                      </View>
                    ))}
                    {progress.prs.length === 0 ? <Text style={styles.tintedHelper}>No PRs yet. Keep logging sets.</Text> : null}
                  </View>
                </View>
                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#F8FAFC", borderColor: "#CBD5E1" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#E2E8F0" }]}>
                        <Ionicons name="sparkles-outline" size={16} color="#334155" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>AI Progress Insight</Text>
                    </View>
                    <Text style={styles.workoutSummary}>{progress.progressInsight}</Text>
                  </View>
                </View>
              </>
            ) : null}

            {activeTab === "Nutrition" ? (
              <NutritionTab
                styles={styles}
                nutritionTips={nutritionTips}
                nutritionTargets={nutritionTargets}
                nutritionMessage={nutritionMessage}
                isLoadingNutrition={isLoadingNutrition}
                isNutritionAIThinking={isNutritionAIThinking}
                mealTypes={mealTypes}
                mealDrafts={mealDrafts}
                mealActionState={mealActionState}
                updateMealDraft={updateMealDraft}
                colors={colors}
                saveMealLog={(mealType: MealType) => void saveMealLog(mealType)}
                deleteMealLog={(mealType: MealType) => void deleteMealLog(mealType)}
                nutritionTotals={nutritionTotals}
                handleRefreshNutritionTips={() => void askNutritionCoach()}
                dailyNutritionLog={dailyNutritionLog}
                displayedWeight={displayedWeight}
                profile={profile}
                formatOneDecimal={formatOneDecimal}
                formatHeight={formatHeight}
              />
            ) : null}

            {activeTab === "Community" ? (
              <CommunityTab
                styles={styles}
                chatMessages={chatMessages}
                chatInput={chatInput}
                setChatInput={setChatInput}
                colors={colors}
                isAIThinking={isAIThinking}
                sendChatMessage={sendChatMessage}
                friendSearchEmailInput={friendSearchEmailInput}
                setFriendSearchEmailInput={setFriendSearchEmailInput}
                friendSearchResult={friendSearchResult}
                handleSearchFriendByEmail={handleSearchFriendByEmail}
                handleSendFriendRequest={handleSendFriendRequest}
                incomingFriendRequests={incomingFriendRequests}
                outgoingFriendRequests={outgoingFriendRequests}
                handleRespondToFriendRequest={handleRespondToFriendRequest}
                handleCancelOutgoingRequest={handleCancelOutgoingRequest}
                friends={friends}
                handleRemoveFriend={handleRemoveFriend}
                postInput={postInput}
                setPostInput={setPostInput}
                handleShareLatestWorkout={handleShareLatestWorkout}
                handleCreatePost={handleCreatePost}
                communityLeaderboard={communityLeaderboard}
                communityChallenges={communityChallenges}
                challengeProgress={challengeProgress}
                currentUser={currentUser}
                handleChallengeWorkout={handleChallengeWorkout}
                communityPosts={communityPosts}
                handleToggleLike={handleToggleLike}
                commentDrafts={commentDrafts}
                setCommentDrafts={setCommentDrafts}
                handleAddComment={handleAddComment}
                handleRefreshCommunity={handleRefreshCommunity}
                isLoadingCommunity={isLoadingCommunity}
                communityMessage={communityMessage}
              />
            ) : null}

            {activeTab === "Profile" ? (
              <ProfileTab
                styles={styles}
                colors={colors}
                profile={profile}
                accountEmail={currentUser?.email ?? profile.email}
                locationLabel={locationLabel}
                formatHeight={formatHeight}
                displayedWeightText={
                  displayedWeight == null ? "Not set" : `${formatOneDecimal(displayedWeight)} ${profile.weightUnit}`
                }
                themePreference={themePreference}
                resolvedTheme={resolvedTheme}
                onThemeChange={(mode) => void updateThemePreference(mode)}
                onEditOnboarding={() => setScreen("onboarding")}
                onOpenNutrition={() => setActiveTab("Nutrition")}
                onOpenCommunity={() => setActiveTab("Community")}
                onLogout={() => void handleLogout()}
                badges={badges}
                badgeHighlights={badgeHighlights}
                integrationSettings={integrationSettings}
                integrationMessage={integrationMessage}
                isSyncingIntegrations={isSyncingIntegrations}
                integrationAvailability={integrationAvailability}
                onToggleSmartwatch={() => toggleIntegration("smartwatchConnected")}
                onToggleGoogleFit={() => void handleToggleGoogleFitIntegration()}
                onToggleAppleHealth={() => void handleToggleAppleHealthIntegration()}
                onToggleStepTracking={() => toggleIntegration("stepTrackingEnabled")}
                onToggleHeartRateTracking={() => toggleIntegration("heartRateTrackingEnabled")}
                onSyncIntegrations={() => void syncIntegrationsNow()}
              />
            ) : null}

            {isLoadingHistory ? <Text style={styles.helper}>Loading history...</Text> : null}
          </ScrollView>

          <View style={styles.bottomTabBar}>
            {dashboardTabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity key={tab.key} style={styles.bottomTabItem} onPress={() => setActiveTab(tab.key)}>
                  <Ionicons name={tab.icon} size={20} color={isActive ? colors.primaryDark : colors.muted} />
                  <Text style={[styles.bottomTabText, isActive && styles.bottomTabTextActive]}>{tab.key}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {screen === "workoutPlayer" && activePlan ? (
        <WorkoutPlayerScreen
          styles={styles}
          activePlan={activePlan}
          restSecondsLeft={restSecondsLeft}
          playerMessage={playerMessage}
          currentExerciseIndex={currentExerciseIndex}
          setLogs={setLogs}
          setInputs={setInputs}
          firstNumber={firstNumber}
          isTimeBasedTarget={isTimeBasedTarget}
          setSetInputs={setSetInputs}
          skippedExercises={skippedExercises}
          exerciseDatabase={exerciseDatabase}
          openExerciseMediaModal={openExerciseMediaModal}
          logSet={logSet}
          undoLastSet={undoLastSet}
          goToNextExercise={goToNextExercise}
          skipCurrentExercise={skipCurrentExercise}
          isWorkoutReadyToFinish={isWorkoutReadyToFinish}
          finishWorkout={finishWorkout}
          setScreen={setScreen}
        />
      ) : null}
      <Modal visible={isMediaModalVisible && selectedExerciseMedia != null} transparent animationType="fade" onRequestClose={closeExerciseMediaModal}>
        <View style={styles.mediaModalBackdrop}>
          <View style={styles.mediaModalCard}>
            <Text style={styles.sectionTitle}>{selectedExerciseMedia?.name}</Text>
            {selectedExerciseMedia?.mediaType === "video" ? (
              <EmbeddedVideo
                source={resolveExerciseVideoSource(selectedExerciseMedia)}
                style={styles.mediaModalImage}
                autoplay
                muted
                loop={false}
                replayToken={modalVideoToken}
                controls={false}
                fallbackStyle={styles.exerciseMediaFallback}
                fallbackTextStyle={styles.exerciseMediaFallbackText}
              />
            ) : (
              <View style={styles.exerciseMediaFallback}>
                <Ionicons name="videocam-outline" size={26} color="#0EA5E9" />
                <Text style={styles.exerciseMediaFallbackText}>No video configured for this exercise yet.</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.primaryBtn}
              disabled={!selectedExerciseMedia?.mediaUrl?.startsWith("http")}
              onPress={() => {
                if (selectedExerciseMedia?.mediaUrl && selectedExerciseMedia.mediaUrl.startsWith("http")) {
                  void Linking.openURL(selectedExerciseMedia.mediaUrl);
                }
              }}
            >
              <Text style={styles.primaryBtnText}>
                {selectedExerciseMedia?.mediaUrl?.startsWith("http") ? "Open Full Media" : "Playing Local Video"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={closeExerciseMediaModal}>
              <Text style={styles.secondaryBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function createStyles(colors: typeof LIGHT_COLORS, isDarkTheme: boolean) {
  return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg
  },
  landingRoot: {
    flex: 1,
    backgroundColor: "#050816",
    overflow: "hidden"
  },
  landingScrollContent: {
    paddingTop: 48,
    paddingBottom: 36
  },
  landingOrbTop: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 999,
    backgroundColor: "#0EA5E9",
    opacity: 0.2,
    top: -90,
    right: -70
  },
  landingOrbBottom: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: "#22D3EE",
    opacity: 0.16,
    bottom: -100,
    left: -90
  },
  landingContent: {
    paddingHorizontal: 24
  },
  landingBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(148,163,184,0.18)",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16
  },
  landingKicker: {
    color: "#7DD3FC",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.3
  },
  landingTitle: {
    fontSize: 38,
    lineHeight: 42,
    fontWeight: "800",
    color: "#F8FAFC"
  },
  landingSubtitle: {
    marginTop: 14,
    color: "#CBD5E1",
    fontSize: 15,
    lineHeight: 22
  },
  landingBodyCopy: {
    marginTop: 10,
    color: "#94A3B8",
    fontSize: 14,
    lineHeight: 21
  },
  landingStatRow: {
    marginTop: 20,
    flexDirection: "row",
    gap: 8
  },
  landingStatPill: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: "rgba(30,41,59,0.65)",
    borderWidth: 1,
    borderColor: "rgba(125,211,252,0.22)"
  },
  landingStatValue: {
    color: "#E0F2FE",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center"
  },
  landingStatLabel: {
    marginTop: 4,
    color: "#94A3B8",
    fontSize: 11,
    textAlign: "center"
  },
  landingFeatureCard: {
    marginTop: 20,
    borderRadius: 16,
    backgroundColor: "rgba(15,23,42,0.72)",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.35)",
    padding: 14
  },
  landingSectionTitle: {
    color: "#BAE6FD",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8
  },
  landingFeatureText: {
    color: "#E2E8F0",
    fontSize: 14,
    marginBottom: 6
  },
  landingPrimaryBtn: {
    marginTop: 24,
    backgroundColor: "#0EA5E9",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center"
  },
  landingPrimaryBtnText: {
    color: "#F8FAFC",
    fontWeight: "800",
    fontSize: 16
  },
  landingFootnote: {
    marginTop: 12,
    color: "#94A3B8",
    fontSize: 12
  },
  dashboardShell: {
    flex: 1
  },
  container: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    paddingBottom: 110
  },
  brand: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.primaryDark
  },
  heading: {
    marginTop: 4,
    fontSize: 24,
    fontWeight: "700",
    color: colors.text
  },
  subheading: {
    marginTop: 6,
    fontSize: 14,
    color: colors.muted
  },
  offlineBanner: {
    marginTop: 12,
    backgroundColor: "#FEF3C7",
    borderColor: "#F59E0B",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12
  },
  offlineBannerTitle: {
    color: "#92400E",
    fontWeight: "800",
    fontSize: 13
  },
  offlineBannerText: {
    marginTop: 4,
    color: "#92400E",
    fontSize: 12
  },
  topNotice: {
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#93C5FD",
    backgroundColor: isDarkTheme ? "#0F172A" : "#E0F2FE",
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center"
  },
  topNoticeText: {
    flex: 1,
    fontSize: 12,
    color: isDarkTheme ? "#E2E8F0" : "#0C4A6E",
    fontWeight: "600"
  },
  topNoticeClose: {
    marginLeft: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: isDarkTheme ? "#1E293B" : "#BAE6FD"
  },
  card: {
    marginTop: 18,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border
  },
  label: {
    marginTop: 12,
    marginBottom: 6,
    fontSize: 14,
    fontWeight: "600",
    color: colors.text
  },
  lightPanelLabelText: {
    color: "#111827"
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: isDarkTheme ? "#0F172A" : "#FAFAFA"
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 4
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  chipText: {
    color: colors.text,
    fontSize: 13
  },
  lightPanelChipText: {
    color: "#111827"
  },
  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700"
  },
  primaryBtn: {
    marginTop: 14,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center"
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15
  },
  authDividerText: {
    marginTop: 10,
    textAlign: "center",
    color: colors.muted,
    fontSize: 12
  },
  oauthBtn: {
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: isDarkTheme ? "#0F172A" : "#FFFFFF"
  },
  oauthBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  oauthGoogleIcon: {
    width: 18,
    height: 18
  },
  oauthBtnText: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14
  },
  disabledBtn: {
    opacity: 0.4
  },
  errorText: {
    marginTop: 10,
    fontSize: 12,
    color: colors.danger,
    fontWeight: "600"
  },
  helper: {
    marginTop: 8,
    fontSize: 12,
    color: colors.muted
  },
  tintedHelper: {
    marginTop: 8,
    fontSize: 12,
    color: isDarkTheme ? "#475569" : colors.muted
  },
  warningText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.warning,
    fontWeight: "700"
  },
  secondaryAction: {
    marginTop: 10,
    alignItems: "center"
  },
  secondaryActionText: {
    color: colors.primaryDark,
    fontWeight: "600"
  },
  welcome: {
    fontSize: 14,
    color: colors.muted
  },
  planTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    marginTop: 4
  },
  accountLine: {
    marginTop: 4,
    fontSize: 12,
    color: colors.muted
  },
  sectionTitle: {
    marginTop: 12,
    marginBottom: 4,
    fontSize: 15,
    fontWeight: "700",
    color: colors.text
  },
  recommendationHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  recommendationHeaderTag: {
    borderRadius: 999,
    backgroundColor: isDarkTheme ? "#1E293B" : "#E0F2FE",
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#7DD3FC",
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  recommendationHeaderTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: isDarkTheme ? "#E2E8F0" : "#075985"
  },
  recommendationList: {
    marginTop: 10,
    gap: 10
  },
  recommendationCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-start"
  },
  recommendationIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  recommendationCopyWrap: {
    flex: 1,
    marginLeft: 10
  },
  recommendationTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text
  },
  recommendationDetail: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 19,
    color: "#334155"
  },
  workoutInsightCard: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12
  },
  workoutSectionHeadingRow: {
    flexDirection: "row",
    alignItems: "center"
  },
  workoutSectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  workoutSectionHeading: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: "800",
    color: colors.text
  },
  lightPanelHeadingText: {
    color: "#111827"
  },
  workoutSummary: {
    marginTop: 10,
    fontSize: 13,
    color: "#334155"
  },
  weeklyPlanRow: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#BAE6FD",
    backgroundColor: "#F0FDFF",
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    alignItems: "center"
  },
  weeklyPlanRowActive: {
    borderColor: "#38BDF8",
    backgroundColor: "#E0F2FE"
  },
  weeklyPlanDay: {
    width: 46,
    fontSize: 12,
    fontWeight: "700",
    color: "#075985"
  },
  weeklyPlanCopy: {
    flex: 1
  },
  weeklyPlanTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text
  },
  weeklyPlanTitleActive: {
    color: "#0C4A6E"
  },
  weeklyPlanMeta: {
    marginTop: 2,
    fontSize: 12,
    color: "#475569"
  },
  workoutMetaLine: {
    marginTop: 8,
    fontSize: 12,
    color: "#475569"
  },
  dailyWorkoutRow: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 10,
    backgroundColor: "#F7FEE7",
    padding: 10
  },
  dailyWorkoutName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#14532D"
  },
  dailyWorkoutMeta: {
    marginTop: 3,
    fontSize: 12,
    color: "#365314"
  },
  progressBadgeRow: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#DDD6FE",
    borderRadius: 10,
    backgroundColor: "#F5F3FF",
    padding: 10
  },
  progressBadgeTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4C1D95"
  },
  progressBadgeTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  progressBadgeState: {
    marginTop: 4,
    fontSize: 12,
    color: "#6D28D9"
  },
  progressBadgeStateUnlocked: {
    color: "#15803D",
    fontWeight: "700"
  },
  badgeNewChip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#A78BFA",
    backgroundColor: isDarkTheme ? "#312E81" : "#EEF2FF",
    shadowColor: "#8B5CF6",
    shadowOpacity: isDarkTheme ? 0.45 : 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2
  },
  badgeNewChipText: {
    fontSize: 10,
    fontWeight: "800",
    color: isDarkTheme ? "#DDD6FE" : "#5B21B6"
  },
  profileBadgePreviewGrid: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  profileBadgeTile: {
    width: "48%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#4C1D95" : "#DDD6FE",
    backgroundColor: isDarkTheme ? "#1E1B4B" : "#F5F3FF",
    padding: 10
  },
  profileBadgeIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: isDarkTheme ? "#312E81" : "#EDE9FE"
  },
  profileBadgeTitle: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "800",
    color: isDarkTheme ? "#EDE9FE" : "#4C1D95"
  },
  profileBadgeMeta: {
    marginTop: 2,
    fontSize: 11,
    color: isDarkTheme ? "#C4B5FD" : "#6D28D9"
  },
  badgeModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(2,6,23,0.72)",
    justifyContent: "center",
    padding: 20
  },
  badgeModalCard: {
    maxHeight: "80%",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#C4B5FD",
    backgroundColor: isDarkTheme ? "#0F172A" : "#FFFFFF",
    padding: 14
  },
  badgeModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10
  },
  communityRankRow: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#FED7AA",
    borderRadius: 10,
    backgroundColor: "#FFFBEB",
    paddingVertical: 9,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center"
  },
  communityRankPosition: {
    width: 24,
    fontSize: 12,
    fontWeight: "800",
    color: "#9A3412"
  },
  communityRankName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: "#7C2D12"
  },
  communityRankValue: {
    fontSize: 12,
    color: "#9A3412"
  },
  chatRoleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  chatRoleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7C2D12"
  },
  listItem: {
    fontSize: 14,
    color: colors.text,
    marginBottom: 4
  },
  selectedText: {
    color: colors.primaryDark,
    fontWeight: "700"
  },
  successTag: {
    marginTop: 14,
    color: colors.success,
    fontSize: 12,
    fontWeight: "700"
  },
  secondaryBtn: {
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: isDarkTheme ? "#0F172A" : "#FFFFFF"
  },
  secondaryBtnText: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 15,
    textAlign: "center"
  },
  dangerBtn: {
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#B91C1C" : "#FCA5A5",
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: isDarkTheme ? "#DC2626" : "#FEE2E2"
  },
  dangerBtnText: {
    color: isDarkTheme ? "#FFFFFF" : "#B91C1C",
    fontWeight: "700",
    fontSize: 15
  },
  launchSplashWrap: {
    flex: 1,
    backgroundColor: "#0B1220",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24
  },
  launchSplashBadge: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14
  },
  launchSplashBadgeText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 28
  },
  launchSplashBrand: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFFFFF"
  },
  launchSplashSubtitle: {
    marginTop: 8,
    marginBottom: 24,
    color: "#BFDBFE",
    fontSize: 14
  },
  launchSplashLoadingText: {
    marginTop: 8,
    fontSize: 13,
    color: "#E5E7EB"
  },
  bootWrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2
  },
  bootText: {
    marginTop: 10,
    color: colors.muted,
    fontSize: 14
  },
  inlineForm: {
    flexDirection: "row",
    gap: 8
  },
  inlineField: {
    flex: 1
  },
  metricRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10
  },
  metricPill: {
    backgroundColor: isDarkTheme ? "#1E3A5F" : "#E0F2FE",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10
  },
  metricLabel: {
    fontSize: 11,
    color: colors.primaryDark
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8
  },
  chartLabel: {
    width: 88,
    fontSize: 12,
    color: isDarkTheme ? "#1F2937" : colors.text
  },
  chartBarTrack: {
    flex: 1,
    height: 12,
    backgroundColor: "#E5E7EB",
    borderRadius: 999,
    overflow: "hidden"
  },
  chartBarFill: {
    height: "100%",
    backgroundColor: colors.primaryDark
  },
  chartValue: {
    width: 60,
    textAlign: "right",
    fontSize: 12,
    color: isDarkTheme ? "#1F2937" : colors.text
  },
  mealSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border
  },
  challengeCard: {
    marginTop: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: isDarkTheme ? "#0F172A" : "#FAFAFA"
  },
  feedCard: {
    marginTop: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: isDarkTheme ? "#0F172A" : "#FAFAFA"
  },
  feedEmptyCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#DDD6FE",
    backgroundColor: "#F5F3FF",
    borderRadius: 12,
    padding: 14,
    alignItems: "center"
  },
  feedEmptyTitle: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "800",
    color: "#5B21B6"
  },
  feedEmptyText: {
    marginTop: 4,
    fontSize: 12,
    textAlign: "center",
    color: "#6D28D9"
  },
  feedPostCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#DDD6FE",
    backgroundColor: isDarkTheme ? "#111827" : "#FFFFFF",
    borderRadius: 14,
    padding: 12
  },
  feedPostHeader: {
    flexDirection: "row",
    alignItems: "center"
  },
  feedAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: isDarkTheme ? "#312E81" : "#EDE9FE",
    alignItems: "center",
    justifyContent: "center"
  },
  feedAvatarText: {
    fontSize: 12,
    fontWeight: "800",
    color: isDarkTheme ? "#C4B5FD" : "#5B21B6"
  },
  feedHeaderCopy: {
    flex: 1,
    marginLeft: 10
  },
  feedAuthorName: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.text
  },
  feedTimeText: {
    marginTop: 2,
    fontSize: 11,
    color: colors.muted
  },
  feedWorkoutBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#93C5FD",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  feedWorkoutBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1D4ED8"
  },
  feedBodyText: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text
  },
  feedStatsRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  feedStatsGroup: {
    flexDirection: "row",
    gap: 8
  },
  feedActionRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "flex-start"
  },
  feedIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#DDD6FE",
    backgroundColor: isDarkTheme ? "#0F172A" : "#F8FAFC",
    alignItems: "center",
    justifyContent: "center"
  },
  feedLikeIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center"
  },
  feedStatChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#E2E8F0",
    backgroundColor: isDarkTheme ? "#0F172A" : "#F8FAFC",
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  feedStatText: {
    fontSize: 11,
    fontWeight: "700",
    color: isDarkTheme ? "#CBD5E1" : "#334155"
  },
  feedCommentRow: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#E2E8F0",
    backgroundColor: isDarkTheme ? "#0F172A" : "#F8FAFC",
    borderRadius: 8,
    padding: 8
  },
  feedCommentAuthor: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.text
  },
  feedCommentText: {
    marginTop: 3,
    fontSize: 12,
    color: colors.muted
  },
  exerciseCard: {
    marginTop: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: isDarkTheme ? "#0F172A" : "#FAFAFA"
  },
  exerciseSwipeCard: {
    marginTop: 10,
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: isDarkTheme ? "#0F172A" : "#FFFFFF",
    padding: 12
  },
  exerciseMediaPreview: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#BFDBFE",
    overflow: "hidden",
    backgroundColor: isDarkTheme ? "#0B1220" : "#E0F2FE"
  },
  exerciseMediaImage: {
    width: "100%",
    height: 210
  },
  exerciseMediaFallback: {
    width: "100%",
    height: 210,
    alignItems: "center",
    justifyContent: "center"
  },
  exerciseMediaFallbackText: {
    marginTop: 8,
    color: isDarkTheme ? "#E2E8F0" : "#075985",
    fontSize: 12,
    fontWeight: "700"
  },
  exerciseCardHeader: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  exerciseCardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: colors.text
  },
  exerciseCardSubline: {
    marginTop: 4,
    fontSize: 12,
    color: colors.muted
  },
  exerciseCardMetaLabel: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "700",
    color: colors.text
  },
  muscleTagChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: isDarkTheme ? "#334155" : "#BFDBFE",
    backgroundColor: isDarkTheme ? "#111827" : "#EFF6FF"
  },
  muscleTagChipText: {
    fontSize: 11,
    color: isDarkTheme ? "#BFDBFE" : "#1E3A8A",
    fontWeight: "700"
  },
  coachTipsBox: {
    marginTop: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    backgroundColor: "#F0FDF4",
    padding: 10
  },
  coachTipsTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#166534",
    marginBottom: 4
  },
  coachTipText: {
    fontSize: 12,
    color: "#365314",
    marginBottom: 2
  },
  inlineActionBtn: {
    flex: 1
  },
  playerProgressTrack: {
    marginTop: 6,
    marginBottom: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: "#E2E8F0",
    overflow: "hidden"
  },
  playerProgressFill: {
    height: "100%",
    backgroundColor: colors.primaryDark
  },
  mediaModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(2,6,23,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20
  },
  mediaModalCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 16
  },
  mediaModalImage: {
    width: "100%",
    height: 300,
    borderRadius: 12,
    marginTop: 8
  },
  bottomTabBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: isDarkTheme ? "#0F172A" : "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 8,
    paddingBottom: 10
  },
  bottomTabItem: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 52
  },
  bottomTabText: {
    marginTop: 4,
    fontSize: 11,
    color: colors.muted
  },
  bottomTabTextActive: {
    color: colors.primaryDark,
    fontWeight: "700"
  }
  });
}
