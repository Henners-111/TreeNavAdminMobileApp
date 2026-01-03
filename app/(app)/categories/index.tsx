import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { apiDeleteCategory, apiListCategories, apiListSites } from "@/src/api/client";
import type { Category, MainLocation } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Screen } from "@/src/components/Screen";
import { theme } from "@/src/theme/theme";
import { getSelectedSiteId } from "@/src/lib/secureStore";
import { ScreenHeader } from "@/src/components/ui/ScreenHeader";
import { ActionPill } from "@/src/components/ui/ActionPill";

export default function CategoriesScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [siteId, setSiteId] = useState<string | null>(null);
  const [site, setSite] = useState<MainLocation | null>(null);
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const id = await getSelectedSiteId();
      setSiteId(id);
      if (!id) {
        router.replace("/(app)/sites");
        return;
      }

      const [sites, cats] = await Promise.all([apiListSites(token), apiListCategories(token)]);
      setSite(sites.find((s) => s.main_location_id === id) ?? null);
      setItems(cats);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, [router, token]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {};
    }, [load])
  );

  const filtered = useMemo(() => {
    const id = siteId;
    const q = query.trim().toLowerCase();
    return items
      .filter((c) => (id ? c.main_location_id === id : true))
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.description ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [items, query, siteId]);

  function goCreate() {
    router.push({ pathname: "/(app)/categories/form", params: { mode: "create" } });
  }

  function goEdit(cat: Category) {
    router.push({ pathname: "/(app)/categories/form", params: { categoryId: cat.category_id } });
  }

  function confirmDelete(cat: Category) {
    if (!token) return;
    Alert.alert("Delete category?", cat.name, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await apiDeleteCategory(token, cat.category_id);
            setItems((prev) => prev.filter((x) => x.category_id !== cat.category_id));
          } catch (e: any) {
            Alert.alert("Delete failed", e?.message ?? "Unable to delete");
          }
        },
      },
    ]);
  }

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen style={styles.center}>
        <Feather name="alert-triangle" size={18} color={theme.colors.danger} />
        <Text style={styles.errorTitle}>Couldn’t load categories</Text>
        <Text style={styles.errorBody}>{error}</Text>
        <ActionPill icon="refresh-cw" label="Retry" onPress={load} style={{ marginTop: 12 }} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <ScreenHeader
          title="Categories"
          subtitle={site?.name ? `Manage categories for ${site.name}` : "Manage categories for your selected site"}
        />
        <View style={styles.headerRow}>
          <View style={styles.searchWrap}>
            <Feather name="search" size={16} color={theme.colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search categories…"
              placeholderTextColor={theme.colors.muted}
              style={styles.search}
            />
          </View>
          <Pressable onPress={goCreate} style={styles.addButton}>
            <Feather name="plus" size={18} color="#fff" />
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(x) => x.category_id}
        contentContainerStyle={{ paddingVertical: 12, paddingBottom: 40 }}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}>
            <Pressable onPress={() => goEdit(item)} style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              {!!item.description && (
                <Text style={styles.cardMeta} numberOfLines={2}>
                  {item.description}
                </Text>
              )}
            </Pressable>

            <View style={styles.actions}>
              <Pressable onPress={() => goEdit(item)} hitSlop={10} style={styles.iconBtn}>
                <Feather name="edit-3" size={18} color={theme.colors.muted} />
              </Pressable>
              <Pressable onPress={() => confirmDelete(item)} hitSlop={10} style={styles.iconBtn}>
                <Feather name="trash-2" size={18} color={theme.colors.danger} />
              </Pressable>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>No categories yet</Text>
            <Text style={styles.emptyBody}>Add your first category for this site.</Text>
            <Pressable onPress={goCreate} style={[styles.addButton, { marginTop: 12 }]}>
              <Feather name="plus" size={18} color="#fff" />
              <Text style={styles.addButtonText}>Add category</Text>
            </Pressable>
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 6,
  },
  header: {
    paddingBottom: 6,
  },
  headerRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "space-between",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    gap: 8,
  },
  errorTitle: {
    marginTop: 6,
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 16,
  },
  errorBody: {
    color: theme.colors.muted,
    textAlign: "center",
    lineHeight: 18,
  },
  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
  search: {
    flex: 1,
    color: theme.colors.text,
  },
  addButton: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    flexShrink: 0,
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "900",
  },
  card: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    alignItems: "center",
  },
  cardPressed: {
    opacity: 0.96,
    transform: [{ scale: 0.995 }],
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
  },
  cardMeta: {
    marginTop: 5,
    color: theme.colors.muted,
    lineHeight: 18,
  },
  actions: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  iconBtn: {
    padding: 6,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: theme.colors.text,
  },
  emptyBody: {
    marginTop: 6,
    color: theme.colors.muted,
    textAlign: "center",
  },
});





