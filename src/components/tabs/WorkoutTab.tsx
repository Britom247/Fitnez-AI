import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ChipOption, MemoChipGroup } from "../ui";

export function WorkoutTab(props: any) {
  const {
    styles,
    adaptive,
    recommendationPalette,
    weeklyPlan,
    selectedDayIndex,
    setSelectedDayIndex,
    workoutPlan,
    isTimeBasedTarget,
    startWorkout,
    exerciseSearch,
    setExerciseSearch,
    colors,
    muscleOptionsForFilter,
    muscleFilter,
    handleSelectMuscleFilter,
    equipmentOptionsForFilterChips,
    equipmentFilter,
    handleSelectEquipmentFilter,
    locationOptionsForFilter,
    locationFilter,
    handleSelectLocationFilter,
    filteredExercises,
    libraryCardIndex,
    libraryViewportWidth,
    setLibraryViewportWidth,
    libraryCardWidth,
    CARD_GAP,
    libraryHorizontalInset,
    setLibraryCardIndex,
    favoriteExerciseIds,
    muscleTagsFor,
    usedInWorkoutsFor,
    openExerciseMediaModal,
    toggleExerciseFavorite,
    difficultyFor,
    startWorkoutFromExercise,
    activeLibraryExercise,
    relatedSuggestions
  } = props;

  return (
              <View style={styles.card}>
                <View style={styles.recommendationHeader}>
                  <Text style={styles.sectionTitle}>Adaptive AI Adjustment</Text>
                  <View style={styles.recommendationHeaderTag}>
                    <Text style={styles.recommendationHeaderTagText}>Auto Update</Text>
                  </View>
                </View>
                <View style={[styles.workoutInsightCard, { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" }]}>
                  <View style={styles.workoutSectionHeadingRow}>
                    <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DBEAFE" }]}>
                      <Ionicons name="sparkles-outline" size={16} color="#1D4ED8" />
                    </View>
                    <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Today&apos;s Adjustment</Text>
                  </View>
                  <Text style={styles.workoutSummary}>{adaptive.summary}</Text>
                  <View style={styles.recommendationList}>
                    {adaptive.changes.map((change: any, index: number) => (
                      <View
                        key={change}
                        style={[
                          styles.recommendationCard,
                          {
                            backgroundColor: recommendationPalette[index % recommendationPalette.length].bg,
                            borderColor: recommendationPalette[index % recommendationPalette.length].border
                          }
                        ]}
                      >
                        <View
                          style={[
                            styles.recommendationIconWrap,
                            { backgroundColor: recommendationPalette[index % recommendationPalette.length].iconBg }
                          ]}
                        >
                          <Ionicons
                            name="trending-up-outline"
                            size={16}
                            color={recommendationPalette[index % recommendationPalette.length].iconColor}
                          />
                        </View>
                        <View style={styles.recommendationCopyWrap}>
                          <Text style={styles.recommendationDetail}>{change}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={[styles.workoutInsightCard, { backgroundColor: "#ECFEFF", borderColor: "#67E8F9" }]}>
                  <View style={styles.workoutSectionHeadingRow}>
                    <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#CFFAFE" }]}>
                      <Ionicons name="calendar-clear-outline" size={16} color="#0E7490" />
                    </View>
                    <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>Weekly Plan</Text>
                  </View>
                  {weeklyPlan.days.map((dayPlan: any, index: number) => (
                    <TouchableOpacity
                      key={`${dayPlan.dayLabel}_${index}`}
                      onPress={() => setSelectedDayIndex(index)}
                      style={[styles.weeklyPlanRow, selectedDayIndex === index && styles.weeklyPlanRowActive]}
                    >
                      <Text style={styles.weeklyPlanDay}>{dayPlan.dayLabel}</Text>
                      <View style={styles.weeklyPlanCopy}>
                        <Text
                          style={[
                            styles.weeklyPlanTitle,
                            styles.lightPanelHeadingText,
                            selectedDayIndex === index && styles.weeklyPlanTitleActive
                          ]}
                        >
                          {dayPlan.title}
                        </Text>
                        <Text style={styles.weeklyPlanMeta}>{dayPlan.durationMinutes} min</Text>
                      </View>
                      <Ionicons
                        name={selectedDayIndex === index ? "checkmark-circle" : "chevron-forward"}
                        size={16}
                        color={selectedDayIndex === index ? "#0284C7" : "#64748B"}
                      />
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={[styles.workoutInsightCard, { backgroundColor: "#F0FDF4", borderColor: "#86EFAC" }]}>
                  <View style={styles.workoutSectionHeadingRow}>
                    <View style={[styles.workoutSectionIconWrap, { backgroundColor: "#DCFCE7" }]}>
                      <Ionicons name="barbell-outline" size={16} color="#166534" />
                    </View>
                    <Text style={[styles.workoutSectionHeading, styles.lightPanelHeadingText]}>
                      Daily Workout ({workoutPlan.dayLabel})
                    </Text>
                  </View>
                  <Text style={styles.workoutMetaLine}>Estimated Duration: {workoutPlan.durationMinutes} minutes</Text>
                  {workoutPlan.exercises.map((exercise: any) => (
                    <View key={exercise.exerciseId} style={styles.dailyWorkoutRow}>
                      <Text style={styles.dailyWorkoutName}>{exercise.name}</Text>
                      <Text style={styles.dailyWorkoutMeta}>
                        {isTimeBasedTarget(exercise.reps)
                          ? `${exercise.sets} sets x ${exercise.reps} hold | Rest ${exercise.restSeconds}s`
                          : `${exercise.sets} x ${exercise.reps} reps | Rest ${exercise.restSeconds}s`}
                      </Text>
                    </View>
                  ))}
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => startWorkout(workoutPlan)}>
                  <Text style={styles.primaryBtnText}>Start {workoutPlan.dayLabel} Workout</Text>
                </TouchableOpacity>
                <Text style={styles.sectionTitle}>Exercise Library</Text>
                <Text style={styles.helper}>
                  Swipe horizontally like cards to browse exercises, preview media, and launch interactive workouts.
                </Text>
                <TextInput
                  value={exerciseSearch}
                  onChangeText={setExerciseSearch}
                  style={styles.input}
                  placeholder="Search exercise, muscle, or equipment"
                  placeholderTextColor={colors.muted}
                />
                <Text style={styles.label}>Muscle</Text>
                <MemoChipGroup
                  options={muscleOptionsForFilter}
                  selectedKey={muscleFilter}
                  onSelect={handleSelectMuscleFilter}
                  optionWrapStyle={styles.optionWrap}
                  chipStyle={styles.chip}
                  chipActiveStyle={styles.chipActive}
                  chipTextStyle={styles.chipText}
                  chipTextActiveStyle={styles.chipTextActive}
                />
                <Text style={styles.label}>Equipment</Text>
                <MemoChipGroup
                  options={equipmentOptionsForFilterChips}
                  selectedKey={equipmentFilter}
                  onSelect={handleSelectEquipmentFilter}
                  optionWrapStyle={styles.optionWrap}
                  chipStyle={styles.chip}
                  chipActiveStyle={styles.chipActive}
                  chipTextStyle={styles.chipText}
                  chipTextActiveStyle={styles.chipTextActive}
                />
                <Text style={styles.label}>Location</Text>
                <MemoChipGroup
                  options={locationOptionsForFilter as ChipOption[]}
                  selectedKey={locationFilter}
                  onSelect={handleSelectLocationFilter}
                  optionWrapStyle={styles.optionWrap}
                  chipStyle={styles.chip}
                  chipActiveStyle={styles.chipActive}
                  chipTextStyle={styles.chipText}
                  chipTextActiveStyle={styles.chipTextActive}
                />
                {filteredExercises.length === 0 ? (
                  <Text style={styles.helper}>No exercises match your current search/filters.</Text>
                ) : null}
                {filteredExercises.length > 0 ? (
                  <>
                    <Text style={styles.helper}>
                      Card {libraryCardIndex + 1} of {filteredExercises.length}
                    </Text>
                    <View
                      onLayout={(event) => {
                        const width = Math.round(event.nativeEvent.layout.width);
                        if (width > 0 && width !== libraryViewportWidth) {
                          setLibraryViewportWidth(width);
                        }
                      }}
                    >
                      <ScrollView
                        horizontal
                        decelerationRate="fast"
                        showsHorizontalScrollIndicator={false}
                        snapToInterval={libraryCardWidth + CARD_GAP}
                        snapToAlignment="start"
                        disableIntervalMomentum
                        contentContainerStyle={{ paddingHorizontal: libraryHorizontalInset }}
                        onMomentumScrollEnd={(event) => {
                          const x = Math.max(0, event.nativeEvent.contentOffset.x);
                          const index = Math.round(x / (libraryCardWidth + CARD_GAP));
                          setLibraryCardIndex(Math.max(0, Math.min(index, filteredExercises.length - 1)));
                        }}
                      >
                      {filteredExercises.map((exercise: any) => {
                        const isFavorite = favoriteExerciseIds.includes(exercise.id);
                        const tags = muscleTagsFor(exercise).slice(0, 3);
                        const usedIn = usedInWorkoutsFor(exercise);
                        return (
                          <View key={exercise.id} style={[styles.exerciseSwipeCard, { width: libraryCardWidth }]}>
                            <Pressable style={styles.exerciseMediaPreview} onPress={() => openExerciseMediaModal(exercise)}>
                              <View style={styles.exerciseMediaFallback}>
                                <Ionicons name="play-circle-outline" size={22} color="#0EA5E9" />
                                <Text style={styles.exerciseMediaFallbackText}>Tap to preview video</Text>
                              </View>
                            </Pressable>

                            <View style={styles.exerciseCardHeader}>
                              <Text style={styles.exerciseCardTitle}>{exercise.name}</Text>
                              <TouchableOpacity onPress={() => toggleExerciseFavorite(exercise.id)}>
                                <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={20} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                            <Text style={styles.exerciseCardSubline}>
                              {exercise.muscle} • {exercise.equipment}
                            </Text>
                            <Text style={styles.exerciseCardSubline}>
                              {exercise.defaultSets} sets • {exercise.repRange} reps • {difficultyFor(exercise)}
                            </Text>
                            <View style={styles.optionWrap}>
                              {tags.map((tag: any) => (
                                <View key={`${exercise.id}_${tag}`} style={styles.muscleTagChip}>
                                  <Text style={styles.muscleTagChipText}>{tag}</Text>
                                </View>
                              ))}
                            </View>
                            <Text style={styles.exerciseCardMetaLabel}>Used in:</Text>
                            {usedIn.slice(0, 2).map((item: any) => (
                              <Text key={`${exercise.id}_${item}`} style={styles.tintedHelper}>
                                - {item}
                              </Text>
                            ))}
                            <View style={styles.coachTipsBox}>
                              <Text style={styles.coachTipsTitle}>AI Coach Tips</Text>
                              {exercise.instructions.slice(0, 2).map((tip: any, idx: number) => (
                                <Text key={`${exercise.id}_tip_${idx}`} style={styles.coachTipText}>
                                  - {tip}
                                </Text>
                              ))}
                            </View>
                            <View style={styles.inlineForm}>
                              <TouchableOpacity style={[styles.primaryBtn, styles.inlineActionBtn]} onPress={() => startWorkoutFromExercise(exercise.id)}>
                                <Text style={styles.primaryBtnText}>Start</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={[styles.secondaryBtn, styles.inlineActionBtn]} onPress={() => openExerciseMediaModal(exercise)}>
                                <Text style={styles.secondaryBtnText}>Info</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}
                      </ScrollView>
                    </View>
                    {activeLibraryExercise ? (
                      <View style={styles.workoutInsightCard}>
                        <Text style={styles.sectionTitle}>You may also like</Text>
                        {relatedSuggestions.length === 0 ? (
                          <Text style={styles.tintedHelper}>
                            No similar workouts yet for this filter. Try a different muscle, equipment, or location.
                          </Text>
                        ) : (
                          relatedSuggestions.map((exercise: any) => (
                            <TouchableOpacity
                              key={`related_${exercise.id}`}
                              style={styles.dailyWorkoutRow}
                              onPress={() => startWorkoutFromExercise(exercise.id)}
                            >
                              <Text style={styles.dailyWorkoutName}>{exercise.name}</Text>
                              <Text style={styles.dailyWorkoutMeta}>{exercise.muscle} • {difficultyFor(exercise)}</Text>
                            </TouchableOpacity>
                          ))
                        )}
                      </View>
                    ) : null}
                  </>
                ) : null}
              </View>

  );
}
