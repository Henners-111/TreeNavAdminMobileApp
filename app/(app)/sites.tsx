import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { apiListSites } from "@/src/api/client";
import type { MainLocation } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Chip } from "@/src/components/Chip";
import { Screen } from "@/src/components/Screen";
import { Card } from "@/src/components/ui/Card";
import { ActionPill } from "@/src/components/ui/ActionPill";
import { ScreenHeader } from "@/src/components/ui/ScreenHeader";
import { theme } from "@/src/theme/theme";
import { getSelectedSiteId, setSelectedSiteId } from "@/src/lib/secureStore";

export default function SitesScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [items, setItems] = useState<MainLocation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = await getSelectedSiteId();
        if (alive) setSelectedId(s);
      } catch {
        // ignore
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function load() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiListSites(token);
      setItems(data);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load sites");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const subtitle = useMemo(() => {
    if (loading) return "Loading your gardens…";
    if (error) return "Couldn’t load sites";
    return "Pick a site to manage POIs";
  }, [error, loading]);

  async function choose(site: MainLocation) {
    setSelectedId(site.main_location_id);
    await setSelectedSiteId(site.main_location_id);
    router.push("/(app)/pois");
  }

  return (
    <Screen style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(x) => x.main_location_id}
        contentContainerStyle={styles.listContent}
        onRefresh={load}
        refreshing={loading}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Welcome" subtitle={subtitle} />
            <View style={styles.actionRow}>
              <ActionPill
                icon="bar-chart-2"
                label="Stats"
                disabled={!selectedId}
                onPress={() =>
                  router.push({
                    pathname: "/(app)/statistics",
                    params: { gardenId: selectedId ?? "" },
                  })
                }
                multiline
                style={styles.actionPill}
              />
              <ActionPill
                icon="tag"
                label="Categories"
                disabled={!selectedId}
                onPress={() => router.push("/(app)/categories")}
                multiline
                style={styles.actionPill}
              />
              <ActionPill
                icon="calendar"
                label="Events"
                onPress={() => router.push("/(app)/events")}
                multiline
                style={styles.actionPill}
              />
              <ActionPill
                icon="image"
                label="Edit site"
                disabled={!selectedId}
                onPress={() => router.push("/(app)/site")}
                multiline
                style={styles.actionPill}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isSelected = selectedId === item.main_location_id;
          return (
            <Pressable
              onPress={() => choose(item)}
              accessibilityRole="button"
              accessibilityLabel={`Select site ${item.name}`}
              style={({ pressed }) => [
                styles.itemPressable,
                pressed ? styles.itemPressed : null,
              ]}
            >
              <Card style={[styles.card, isSelected ? styles.cardSelected : null]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {!!item.description && (
                    <Text style={styles.cardBody} numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}
                  <View style={styles.cardFooter}>
                    <Chip label={isSelected ? "Selected" : "Tap to manage POIs"} selected={isSelected} />
                  </View>
                </View>
                {!!item.image && (
                  <Image source={{ uri: item.image }} style={styles.thumb} resizeMode="cover" />
                )}
              </Card>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.errorTitle}>Couldn’t load sites</Text>
              <Text style={styles.errorBody}>{error}</Text>
              <ActionPill icon="refresh-cw" label="Retry" onPress={load} style={{ marginTop: 12 }} />
            </View>
          ) : (
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No sites found</Text>
              <Text style={styles.emptyBody}>Ask an admin to add a site, then refresh.</Text>
              <ActionPill icon="refresh-cw" label="Refresh" onPress={load} style={{ marginTop: 12 }} />
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 6,
  },
  listContent: {
    paddingBottom: 40,
    paddingTop: 4,
  },
  header: {
    paddingBottom: 12,
  },
  actionRow: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionPill: {
    width: "48%",
    minHeight: 52,
  },
  center: {
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    gap: 8,
  },
  errorTitle: {
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 16,
  },
  errorBody: {
    color: theme.colors.muted,
    textAlign: "center",
    lineHeight: 18,
  },
  emptyTitle: {
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 16,
  },
  emptyBody: {
    color: theme.colors.muted,
    textAlign: "center",
    lineHeight: 18,
  },
  itemPressable: {
    marginBottom: 12,
  },
  itemPressed: {
    opacity: 0.96,
    transform: [{ scale: 0.995 }],
  },
  card: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  cardSelected: {
    borderColor: theme.colors.accent,
    shadowColor: theme.colors.accent,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
  },
  cardBody: {
    marginTop: 6,
    color: theme.colors.muted,
    lineHeight: 18,
  },
  cardFooter: {
    marginTop: 10,
    flexDirection: "row",
  },
  thumb: {
    width: 66,
    height: 66,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceAlt,
  },
});


