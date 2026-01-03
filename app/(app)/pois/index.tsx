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
import { useFocusEffect, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { apiDeletePoi, apiListPois, apiListSites } from "@/src/api/client";
import type { MainLocation, Poi } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Screen } from "@/src/components/Screen";
import { theme } from "@/src/theme/theme";
import { getSelectedSiteId } from "@/src/lib/secureStore";

export default function PoisListScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [selectedSite, setSelectedSite] = useState<MainLocation | null>(null);
  const [items, setItems] = useState<Poi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  async function hydrateSelectedSite() {
    const id = await getSelectedSiteId();
    setSelectedSiteId(id);
    return id;
  }

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const siteId = await hydrateSelectedSite();
      if (!siteId) {
        router.replace("/(app)/sites");
        return;
      }

      const [sites, pois] = await Promise.all([apiListSites(token), apiListPois(token)]);
      setSelectedSite(sites.find((s) => s.main_location_id === siteId) ?? null);
      setItems(pois);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load POIs");
    } finally {
      setLoading(false);
    }
  }, [router, token]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      // refresh when coming back from create/edit
      load();
      return () => {};
    }, [load])
  );

  const filtered = useMemo(() => {
    const siteId = selectedSiteId;
    const q = query.trim().toLowerCase();
    return items
      .filter((p) => (siteId ? p.main_location_id === siteId : true))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.scientific_name ?? "").toLowerCase().includes(q) ||
          (p.status ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [items, query, selectedSiteId]);

  async function confirmDelete(poi: Poi) {
    if (!token) return;
    Alert.alert("Delete POI?", poi.name, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await apiDeletePoi(token, poi.poi_id);
            setItems((prev) => prev.filter((x) => x.poi_id !== poi.poi_id));
          } catch (e: any) {
            Alert.alert("Delete failed", e?.message ?? "Unable to delete");
          }
        },
      },
    ]);
  }

  function goCreate() {
    router.push({ pathname: "/(app)/pois/form", params: { mode: "create" } });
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
        <Text style={styles.error}>{error}</Text>
        <Pressable onPress={load} style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.push("/(app)/sites")} style={styles.sitePill}>
          <Feather name="map-pin" size={14} color={theme.colors.primary} />
          <Text style={styles.sitePillText} numberOfLines={1} ellipsizeMode="tail">
            {selectedSite?.name ?? "Change site"}
          </Text>
        </Pressable>

        <Pressable onPress={goCreate} style={styles.addButton}>
          <Feather name="plus" size={18} color="#fff" />
          <Text style={styles.addButtonText}>Add POI</Text>
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Feather name="search" size={16} color={theme.colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, scientific name, status…"
          placeholderTextColor={theme.colors.muted}
          style={styles.search}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(x) => x.poi_id}
        contentContainerStyle={{ paddingVertical: 12, paddingBottom: 40 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/(app)/pois/${item.poi_id}`)}
            style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              {!!item.scientific_name && (
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {item.scientific_name}
                </Text>
              )}
              <View style={styles.badgesRow}>
                <View style={[styles.badge, styles.badgeSoft]}>
                  <Text style={[styles.badgeText, styles.badgeSoftText]}>
                    {(item.categories ?? []).length} categories
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => confirmDelete(item)}
              hitSlop={10}
              style={styles.trash}
            >
              <Feather name="trash-2" size={18} color={theme.colors.danger} />
            </Pressable>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>No POIs yet</Text>
            <Text style={styles.emptyBody}>Create your first POI for this site.</Text>
            <Pressable onPress={goCreate} style={[styles.addButton, { marginTop: 12 }]}>
              <Feather name="plus" size={18} color="#fff" />
              <Text style={styles.addButtonText}>Add POI</Text>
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  error: {
    color: theme.colors.danger,
    fontWeight: "800",
    textAlign: "center",
  },
  retry: {
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  retryText: {
    fontWeight: "800",
    color: theme.colors.text,
  },
  headerRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "space-between",
  },
  sitePill: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.colors.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    flex: 1,
    minHeight: 44,
  },
  sitePillText: {
    color: theme.colors.text,
    fontWeight: "800",
    flexShrink: 1,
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
  searchWrap: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  search: {
    flex: 1,
    color: theme.colors.text,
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
  },
  badgesRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  badge: {
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
  },
  badgeSoft: {
    backgroundColor: theme.colors.softGreen,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeSoftText: {
    color: theme.colors.text,
  },
  trash: {
    alignSelf: "flex-start",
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


