import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SvgUri } from "react-native-svg";

import type { Icon } from "@/src/api/types";
import { apiListIcons } from "@/src/api/client";
import { theme } from "@/src/theme/theme";

export function IconPickerModal({
  visible,
  token,
  onClose,
  onPick,
}: {
  visible: boolean;
  token: string;
  onClose: () => void;
  onPick: (iconUrl: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [icons, setIcons] = useState<Icon[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<Record<string, true>>({});

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      setFailed({});
      try {
        const data = await apiListIcons(token);
        if (!alive) return;
        setIcons(data);
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message ?? "Failed to load icons");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token, visible]);

  function isSvg(icon: Icon) {
    return icon.key.toLowerCase().endsWith(".svg") || icon.url.toLowerCase().includes(".svg");
  }

  function shortName(key: string) {
    const last = key.split("/").pop() ?? key;
    return last.length > 16 ? `${last.slice(0, 15)}…` : last;
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Pick an icon</Text>
            <Pressable onPress={onClose} hitSlop={10} style={{ padding: 8 }}>
              <Feather name="x" size={20} color={theme.colors.muted} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : (
            <FlatList
              data={icons}
              keyExtractor={(x) => x.key}
              numColumns={4}
              contentContainerStyle={{ paddingBottom: 22 }}
              columnWrapperStyle={{ justifyContent: "space-between" }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onPick(item.url);
                    onClose();
                  }}
                  style={styles.iconCell}
                >
                  {failed[item.key] ? (
                    <View style={styles.fallback}>
                      <Feather name="image" size={18} color={theme.colors.muted} />
                      <Text style={styles.fallbackText}>{shortName(item.key)}</Text>
                    </View>
                  ) : isSvg(item) ? (
                    <SvgUri
                      uri={item.url}
                      width={40}
                      height={40}
                      onError={() => setFailed((p) => ({ ...p, [item.key]: true }))}
                    />
                  ) : (
                    <Image
                      source={{ uri: item.url }}
                      style={styles.icon}
                      onError={() => setFailed((p) => ({ ...p, [item.key]: true }))}
                    />
                  )}
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={styles.center}>
                  <Text style={styles.empty}>No icons found in storage.</Text>
                </View>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.28)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
    maxHeight: "78%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
  },
  center: {
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  error: {
    color: theme.colors.danger,
    fontWeight: "800",
    textAlign: "center",
  },
  empty: {
    color: theme.colors.muted,
    fontWeight: "700",
  },
  iconCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    marginHorizontal: 5,
  },
  icon: {
    width: 40,
    height: 40,
    resizeMode: "contain",
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  fallbackText: {
    marginTop: 6,
    fontSize: 10,
    color: theme.colors.muted,
    fontWeight: "700",
    textAlign: "center",
  },
});


