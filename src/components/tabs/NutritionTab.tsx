import React from "react";
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { MetricPill } from "../ui";
import { DailyNutritionLog, MealType, NutritionTargets, UserProfile } from "../../types";

type MealDraft = { description: string; calories: string; protein: string; carbs: string; fat: string };
type NutritionTabProps = {
  styles: any;
  nutritionTips: string[];
  nutritionTargets: NutritionTargets;
  nutritionMessage: string;
  isLoadingNutrition: boolean;
  isNutritionAIThinking: boolean;
  mealTypes: MealType[];
  mealDrafts: Record<MealType, MealDraft>;
  mealActionState: Record<MealType, { isSaving: boolean; isDeleting: boolean }>;
  updateMealDraft: (mealType: MealType, field: keyof MealDraft, value: string) => void;
  colors: { muted: string };
  saveMealLog: (mealType: MealType) => void;
  deleteMealLog: (mealType: MealType) => void;
  nutritionTotals: { calories: number; protein: number; carbs: number; fat: number };
  handleRefreshNutritionTips: () => void;
  dailyNutritionLog: DailyNutritionLog;
  displayedWeight: number | null;
  profile: UserProfile;
  formatOneDecimal: (value: number) => string;
  formatHeight: (profile: UserProfile) => string;
};

export function NutritionTab(props: NutritionTabProps) {
  const {
    styles,
    nutritionTips,
    nutritionTargets,
    nutritionMessage,
    isLoadingNutrition,
    isNutritionAIThinking,
    mealTypes,
    mealDrafts,
    mealActionState,
    updateMealDraft,
    colors,
    saveMealLog,
    deleteMealLog,
    nutritionTotals,
    handleRefreshNutritionTips,
    dailyNutritionLog,
    displayedWeight,
    profile,
    formatOneDecimal,
    formatHeight
  } = props;

  return (
              <>
                <View style={styles.card}>
                  <View style={styles.recommendationHeader}>
                    <Text style={styles.sectionTitle}>AI Nutrition Coach</Text>
                    <View style={styles.recommendationHeaderTag}>
                      <Text style={styles.recommendationHeaderTagText}>Smart Coach</Text>
                    </View>
                  </View>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#FEFCE8", borderColor: "#FDE68A" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#FEF3C7" }]}>
                        <Ionicons name="sparkles-outline" size={16} color="#92400E" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>
                        Today's Nutrition Guidance
                      </Text>
                    </View>
                    {nutritionTips.map((tip, index: number) => (
                      <View key={`nutrition_tip_${index}`} style={styles.dailyWorkoutRow}>
                        <Text style={styles.dailyWorkoutMeta}>{tip}</Text>
                      </View>
                    ))}
                    {isNutritionAIThinking ? <Text style={styles.tintedHelper}>Nutrition coach is thinking...</Text> : null}
                    {nutritionMessage ? <Text style={styles.tintedHelper}>{nutritionMessage}</Text> : null}
                    <TouchableOpacity
                      style={[styles.primaryBtn, isNutritionAIThinking && styles.disabledBtn]}
                      disabled={isNutritionAIThinking}
                      onPress={() => void handleRefreshNutritionTips()}
                    >
                      <Text style={styles.primaryBtnText}>Refresh AI Suggestions</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
                        <Ionicons name="calculator-outline" size={16} color="#1D4ED8" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Calorie Calculator</Text>
                    </View>
                    <Text style={styles.tintedHelper}>
                      Based on your profile:{" "}
                      {displayedWeight == null ? "weight not set" : `${formatOneDecimal(displayedWeight)} ${profile.weightUnit}`},{" "}
                      {profile.heightCm == null ? "height not set" : formatHeight(profile)}, goal {profile.goal}.
                    </Text>
                    <View style={styles.metricRow}>
                      <MetricPill
                        label="Calories"
                        value={`${nutritionTargets.calories} kcal`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                      <MetricPill
                        label="Protein"
                        value={`${nutritionTargets.protein} g`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                      <MetricPill
                        label="Carbs"
                        value={`${nutritionTargets.carbs} g`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                      <MetricPill
                        label="Fat"
                        value={`${nutritionTargets.fat} g`}
                        containerStyle={styles.metricPill}
                        labelStyle={styles.metricLabel}
                        valueStyle={styles.metricValue}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#CFFAFE" }]}>
                        <Ionicons name="restaurant-outline" size={16} color="#0E7490" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Meal Logging</Text>
                    </View>
                    {mealTypes.map((mealType) => (
                      <View key={mealType} style={styles.mealSection}>
                        <Text style={[styles.label, styles.lightPanelLabelText]}>{mealType}</Text>
                        <TextInput
                          value={mealDrafts[mealType].description}
                          onChangeText={(value) => updateMealDraft(mealType, "description", value)}
                          style={styles.input}
                          placeholder={`${mealType} details`}
                          placeholderTextColor={colors.muted}
                        />
                        <View style={styles.inlineForm}>
                          <View style={styles.inlineField}>
                            <Text style={[styles.label, styles.lightPanelLabelText]}>Calories</Text>
                            <TextInput
                              value={mealDrafts[mealType].calories}
                              onChangeText={(value) => updateMealDraft(mealType, "calories", value)}
                              keyboardType="decimal-pad"
                              style={styles.input}
                              placeholder="kcal"
                              placeholderTextColor={colors.muted}
                            />
                          </View>
                          <View style={styles.inlineField}>
                            <Text style={[styles.label, styles.lightPanelLabelText]}>Protein (g)</Text>
                            <TextInput
                              value={mealDrafts[mealType].protein}
                              onChangeText={(value) => updateMealDraft(mealType, "protein", value)}
                              keyboardType="decimal-pad"
                              style={styles.input}
                              placeholder="0"
                              placeholderTextColor={colors.muted}
                            />
                          </View>
                        </View>
                        <View style={styles.inlineForm}>
                          <View style={styles.inlineField}>
                            <Text style={[styles.label, styles.lightPanelLabelText]}>Carbs (g)</Text>
                            <TextInput
                              value={mealDrafts[mealType].carbs}
                              onChangeText={(value) => updateMealDraft(mealType, "carbs", value)}
                              keyboardType="decimal-pad"
                              style={styles.input}
                              placeholder="0"
                              placeholderTextColor={colors.muted}
                            />
                          </View>
                          <View style={styles.inlineField}>
                            <Text style={[styles.label, styles.lightPanelLabelText]}>Fat (g)</Text>
                            <TextInput
                              value={mealDrafts[mealType].fat}
                              onChangeText={(value) => updateMealDraft(mealType, "fat", value)}
                              keyboardType="decimal-pad"
                              style={styles.input}
                              placeholder="0"
                              placeholderTextColor={colors.muted}
                            />
                          </View>
                        </View>
                        <TouchableOpacity
                          style={[styles.secondaryBtn, (mealActionState[mealType].isSaving || mealActionState[mealType].isDeleting) && styles.disabledBtn]}
                          disabled={mealActionState[mealType].isSaving || mealActionState[mealType].isDeleting}
                          onPress={() => void saveMealLog(mealType)}
                        >
                          {mealActionState[mealType].isSaving ? (
                            <ActivityIndicator size="small" color={colors.muted} />
                          ) : (
                            <Text style={styles.secondaryBtnText}>Save {mealType}</Text>
                          )}
                        </TouchableOpacity>
                        {dailyNutritionLog.meals.some((meal) => meal.mealType === mealType) ? (
                          <TouchableOpacity
                            style={[styles.secondaryBtn, (mealActionState[mealType].isSaving || mealActionState[mealType].isDeleting) && styles.disabledBtn]}
                            disabled={mealActionState[mealType].isSaving || mealActionState[mealType].isDeleting}
                            onPress={() => void deleteMealLog(mealType)}
                          >
                            {mealActionState[mealType].isDeleting ? (
                              <ActivityIndicator size="small" color={colors.muted} />
                            ) : (
                              <Text style={styles.secondaryBtnText}>Delete {mealType}</Text>
                            )}
                          </TouchableOpacity>
                        ) : null}
                        {dailyNutritionLog.meals
                          .filter((meal) => meal.mealType === mealType)
                          .map((meal) => (
                            <View key={meal.id} style={styles.dailyWorkoutRow}>
                              <Text style={styles.dailyWorkoutName}>{meal.description}</Text>
                              <Text style={styles.dailyWorkoutMeta}>
                                {Math.round(meal.calories)} kcal | P {Math.round(meal.protein)}g | C {Math.round(meal.carbs)}g | F{" "}
                                {Math.round(meal.fat)}g
                              </Text>
                            </View>
                          ))}
                      </View>
                    ))}
                    {isLoadingNutrition ? <Text style={styles.tintedHelper}>Loading meals...</Text> : null}
                  </View>
                </View>

                <View style={styles.card}>
                  <View style={[styles.workoutInsightCard, { backgroundColor: "#F0FDF4", borderColor: "#86EFAC" }]}>
                    <View style={styles.workoutSectionHeadingRow}>
                      <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DCFCE7" }]}>
                        <Ionicons name="pie-chart-outline" size={16} color="#166534" />
                      </View>
                      <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>
                        Today's Macro Tracking
                      </Text>
                    </View>
                    <View style={styles.dailyWorkoutRow}>
                      <Text style={styles.dailyWorkoutName}>Calories</Text>
                      <Text style={styles.dailyWorkoutMeta}>
                        {Math.round(nutritionTotals.calories)} / {nutritionTargets.calories} kcal
                      </Text>
                    </View>
                    <View style={styles.dailyWorkoutRow}>
                      <Text style={styles.dailyWorkoutName}>Protein</Text>
                      <Text style={styles.dailyWorkoutMeta}>
                        {Math.round(nutritionTotals.protein)} / {nutritionTargets.protein} g
                      </Text>
                    </View>
                    <View style={styles.dailyWorkoutRow}>
                      <Text style={styles.dailyWorkoutName}>Carbs</Text>
                      <Text style={styles.dailyWorkoutMeta}>
                        {Math.round(nutritionTotals.carbs)} / {nutritionTargets.carbs} g
                      </Text>
                    </View>
                    <View style={styles.dailyWorkoutRow}>
                      <Text style={styles.dailyWorkoutName}>Fat</Text>
                      <Text style={styles.dailyWorkoutMeta}>
                        {Math.round(nutritionTotals.fat)} / {nutritionTargets.fat} g
                      </Text>
                    </View>
                  </View>
                </View>
              </>
  );
}
