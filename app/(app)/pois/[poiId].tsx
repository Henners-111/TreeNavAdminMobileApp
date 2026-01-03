import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter, useNavigation } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { apiDeletePoi, apiGetPoi, apiGetPoiImages, apiUpsertPoiImages } from "@/src/api/client";
import type { PoiImages } from "@/src/api/types";
import type { Poi } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Screen } from "@/src/components/Screen";
import { Chip } from "@/src/components/Chip";
import { ImageLightbox } from "@/src/components/ImageLightbox";
import { toUploadFileFromPickedAsset } from "@/src/lib/imageUpload";
import { theme } from "@/src/theme/theme";

function guessMime(uri: string) {
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export default function PoiDetailsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { poiId } = useLocalSearchParams<{ poiId: string }>();
  const { token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [poi, setPoi] = useState<Poi | null>(null);
  const [images, setImages] = useState<PoiImages | null>(null);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [lightbox, setLightbox] = useState<{ visible: boolean; uri: string | null; title: string }>({
    visible: false,
    uri: null,
    title: "Image",
  });

  async function load() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiGetPoi(token, String(poiId));
      setPoi(data);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load POI");
    } finally {
      setLoading(false);
    }
  }

  async function loadImages() {
    if (!token) return;
    setImagesLoading(true);
    try {
      const img = await apiGetPoiImages(token, String(poiId));
      setImages(img);
    } catch {
      setImages({ poi_id: String(poiId), bark: null, flower: null, leaf: null, main: null });
    } finally {
      setImagesLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, poiId]);

  useEffect(() => {
    loadImages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, poiId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => router.push({ pathname: "/(app)/pois/form", params: { poiId } })}
          hitSlop={10}
          style={{ paddingHorizontal: 12 }}
        >
          <Feather name="edit-3" size={18} color={theme.colors.muted} />
        </Pressable>
      ),
    });
  }, [navigation, poiId, router]);

  const imageSlots = useMemo(
    () =>
      [
        { key: "main", label: "Main", uri: images?.main ?? null },
        { key: "flower", label: "Flower", uri: images?.flower ?? null },
        { key: "leaf", label: "Leaf", uri: images?.leaf ?? null },
        { key: "bark", label: "Bark", uri: images?.bark ?? null },
      ] as const,
    [images]
  );

  async function pickAndUpload(slot: "bark" | "flower" | "leaf" | "main") {
    if (!token) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Please allow photo library access to pick an image.");
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });
    if (res.canceled) return;

    const asset = res.assets[0];
    if (!asset?.uri) return;
    const file = await toUploadFileFromPickedAsset(asset, `${slot}-${poiId}`);

    try {
      const updated = await apiUpsertPoiImages(token, String(poiId), {
        [slot]: file,
      });
      setImages(updated);
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message ?? "Unable to upload image");
    }
  }

  function onTapImage(slot: { key: "bark" | "flower" | "leaf" | "main"; label: string; uri: string | null }) {
    if (slot.uri) {
      setLightbox({ visible: true, uri: slot.uri, title: `${poi?.name ?? "POI"} — ${slot.label}` });
    } else {
      pickAndUpload(slot.key);
    }
  }

  async function confirmDelete() {
    if (!token || !poi) return;
    Alert.alert("Delete POI?", poi.name, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await apiDeletePoi(token, poi.poi_id);
            router.back();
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

  if (error || !poi) {
    return (
      <Screen style={styles.center}>
        <Text style={styles.error}>{error ?? "Not found"}</Text>
        <Pressable onPress={load} style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </Screen>
    );
  }

  return (
    <Screen style={{ paddingTop: 6 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.card}>
          <Text style={styles.title}>{poi.name}</Text>
          {!!poi.scientific_name && <Text style={styles.sub}>{poi.scientific_name}</Text>}
          {!!poi.description && <Text style={styles.body}>{poi.description}</Text>}

          <View style={styles.row}>
            {!!poi.status && <Chip label={poi.status} selected />}
            <Chip label={`${(poi.categories ?? []).length} categories`} />
          </View>

          <View style={styles.divider} />

          <View style={styles.imagesHeader}>
            <Text style={styles.sectionTitle}>Images</Text>
            {imagesLoading ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : (
              <Text style={styles.imagesHint}>Tap to view · Tap empty to upload</Text>
            )}
          </View>

          <View style={styles.imagesGrid}>
            {imageSlots.map((s) => (
              <Pressable key={s.key} onPress={() => onTapImage(s)} style={styles.imageTile}>
                {s.uri ? (
                  <Image source={{ uri: s.uri }} style={styles.tileImg} resizeMode="cover" />
                ) : (
                  <View style={styles.tileEmpty}>
                    <Feather name="upload" size={16} color={theme.colors.muted} />
                    <Text style={styles.tileLabel}>{s.label}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>

          <View style={styles.divider} />

          <Text style={styles.kv}>
            <Text style={styles.k}>Habitat: </Text>
            <Text style={styles.v}>{poi.habitat ?? "—"}</Text>
          </Text>
          <Text style={styles.kv}>
            <Text style={styles.k}>Origin: </Text>
            <Text style={styles.v}>{poi.origin_country ?? "—"}</Text>
          </Text>
          <Text style={styles.kv}>
            <Text style={styles.k}>Coords: </Text>
            <Text style={styles.v}>
              {poi.latitude ?? "—"}, {poi.longitude ?? "—"}
            </Text>
          </Text>

          <Pressable onPress={confirmDelete} style={styles.delete}>
            <Feather name="trash-2" size={16} color="#fff" />
            <Text style={styles.deleteText}>Delete POI</Text>
          </Pressable>
        </View>
      </ScrollView>

      <ImageLightbox
        visible={lightbox.visible}
        uri={lightbox.uri}
        title={lightbox.title}
        onClose={() => setLightbox((p) => ({ ...p, visible: false }))}
      />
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
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: theme.colors.text,
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: theme.colors.text,
  },
  sub: {
    marginTop: 6,
    color: theme.colors.muted,
    fontStyle: "italic",
  },
  body: {
    marginTop: 12,
    color: theme.colors.text,
    lineHeight: 19,
  },
  row: {
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 14,
  },
  imagesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  imagesHint: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  imagesGrid: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  imageTile: {
    width: "48%",
    aspectRatio: 1.2,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
  },
  tileImg: {
    width: "100%",
    height: "100%",
  },
  tileEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  tileLabel: {
    color: theme.colors.muted,
    fontWeight: "900",
  },
  kv: {
    marginTop: 8,
  },
  k: {
    color: theme.colors.muted,
    fontWeight: "800",
  },
  v: {
    color: theme.colors.text,
    fontWeight: "700",
  },
  delete: {
    marginTop: 18,
    backgroundColor: theme.colors.danger,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    color: "#fff",
    fontWeight: "900",
  },
});


