import React from "react";
import { Image, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";

export function AuthScreen(props: any) {
  const {
    styles,
    authMode,
    email,
    setEmail,
    password,
    setPassword,
    colors,
    canAuthSubmit,
    isSubmittingAuth,
    handleAuthSubmit,
    handleGoogleAuth,
    authMessage,
    setAuthMessage,
    setAuthMode
  } = props;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.brand}>Fitnez AI</Text>
      <Text style={styles.heading}>{authMode === "signin" ? "Welcome back" : "Create account"}</Text>
      <Text style={styles.subheading}>
        {authMode === "signin"
          ? "Sign in to continue your personalized fitness plan."
          : "Create your account to start onboarding."}
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor={colors.muted}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
          placeholder="Minimum 6 characters"
          placeholderTextColor={colors.muted}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, (!canAuthSubmit || isSubmittingAuth) && styles.disabledBtn]}
          disabled={!canAuthSubmit || isSubmittingAuth}
          onPress={() => void handleAuthSubmit()}
        >
          <Text style={styles.primaryBtnText}>{isSubmittingAuth ? "Please wait..." : "Continue"}</Text>
        </TouchableOpacity>
        <Text style={styles.authDividerText}>or</Text>
        <TouchableOpacity
          style={[styles.oauthBtn, isSubmittingAuth && styles.disabledBtn]}
          disabled={isSubmittingAuth}
          onPress={() => void handleGoogleAuth()}
        >
          <View style={styles.oauthBtnContent}>
            <Image source={require("../../../assets/google-official-g-logo.png")} style={styles.oauthGoogleIcon} />
            <Text style={styles.oauthBtnText}>Continue with Google</Text>
          </View>
        </TouchableOpacity>

        {authMessage ? <Text style={styles.errorText}>{authMessage}</Text> : null}

        <TouchableOpacity
          onPress={() => {
            setAuthMessage("");
            setAuthMode((prev: any) => (prev === "signin" ? "signup" : "signin"));
          }}
          style={styles.secondaryAction}
        >
          <Text style={styles.secondaryActionText}>
            {authMode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
