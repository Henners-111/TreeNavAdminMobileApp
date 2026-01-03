import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";

import { PrimaryButton } from "@/src/components/PrimaryButton";
import { Screen } from "@/src/components/Screen";
import { useAuth } from "@/src/auth/AuthProvider";
import { theme } from "@/src/theme/theme";
import { API_BASE_URL } from "@/src/config";

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, isSigningIn } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => email.trim().length > 3 && password.length >= 6, [
    email,
    password,
  ]);

  async function onSubmit() {
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.replace("/(app)/sites");
    } catch (e: any) {
      setError(e?.message ?? "Login failed");
    }
  }

  return (
    <Screen padded={false} safeTop>
      <LinearGradient
        colors={[theme.colors.background, theme.colors.softGreen]}
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        <View style={styles.card}>
          <Text style={styles.title}>TreeNav Admin</Text>
          <Text style={styles.subtitle}>Sign in to manage sites & POIs</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="you@example.com"
            placeholderTextColor={theme.colors.muted}
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={theme.colors.muted}
            style={styles.input}
          />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <PrimaryButton
            title={isSigningIn ? "Signing in…" : "Sign in"}
            onPress={onSubmit}
            disabled={!canSubmit || isSigningIn}
            style={{ marginTop: 14 }}
          />
        </View>

        <Text style={styles.footer}>
          Tip: set your API base URL with{" "}
          <Text style={{ fontWeight: "700" }}>EXPO_PUBLIC_API_BASE_URL</Text>
        </Text>
        <Text style={[styles.footer, { marginTop: 6 }]}>
          Current API: <Text style={{ fontWeight: "800" }}>{API_BASE_URL}</Text>
        </Text>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 18,
    justifyContent: "center",
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: 0.2,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 18,
    color: theme.colors.muted,
    fontSize: 14,
  },
  label: {
    color: theme.colors.text,
    fontSize: 13,
    marginBottom: 6,
    marginTop: 12,
    fontWeight: "700",
  },
  input: {
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
  },
  error: {
    marginTop: 12,
    color: theme.colors.danger,
    fontWeight: "700",
  },
  footer: {
    marginTop: 14,
    textAlign: "center",
    color: theme.colors.muted,
    fontSize: 12,
  },
});


