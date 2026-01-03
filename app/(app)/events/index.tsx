import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { apiDeleteEvent, apiListEvents } from "@/src/api/client";
import type { Event, EventStatus } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Screen } from "@/src/components/Screen";
import { Chip } from "@/src/components/Chip";
import { ScreenHeader } from "@/src/components/ui/ScreenHeader";
import { theme } from "@/src/theme/theme";

type StatusFilter = "all" | EventStatus;

function formatWhen(e: Event) {
  const d = (e.date ?? "").trim();
  const t = (e.time ?? "").trim();
  if (d && t) return `${d} · ${t}`;
  if (d) return d;
  return "—";
}

export default function EventsScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [items, setItems] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiListEvents(token, { limit: 200, skip: 0 });
      setItems(data ?? []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [token]);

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
    const q = query.trim().toLowerCase();
    return (items ?? [])
      .filter((e) => (status === "all" ? true : e.status === status))
      .filter((e) => {
        if (!q) return true;
        return (
          (e.name ?? "").toLowerCase().includes(q) ||
          (e.location ?? "").toLowerCase().includes(q) ||
          (e.description ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));
  }, [items, query, status]);

  function goCreate() {
    router.push({ pathname: "/(app)/events/form", params: { mode: "create" } });
  }

  function goEdit(ev: Event) {
    router.push({ pathname: "/(app)/events/form", params: { eventId: ev.id } });
  }

  function confirmDelete(ev: Event) {
    if (!token) return;
    Alert.alert("Delete event?", ev.name, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await apiDeleteEvent(token, ev.id);
            setItems((prev) => prev.filter((x) => x.id !== ev.id));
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
        <Text style={styles.errorTitle}>Couldn’t load events</Text>
        <Text style={styles.errorBody}>{error}</Text>
        <Pressable onPress={load} style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </Screen>
    );
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <Screen style={styles.screen}>
        <View style={styles.header}>
          <ScreenHeader title="Events" subtitle="Create, update, and delete your posted events." />

        <View style={styles.headerRow}>
          <View style={styles.searchWrap}>
            <Feather name="search" size={16} color={theme.colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search events…"
              placeholderTextColor={theme.colors.muted}
              style={styles.search}
            />
          </View>

          <Pressable onPress={goCreate} style={styles.addButton}>
            <Feather name="plus" size={18} color="#fff" />
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        </View>

        <View style={styles.filters}>
          {(["all", "published", "draft", "cancelled"] as const).map((k) => (
            <Chip
              key={k}
              label={k === "all" ? "All" : k}
              selected={status === k}
              onPress={() => setStatus(k)}
            />
          ))}
        </View>
      </View>

        <FlatList
          data={filtered}
          keyExtractor={(x) => x.id}
          contentContainerStyle={{ paddingVertical: 12, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}>
            <Pressable onPress={() => goEdit(item)} style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.cardMeta} numberOfLines={1}>
                {item.location}
              </Text>
              <View style={styles.badgesRow}>
                <View style={[styles.badge, item.status === "published" ? styles.badgeGreen : styles.badgeSoft]}>
                  <Text
                    style={[
                      styles.badgeText,
                      item.status === "published" ? styles.badgeTextWhite : styles.badgeSoftText,
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>
                <View style={[styles.badge, styles.badgeSoft]}>
                  <Text style={[styles.badgeText, styles.badgeSoftText]}>{formatWhen(item)}</Text>
                </View>
              </View>
            </Pressable>

            {!!item.image_url && (
              <Image source={{ uri: item.image_url }} style={styles.thumb} resizeMode="cover" />
            )}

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
            <Text style={styles.emptyTitle}>No events yet</Text>
            <Text style={styles.emptyBody}>Create your first event.</Text>
            <Pressable onPress={goCreate} style={[styles.addButton, { marginTop: 12 }]}>
              <Feather name="plus" size={18} color="#fff" />
              <Text style={styles.addButtonText}>Add event</Text>
            </Pressable>
          </View>
        }
        />
      </Screen>
    </TouchableWithoutFeedback>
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
  filters: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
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
  },
  badgesRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    fontWeight: "800",
    fontSize: 12,
  },
  badgeGreen: {
    backgroundColor: theme.colors.primary,
  },
  badgeTextWhite: {
    color: "#fff",
  },
  badgeSoft: {
    backgroundColor: theme.colors.softGreen,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeSoftText: {
    color: theme.colors.text,
  },
  thumb: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceAlt,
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


