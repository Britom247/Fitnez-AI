import React from "react";
import { Animated, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export function LandingScreen(props: any) {
  const {
    styles,
    landingOrbShift,
    landingContentOpacity,
    landingContentTranslateY,
    landingBadgeScale,
    landingCtaScale,
    handleGetStarted
  } = props;

  return (
    <View style={styles.landingRoot}>
      <Animated.View
        style={[
          styles.landingOrbTop,
          {
            transform: [
              {
                translateY: landingOrbShift.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [18, 0, -18]
                })
              }
            ]
          }
        ]}
      />
      <Animated.View
        style={[
          styles.landingOrbBottom,
          {
            transform: [
              {
                translateY: landingOrbShift.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [-18, 0, 18]
                })
              }
            ]
          }
        ]}
      />
      <ScrollView contentContainerStyle={styles.landingScrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.landingContent,
            {
              opacity: landingContentOpacity,
              transform: [{ translateY: landingContentTranslateY }]
            }
          ]}
        >
          <Animated.View style={[styles.landingBadge, { transform: [{ scale: landingBadgeScale }] }]}>
            <Ionicons name="barbell-outline" size={24} color="#E2E8F0" />
          </Animated.View>
          <Text style={styles.landingKicker}>FITNEZ AI</Text>
          <Text style={styles.landingTitle}>Train Smarter.</Text>
          <Text style={styles.landingTitle}>Stay Consistent.</Text>
          <Text style={styles.landingSubtitle}>
            Your all-in-one training partner for gym and home. Get custom plans, real-time coaching, and clear
            progress tracking that adapts as you improve.
          </Text>
          <Text style={styles.landingBodyCopy}>
            Whether you have 20 minutes and dumbbells or a full gym session, Fitnez AI helps you decide what to do,
            how hard to push, and when to recover.
          </Text>

          <View style={styles.landingStatRow}>
            <View style={styles.landingStatPill}>
              <Text style={styles.landingStatValue}>7-Day</Text>
              <Text style={styles.landingStatLabel}>Personalized Plan</Text>
            </View>
            <View style={styles.landingStatPill}>
              <Text style={styles.landingStatValue}>Live</Text>
              <Text style={styles.landingStatLabel}>AI Coaching</Text>
            </View>
            <View style={styles.landingStatPill}>
              <Text style={styles.landingStatValue}>Auto</Text>
              <Text style={styles.landingStatLabel}>Progress Insights</Text>
            </View>
          </View>

          <View style={styles.landingFeatureCard}>
            <Text style={styles.landingSectionTitle}>What you get</Text>
            <Text style={styles.landingFeatureText}>- AI workout generator with sets, reps, rest, and duration</Text>
            <Text style={styles.landingFeatureText}>- Workout player with timer, instructions, and next-exercise flow</Text>
            <Text style={styles.landingFeatureText}>- Logging for weight, reps, completed sets, and skipped exercises</Text>
            <Text style={styles.landingFeatureText}>- Progress dashboard for streaks, volume, charts, and PR trends</Text>
          </View>

          <View style={styles.landingFeatureCard}>
            <Text style={styles.landingSectionTitle}>How it works</Text>
            <Text style={styles.landingFeatureText}>1. Set your goal, level, location, and available equipment.</Text>
            <Text style={styles.landingFeatureText}>2. Start your daily workout and log each completed set.</Text>
            <Text style={styles.landingFeatureText}>3. Get adaptive recommendations and improve week after week.</Text>
          </View>

          <Animated.View style={{ transform: [{ scale: landingCtaScale }] }}>
            <TouchableOpacity style={styles.landingPrimaryBtn} onPress={handleGetStarted}>
              <Text style={styles.landingPrimaryBtnText}>Get Started</Text>
            </TouchableOpacity>
          </Animated.View>
          <Text style={styles.landingFootnote}>Create your account, then complete onboarding in under 2 minutes.</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
