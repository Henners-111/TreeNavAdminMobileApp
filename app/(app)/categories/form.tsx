import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";

import { apiCreateCategory, apiGetCategory, apiUpdateCategory } from "@/src/api/client";
import { useAuth } from "@/src/auth/AuthProvider";
import { Screen } from "@/src/components/Screen";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { SecondaryButton } from "@/src/components/SecondaryButton";
import { getSelectedSiteId } from "@/src/lib/secureStore";
import { theme } from "@/src/theme/theme";

export default function CategoryFormScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { token } = useAuth();
  const { categoryId, mode } = useLocalSearchParams<{ categoryId?: string; mode?: string }>();

  const isEdit = !!categoryId && mode !== "create";

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [siteId, setSiteId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEdit ? "Edit category" : "New category",
    });
  }, [isEdit, navigation]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const id = await getSelectedSiteId();
        if (!alive) return;
        setSiteId(id);
        if (!id && !isEdit) {
          Alert.alert("Pick a site first", "Please select a site before creating a category.", [
            { text: "OK", onPress: () => router.replace("/(app)/sites") },
          ]);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      alive = false;
    };
  }, [isEdit, router]);

  useEffect(() => {
    if (!token || !categoryId || !isEdit) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const c = await apiGetCategory(token, String(categoryId));
        if (!alive) return;
        setName(c.name ?? "");
        setDescription(c.description ?? "");
        setSiteId(c.main_location_id ?? null);
      } catch (e: any) {
        Alert.alert("Load failed", e?.message ?? "Unable to load category");
        router.back();
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [categoryId, isEdit, router, token]);

  const canSave = useMemo(() => {
    return !!token && !saving && name.trim().length > 0 && (!!siteId || isEdit);
  }, [isEdit, name, saving, siteId, token]);

  async function onSave() {
    if (!token) return;
    if (!name.trim()) {
      Alert.alert("Missing name", "Category name is required.");
      return;
    }

    setSaving(true);
    try {
      if (isEdit && categoryId) {
        await apiUpdateCategory(token, String(categoryId), {
          name: name.trim(),
          description: description.trim() || null,
        });
        router.back();
      } else {
        if (!siteId) {
          Alert.alert("Pick a site", "Please select a site before saving.");
          router.replace("/(app)/sites");
          return;
        }
        await apiCreateCategory(token, {
          main_location_id: siteId,
          name: name.trim(),
          description: description.trim() || null,
        });
        router.back();
      }
    } catch (e: any) {
      Alert.alert("Save failed", e?.message ?? "Unable to save category");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} />
      </Screen>
    );
  }

  return (
    <Screen style={{ paddingTop: 6 }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Category</Text>

            <Text style={styles.label}>Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholder="Category name"
              placeholderTextColor={theme.colors.muted}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              style={[styles.input, { minHeight: 90, textAlignVertical: "top" }]}
              multiline
              placeholder="Optional description…"
              placeholderTextColor={theme.colors.muted}
            />

            <View style={{ height: 18 }} />

            <PrimaryButton title={saving ? "Saving…" : isEdit ? "Save changes" : "Create category"} onPress={onSave} disabled={!canSave} />

            <View style={{ height: 10 }} />

            <SecondaryButton title="Cancel" onPress={() => router.back()} disabled={saving} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
    marginBottom: 8,
  },
  label: {
    marginTop: 12,
    marginBottom: 6,
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "800",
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
});





