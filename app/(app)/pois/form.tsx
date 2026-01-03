import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import MapView, { Marker, Region } from "react-native-maps";

import {
  apiCreatePoi,
  apiGetPoi,
  apiGetPoiImages,
  apiListCategories,
  apiUpdatePoi,
  apiUpsertPoiImages,
} from "@/src/api/client";
import type { Category, Poi } from "@/src/api/types";
import type { PoiImages } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Screen } from "@/src/components/Screen";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { SecondaryButton } from "@/src/components/SecondaryButton";
import { Chip } from "@/src/components/Chip";
import { IconPickerModal } from "@/src/components/IconPickerModal";
import { ImageLightbox } from "@/src/components/ImageLightbox";
import { theme } from "@/src/theme/theme";
import { getSelectedSiteId } from "@/src/lib/secureStore";
import { toUploadFileFromPickedAsset } from "@/src/lib/imageUpload";

function toOptionalFloat(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  if (Number.isNaN(n)) return null;
  return n;
}

function guessMime(uri: string) {
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

type UploadFile = { uri: string; name: string; type: string };

export default function PoiFormScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { poiId, mode } = useLocalSearchParams<{ poiId?: string; mode?: string }>();
  const isEdit = !!poiId;

  const { token } = useAuth();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [siteId, setSiteId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // images
  const [existingImages, setExistingImages] = useState<PoiImages | null>(null);
  const [pendingImages, setPendingImages] = useState<Partial<Record<"bark" | "flower" | "leaf" | "main", UploadFile>>>(
    {}
  );
  const [imagesLoading, setImagesLoading] = useState(false);
  const [lightbox, setLightbox] = useState<{ visible: boolean; uri: string | null; title: string }>({
    visible: false,
    uri: null,
    title: "Image",
  });

  // form state
  const [name, setName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [status, setStatus] = useState("");
  const [description, setDescription] = useState("");
  const [habitat, setHabitat] = useState("");
  const [originCountry, setOriginCountry] = useState("");
  const [icon, setIcon] = useState<string | null>(null);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  const [iconModal, setIconModal] = useState(false);
  const [locationStatus, setLocationStatus] = useState<
    "idle" | "requesting" | "granted" | "denied" | "error"
  >("idle");
  const [mapRegion, setMapRegion] = useState<Region | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEdit ? "Edit POI" : mode === "create" ? "New POI" : "POI",
    });
  }, [isEdit, mode, navigation]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const id = await getSelectedSiteId();
      if (!alive) return;
      setSiteId(id);
      if (!id && !isEdit) {
        Alert.alert("Pick a site first", "Please select a site before creating a POI.", [
          { text: "OK", onPress: () => router.replace("/(app)/sites") },
        ]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [isEdit, router]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    (async () => {
      setCategoriesLoading(true);
      try {
        const all = await apiListCategories(token);
        if (!alive) return;
        setCategories(all);
      } catch {
        // non-fatal
      } finally {
        if (alive) setCategoriesLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  useEffect(() => {
    if (!token || !poiId) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const p = await apiGetPoi(token, String(poiId));
        if (!alive) return;
        fillFromPoi(p);
      } catch (e: any) {
        Alert.alert("Load failed", e?.message ?? "Unable to load POI");
        router.back();
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, poiId]);

  useEffect(() => {
    if (!token || !poiId) return;
    let alive = true;
    (async () => {
      setImagesLoading(true);
      try {
        const img = await apiGetPoiImages(token, String(poiId));
        if (!alive) return;
        setExistingImages(img);
      } catch {
        if (!alive) return;
        setExistingImages({ poi_id: String(poiId), bark: null, flower: null, leaf: null, main: null });
      } finally {
        if (alive) setImagesLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token, poiId]);

  function fillFromPoi(p: Poi) {
    setName(p.name ?? "");
    setScientificName(p.scientific_name ?? "");
    setStatus(p.status ?? "");
    setDescription(p.description ?? "");
    setHabitat(p.habitat ?? "");
    setOriginCountry(p.origin_country ?? "");
    setIcon(p.icon ?? null);
    setLatitude(p.latitude == null ? "" : String(p.latitude));
    setLongitude(p.longitude == null ? "" : String(p.longitude));
    setSelectedCategoryIds((p.categories ?? []) as string[]);
    setSiteId(p.main_location_id ?? null);

    if (p.latitude != null && p.longitude != null) {
      const reg: Region = {
        latitude: Number(p.latitude),
        longitude: Number(p.longitude),
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      setMapRegion(reg);
    }
  }

  const siteCategories = useMemo(() => {
    if (!siteId) return [];
    return categories
      .filter((c) => c.main_location_id === siteId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, siteId]);

  const canSave = useMemo(() => name.trim().length > 0 && !!token, [name, token]);

  const imageSlots = useMemo(
    () =>
      [
        { key: "main", label: "Main" },
        { key: "flower", label: "Flower" },
        { key: "leaf", label: "Leaf" },
        { key: "bark", label: "Bark" },
      ] as const,
    []
  );

  function slotUri(slot: "bark" | "flower" | "leaf" | "main") {
    return pendingImages[slot]?.uri ?? (existingImages ? (existingImages as any)[slot] : null);
  }

  async function fetchMyLocation(onlyIfEmpty: boolean) {
    const latVal = toOptionalFloat(latitude);
    const lngVal = toOptionalFloat(longitude);
    if (onlyIfEmpty && latVal != null && lngVal != null) return;

    setLocationStatus("requesting");
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setLocationStatus("denied");
        return;
      }
      setLocationStatus("granted");
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setLatitude(String(lat));
      setLongitude(String(lng));
      setMapRegion({
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    } catch {
      setLocationStatus("error");
    }
  }

  // Auto-fill with current user location if fields are empty (create mode by default; edit only if empty)
  useEffect(() => {
    fetchMyLocation(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onMarkerDragEnd(e: any) {
    const lat = e?.nativeEvent?.coordinate?.latitude;
    const lng = e?.nativeEvent?.coordinate?.longitude;
    if (typeof lat === "number" && typeof lng === "number") {
      setLatitude(String(lat));
      setLongitude(String(lng));
      setMapRegion((prev) =>
        prev
          ? { ...prev, latitude: lat, longitude: lng }
          : { latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
      );
    }
  }

  function onLatChange(txt: string) {
    setLatitude(txt);
    const lat = toOptionalFloat(txt);
    const lng = toOptionalFloat(longitude);
    if (lat != null && lng != null) {
      setMapRegion((prev) =>
        prev
          ? { ...prev, latitude: lat, longitude: lng }
          : { latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
      );
    }
  }

  function onLngChange(txt: string) {
    setLongitude(txt);
    const lat = toOptionalFloat(latitude);
    const lng = toOptionalFloat(txt);
    if (lat != null && lng != null) {
      setMapRegion((prev) =>
        prev
          ? { ...prev, latitude: lat, longitude: lng }
          : { latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
      );
    }
  }

  async function pickImageFor(slot: "bark" | "flower" | "leaf" | "main") {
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
    const base = isEdit ? `${slot}-${poiId ?? "edit"}` : `${slot}-new`;
    const file: UploadFile = await toUploadFileFromPickedAsset(asset, base);

    setPendingImages((p) => ({ ...p, [slot]: file }));
  }

  function onPressImageTile(slot: { key: "bark" | "flower" | "leaf" | "main"; label: string }) {
    const uri = slotUri(slot.key);
    if (!uri) {
      pickImageFor(slot.key);
      return;
    }

    Alert.alert(slot.label, "What would you like to do?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "View",
        onPress: () => setLightbox({ visible: true, uri, title: `${name || "POI"} — ${slot.label}` }),
      },
      { text: "Replace", onPress: () => pickImageFor(slot.key) },
      pendingImages[slot.key]
        ? {
            text: "Remove pending",
            style: "destructive",
            onPress: () =>
              setPendingImages((p) => {
                const next = { ...p };
                delete (next as any)[slot.key];
                return next;
              }),
          }
        : undefined,
    ].filter(Boolean) as any);
  }

  async function onSave() {
    if (!token) return;
    if (!name.trim()) {
      Alert.alert("Missing name", "POI name is required.");
      return;
    }

    const payloadBase = {
      main_location_id: siteId ?? "",
      name: name.trim(),
      scientific_name: scientificName.trim() || null,
      status: status.trim() || null,
      description: description.trim() || null,
      habitat: habitat.trim() || null,
      origin_country: originCountry.trim() || null,
      icon: icon || null,
      latitude: toOptionalFloat(latitude),
      longitude: toOptionalFloat(longitude),
      categories: selectedCategoryIds,
    };

    if (!payloadBase.main_location_id) {
      Alert.alert("Pick a site", "Please select a site before saving.");
      router.replace("/(app)/sites");
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await apiUpdatePoi(token, String(poiId), payloadBase);
        if (Object.keys(pendingImages).length > 0) {
          await apiUpsertPoiImages(token, String(poiId), pendingImages as any);
        }
        router.back();
      } else {
        const created = await apiCreatePoi(token, payloadBase);
        if (Object.keys(pendingImages).length > 0) {
          try {
            await apiUpsertPoiImages(token, created.poi_id, pendingImages as any);
          } catch (e: any) {
            Alert.alert(
              "POI created, but images failed",
              e?.message ?? "You can upload images from the POI details screen."
            );
          }
        }
        router.replace(`/(app)/pois/${created.poi_id}`);
      }
    } catch (e: any) {
      Alert.alert("Save failed", e?.message ?? "Unable to save POI");
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(id: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
            <Text style={styles.sectionTitle}>Basics</Text>

            <Text style={styles.label}>Name *</Text>
            <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="POI name" placeholderTextColor={theme.colors.muted} />

            <Text style={styles.label}>Scientific name</Text>
            <TextInput
              value={scientificName}
              onChangeText={setScientificName}
              style={styles.input}
              placeholder="e.g. Quercus robur"
              placeholderTextColor={theme.colors.muted}
            />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Status</Text>
                <TextInput value={status} onChangeText={setStatus} style={styles.input} placeholder="e.g. native" placeholderTextColor={theme.colors.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Origin</Text>
                <TextInput value={originCountry} onChangeText={setOriginCountry} style={styles.input} placeholder="Country" placeholderTextColor={theme.colors.muted} />
              </View>
            </View>

            <Text style={styles.label}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              style={[styles.input, { minHeight: 90, textAlignVertical: "top" }]}
              multiline
              placeholder="A short description visitors will see…"
              placeholderTextColor={theme.colors.muted}
            />

            <Text style={styles.label}>Habitat</Text>
            <TextInput value={habitat} onChangeText={setHabitat} style={styles.input} placeholder="e.g. woodland edge" placeholderTextColor={theme.colors.muted} />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Latitude</Text>
                <TextInput
                  value={latitude}
                  onChangeText={onLatChange}
                  style={styles.input}
                  placeholder="e.g. 51.5074"
                  placeholderTextColor={theme.colors.muted}
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Longitude</Text>
                <TextInput
                  value={longitude}
                  onChangeText={onLngChange}
                  style={styles.input}
                  placeholder="e.g. -0.1278"
                  placeholderTextColor={theme.colors.muted}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.mapHeader}>
              <Text style={styles.muted}>
                Drag the pin to adjust. Or press “Use my location”.
              </Text>
              <Pressable
                onPress={() => fetchMyLocation(false)}
                style={styles.myLocBtn}
                disabled={locationStatus === "requesting"}
              >
                <Feather name="crosshair" size={14} color={theme.colors.primary} />
                <Text style={styles.myLocText}>
                  {locationStatus === "requesting" ? "Locating…" : "Use my location"}
                </Text>
              </Pressable>
            </View>

            {locationStatus === "denied" && (
              <Text style={styles.locationWarn}>
                Location permission denied. You can still enter coordinates manually.
              </Text>
            )}
            {locationStatus === "error" && (
              <Text style={styles.locationWarn}>
                Couldn’t fetch location. Try again or enter coordinates manually.
              </Text>
            )}

            <View style={styles.mapWrap}>
              <MapView
                style={StyleSheet.absoluteFill}
                initialRegion={
                  mapRegion ??
                  ({
                    latitude: 0,
                    longitude: 0,
                    latitudeDelta: 60,
                    longitudeDelta: 60,
                  } as Region)
                }
                region={mapRegion ?? undefined}
              >
                {mapRegion ? (
                  <Marker
                    coordinate={{ latitude: mapRegion.latitude, longitude: mapRegion.longitude }}
                    draggable
                    onDragEnd={onMarkerDragEnd}
                    title={name || "POI"}
                  />
                ) : null}
              </MapView>
            </View>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Icon</Text>
            <View style={styles.iconRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.muted}>
                  Pick a nature icon (stored in Supabase Storage).
                </Text>
                {!!icon && (
                  <Text style={styles.smallValue} numberOfLines={1}>
                    {icon}
                  </Text>
                )}
              </View>
              <SecondaryButton
                title={icon ? "Change" : "Pick"}
                onPress={() => setIconModal(true)}
                style={{ alignSelf: "flex-start" }}
              />
            </View>

            {!!token && (
              <IconPickerModal
                visible={iconModal}
                token={token}
                onClose={() => setIconModal(false)}
                onPick={(url) => setIcon(url)}
              />
            )}

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Categories</Text>
            {categoriesLoading ? (
              <View style={{ paddingVertical: 10 }}>
                <ActivityIndicator color={theme.colors.primary} />
              </View>
            ) : siteCategories.length === 0 ? (
              <Text style={styles.muted}>No categories found for this site.</Text>
            ) : (
              <View style={styles.chipsWrap}>
                {siteCategories.map((c) => (
                  <Chip
                    key={c.category_id}
                    label={c.name}
                    selected={selectedCategoryIds.includes(c.category_id)}
                    onPress={() => toggleCategory(c.category_id)}
                  />
                ))}
              </View>
            )}

          <View style={styles.divider} />

          <View style={styles.imagesHeader}>
            <Text style={styles.sectionTitle}>Images</Text>
            {imagesLoading ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : (
              <Text style={styles.imagesHint}>Tap to view/replace · Tap empty to upload</Text>
            )}
          </View>

          <View style={styles.imagesGrid}>
            {imageSlots.map((s) => {
              const uri = slotUri(s.key);
              return (
                <Pressable key={s.key} onPress={() => onPressImageTile(s)} style={styles.imageTile}>
                  {uri ? (
                    <Image source={{ uri }} style={styles.tileImg} resizeMode="cover" />
                  ) : (
                    <View style={styles.tileEmpty}>
                      <Feather name="upload" size={16} color={theme.colors.muted} />
                      <Text style={styles.tileLabel}>{s.label}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

            <View style={{ height: 18 }} />

            <PrimaryButton
              title={saving ? "Saving…" : isEdit ? "Save changes" : "Create POI"}
              onPress={onSave}
              disabled={!canSave || saving}
            />

            <View style={{ height: 10 }} />

            <SecondaryButton title="Cancel" onPress={() => router.back()} />

            <View style={{ height: 12 }} />
            <View style={styles.tipRow}>
              <Feather name="info" size={14} color={theme.colors.muted} />
              <Text style={styles.tip}>
                If your API is running on your computer, use your LAN IP (not localhost) on real devices.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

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
  row2: {
    flexDirection: "row",
    gap: 10,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 14,
  },
  mapHeader: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  myLocBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  myLocText: {
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 12,
  },
  locationWarn: {
    marginTop: 8,
    color: theme.colors.warning,
    fontWeight: "800",
    fontSize: 12,
  },
  mapWrap: {
    marginTop: 10,
    height: 220,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
  },
  muted: {
    color: theme.colors.muted,
    lineHeight: 18,
  },
  smallValue: {
    marginTop: 6,
    color: theme.colors.text,
    fontWeight: "700",
  },
  iconRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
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
  tipRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
  },
  tip: {
    flex: 1,
    color: theme.colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
});


