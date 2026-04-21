import React from "react";
import { Pressable, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export function WorkoutPlayerScreen(props: any) {
  const {
    styles,
    activePlan,
    restSecondsLeft,
    playerMessage,
    currentExerciseIndex,
    setLogs,
    setInputs,
    firstNumber,
    isTimeBasedTarget,
    setSetInputs,
    skippedExercises,
    exerciseDatabase,
    openExerciseMediaModal,
    logSet,
    undoLastSet,
    goToNextExercise,
    skipCurrentExercise,
    isWorkoutReadyToFinish,
    finishWorkout,
    setScreen
  } = props;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>Workout Player</Text>
      <Text style={styles.heading}>{activePlan.title}</Text>
      <Text style={styles.subheading}>Log sets, reps, and weight. Rest timer runs after each logged set.</Text>
      <Text style={styles.subheading}>Target duration: {activePlan.durationMinutes} minutes</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Warm-up</Text>
        {activePlan.warmup.map((item: any) => (
          <View key={item} style={styles.dailyWorkoutRow}>
            <Text style={styles.dailyWorkoutName}>{item}</Text>
          </View>
        ))}

        {restSecondsLeft > 0 ? <Text style={styles.warningText}>Rest timer: {restSecondsLeft}s</Text> : null}
        {playerMessage ? <Text style={styles.helper}>{playerMessage}</Text> : null}
      </View>
      {(() => {
        const exercise = activePlan.exercises[currentExerciseIndex];
        if (!exercise) {
          return null;
        }
        const logs = setLogs[exercise.exerciseId] ?? [];
        const input = setInputs[exercise.exerciseId] ?? { reps: `${firstNumber(exercise.reps)}`, weightKg: "0" };
        const isResting = restSecondsLeft > 0;
        const isSetPlanCompleted = logs.length >= exercise.sets;
        return (
          <View key={exercise.exerciseId} style={styles.card}>
            <Text style={styles.helper}>
              Exercise {currentExerciseIndex + 1} of {activePlan.exercises.length}
            </Text>
            <View style={styles.playerProgressTrack}>
              <View style={[styles.playerProgressFill, { width: `${((currentExerciseIndex + 1) / Math.max(activePlan.exercises.length, 1)) * 100}%` }]} />
            </View>
            <Text style={styles.sectionTitle}>
              {exercise.name} ({exercise.muscle})
            </Text>
            <Text style={styles.helper}>
              {isTimeBasedTarget(exercise.reps)
                ? `Sets/Duration: ${exercise.sets} x ${exercise.reps} | Rest: ${exercise.restSeconds}s`
                : `Sets/Reps: ${exercise.sets} x ${exercise.reps} | Rest: ${exercise.restSeconds}s`}
            </Text>
            <Text style={styles.helper}>
              Completed sets: {logs.length}/{exercise.sets}
            </Text>
            <Pressable
              style={styles.exerciseMediaPreview}
              onPress={() => {
                const match = exerciseDatabase.find((item: any) => item.id === exercise.exerciseId);
                if (match) openExerciseMediaModal(match);
              }}
            >
              {(() => {
                const match = exerciseDatabase.find((item: any) => item.id === exercise.exerciseId);
                if (!match) {
                  return (
                    <View style={styles.exerciseMediaFallback}>
                      <Ionicons name="play-circle-outline" size={22} color="#0EA5E9" />
                      <Text style={styles.exerciseMediaFallbackText}>Video / GIF preview</Text>
                    </View>
                  );
                }
                return (
                  <View style={styles.exerciseMediaFallback}>
                    <Ionicons name="play-circle-outline" size={22} color="#0EA5E9" />
                    <Text style={styles.exerciseMediaFallbackText}>Tap to preview video</Text>
                  </View>
                );
              })()}
            </Pressable>
            {skippedExercises[exercise.exerciseId] ? <Text style={styles.warningText}>Marked as skipped</Text> : null}
            <View style={styles.coachTipsBox}>
              <Text style={styles.coachTipsTitle}>AI Coach Tips</Text>
              {exercise.instructions.slice(0, 3).map((step: any, idx: number) => (
                <Text key={`${exercise.exerciseId}_${idx}`} style={styles.coachTipText}>
                  - {step}
                </Text>
              ))}
            </View>

            <View style={styles.inlineForm}>
              <View style={styles.inlineField}>
                <Text style={styles.label}>Weight (kg)</Text>
                <TextInput
                  value={input.weightKg}
                  keyboardType="decimal-pad"
                  onChangeText={(value) => setSetInputs((prev: any) => ({ ...prev, [exercise.exerciseId]: { ...input, weightKg: value } }))}
                  style={styles.input}
                />
              </View>
              <View style={styles.inlineField}>
                <Text style={styles.label}>{isTimeBasedTarget(exercise.reps) ? "Duration (sec)" : "Reps"}</Text>
                <TextInput
                  value={input.reps}
                  keyboardType="number-pad"
                  onChangeText={(value) => setSetInputs((prev: any) => ({ ...prev, [exercise.exerciseId]: { ...input, reps: value } }))}
                  style={styles.input}
                />
              </View>
            </View>

            <TouchableOpacity style={[styles.primaryBtn, (isResting || isSetPlanCompleted) && styles.disabledBtn]} disabled={isResting || isSetPlanCompleted} onPress={() => logSet(exercise)}>
              <Text style={styles.primaryBtnText}>
                {isSetPlanCompleted ? "Sets Completed" : isResting ? `Rest ${restSecondsLeft}s` : `Log Set ${logs.length + 1}`}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => undoLastSet(exercise)}>
              <Text style={styles.secondaryBtnText}>Undo Last Set</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={goToNextExercise}>
              <Text style={styles.secondaryBtnText}>Next Exercise</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={skipCurrentExercise}>
              <Text style={styles.secondaryBtnText}>Skip Exercise</Text>
            </TouchableOpacity>

            {logs.map((set: any) => (
              <View key={`${exercise.exerciseId}_set_${set.setNumber}`} style={styles.dailyWorkoutRow}>
                <Text style={styles.dailyWorkoutName}>Set {set.setNumber}</Text>
                <Text style={styles.dailyWorkoutMeta}>
                  {isTimeBasedTarget(exercise.reps) ? `${set.actualReps}s @ ${set.weightKg} kg` : `${set.actualReps} reps @ ${set.weightKg} kg`}
                </Text>
              </View>
            ))}
          </View>
        );
      })()}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Cool-down</Text>
        {activePlan.cooldown.map((item: any) => (
          <View key={item} style={styles.dailyWorkoutRow}>
            <Text style={styles.dailyWorkoutName}>{item}</Text>
          </View>
        ))}

        {!isWorkoutReadyToFinish ? (
          <Text style={styles.helper}>Complete all required sets for every exercise to enable Finish & Save Workout.</Text>
        ) : null}
        <TouchableOpacity style={[styles.primaryBtn, !isWorkoutReadyToFinish && styles.disabledBtn]} disabled={!isWorkoutReadyToFinish} onPress={() => void finishWorkout()}>
          <Text style={styles.primaryBtnText}>{isWorkoutReadyToFinish ? "Finish & Save Workout" : "Complete Required Sets First"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => setScreen("dashboard")}>
          <Text style={styles.secondaryBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
