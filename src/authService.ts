import { AuthError } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { AuthUser, DbProfileRow, UserProfile } from "./types";
import { isSupabaseConfigured, supabase } from "./supabase";

WebBrowser.maybeCompleteAuthSession();

function mapAuthError(error: AuthError | null, fallback: string): string {
  if (!error) {
    return fallback;
  }

  const message = error.message.toLowerCase();
  if (message.includes("invalid login credentials")) {
    return "Invalid email or password.";
  }
  if (message.includes("email not confirmed")) {
    return "Please confirm your email before signing in.";
  }
  if (message.includes("already registered")) {
    return "This email is already registered. Sign in instead.";
  }
  if (message.includes("password")) {
    return "Password must meet minimum requirements.";
  }

  return error.message;
}

function isInvalidRefreshTokenError(error: AuthError | null): boolean {
  if (!error) return false;
  const message = error.message.toLowerCase();
  return message.includes("invalid refresh token") || message.includes("refresh token not found");
}

function readTokenFromCallbackUrl(url: string, key: string): string | null {
  const hashFragment = url.includes("#") ? url.split("#")[1] : "";
  if (hashFragment) {
    const fromHash = new URLSearchParams(hashFragment).get(key);
    if (fromHash) {
      return fromHash;
    }
  }

  const queryString = url.includes("?") ? url.split("?")[1]?.split("#")[0] ?? "" : "";
  if (!queryString) {
    return null;
  }
  return new URLSearchParams(queryString).get(key);
}

function mapDbProfile(row: DbProfileRow, email: string): UserProfile {
  const normalizedHeightUnit: UserProfile["heightUnit"] =
    row.height_unit === "ft_in" || row.height_unit === "in" ? "ft_in" : "cm";
  return {
    fullName: row.full_name,
    email,
    goal: row.goal,
    level: row.level,
    location: row.location,
    schedule: row.schedule,
    equipmentAvailable: row.equipment_available ?? "Basic Home Kit",
    heightCm: row.height_cm ?? null,
    weightKg: row.weight_kg ?? null,
    heightUnit: normalizedHeightUnit,
    weightUnit: row.weight_unit ?? "kg"
  };
}

async function fetchProfile(userId: string, email: string): Promise<{ profile: UserProfile | null; onboardingCompleted: boolean }> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id,full_name,goal,level,location,schedule,equipment_available,height_cm,weight_kg,height_unit,weight_unit,onboarding_completed,updated_at"
    )
    .eq("id", userId)
    .maybeSingle<DbProfileRow>();

  if (error) {
    throw new Error("Could not load user profile.");
  }

  if (!data) {
    return { profile: null, onboardingCompleted: false };
  }

  return {
    profile: mapDbProfile(data, email),
    onboardingCompleted: data.onboarding_completed
  };
}

export async function restoreSession(): Promise<{ user: AuthUser; profile: UserProfile | null } | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const {
    data: { session },
    error
  } = await supabase.auth.getSession();

  if (error) {
    if (isInvalidRefreshTokenError(error)) {
      // Local device token became stale/corrupted; clear local auth state and force fresh sign-in.
      await supabase.auth.signOut({ scope: "local" });
    }
    return null;
  }

  if (!session?.user?.email) {
    return null;
  }

  const authUser: AuthUser = {
    id: session.user.id,
    email: session.user.email,
    onboardingCompleted: false
  };

  const { profile, onboardingCompleted } = await fetchProfile(authUser.id, authUser.email);

  return {
    user: {
      ...authUser,
      onboardingCompleted
    },
    profile
  };
}

export async function signUp(email: string, password: string): Promise<{ user?: AuthUser; profile?: UserProfile | null; error?: string }> {
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY." };
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password: password.trim()
  });

  if (error || !data.user?.email) {
    return { error: mapAuthError(error, "Unable to create account.") };
  }

  if (!data.session) {
    return {
      error: "Account created. Check your email and confirm your account before signing in."
    };
  }

  const { profile, onboardingCompleted } = await fetchProfile(data.user.id, data.user.email);

  return {
    user: {
      id: data.user.id,
      email: data.user.email,
      onboardingCompleted
    },
    profile
  };
}

export async function signIn(email: string, password: string): Promise<{ user?: AuthUser; profile?: UserProfile | null; error?: string }> {
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: password.trim()
  });

  if (error || !data.user?.email) {
    return { error: mapAuthError(error, "Unable to sign in.") };
  }

  const { profile, onboardingCompleted } = await fetchProfile(data.user.id, data.user.email);

  return {
    user: {
      id: data.user.id,
      email: data.user.email,
      onboardingCompleted
    },
    profile
  };
}

export async function signInWithGoogle(): Promise<{ user?: AuthUser; profile?: UserProfile | null; error?: string }> {
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY." };
  }

  const redirectTo = Linking.createURL("auth/callback");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true
    }
  });

  if (error || !data?.url) {
    return { error: mapAuthError(error, "Unable to start Google sign-in.") };
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== "success" || !result.url) {
    return { error: result.type === "cancel" ? "Google sign-in was cancelled." : "Google sign-in did not complete." };
  }

  const accessToken = readTokenFromCallbackUrl(result.url, "access_token");
  const refreshToken = readTokenFromCallbackUrl(result.url, "refresh_token");
  if (!accessToken || !refreshToken) {
    return { error: "Could not extract Google auth tokens from callback URL." };
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken
  });

  if (sessionError || !sessionData.user?.email) {
    return { error: mapAuthError(sessionError, "Unable to complete Google sign-in.") };
  }

  const { profile, onboardingCompleted } = await fetchProfile(sessionData.user.id, sessionData.user.email);
  return {
    user: {
      id: sessionData.user.id,
      email: sessionData.user.email,
      onboardingCompleted
    },
    profile
  };
}

export async function saveUserProfile(user: AuthUser, profile: UserProfile): Promise<{ user?: AuthUser; profile?: UserProfile; error?: string }> {
  if (!isSupabaseConfigured) {
    return { error: "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY." };
  }

  const payload = {
    id: user.id,
    full_name: profile.fullName.trim(),
    goal: profile.goal,
    level: profile.level,
    location: profile.location,
    schedule: profile.schedule,
    equipment_available: profile.equipmentAvailable,
    height_cm: profile.heightCm,
    weight_kg: profile.weightKg,
    height_unit: profile.heightUnit,
    weight_unit: profile.weightUnit,
    onboarding_completed: true
  };

  const { error } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });
  if (error) {
    return { error: "Could not save profile. Check your network and try again." };
  }

  return {
    user: {
      ...user,
      onboardingCompleted: true
    },
    profile: {
      ...profile,
      email: user.email
    }
  };
}

export async function clearSession(): Promise<void> {
  await supabase.auth.signOut();
}
