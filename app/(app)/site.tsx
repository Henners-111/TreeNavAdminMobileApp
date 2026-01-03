import { Feather } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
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

import { apiListSites, apiUpdateSite } from "@/src/api/client";
import type { MainLocation } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { ImageLightbox } from "@/src/components/ImageLightbox";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { Screen } from "@/src/components/Screen";
import { SecondaryButton } from "@/src/components/SecondaryButton";
import { Card } from "@/src/components/ui/Card";
import { ScreenHeader } from "@/src/components/ui/ScreenHeader";
import { toUploadFileFromPickedAsset } from "@/src/lib/imageUpload";
import { getSelectedSiteId } from "@/src/lib/secureStore";
import { theme } from "@/src/theme/theme";

function guessMime(uri: string) {
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function toOptionalFloat(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  if (Number.isNaN(n)) return null;
  return n;
}

export default function SiteScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const headerHeight = useHeaderHeight();

  const scrollRef = useRef<ScrollView>(null);
  const fieldY = useRef<Record<string, number>>({});

  function scrollToField(
    key: "name" | "description" | "latitude" | "longitude"
  ) {
    // Android: avoid KeyboardAvoidingView gaps, just scroll to the focused field.
    if (Platform.OS !== "android") return;
    const y = fieldY.current[key];
    if (typeof y !== "number") return;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
    });
  }

  const [siteId, setSiteId] = useState<string | null>(null);
  const [site, setSite] = useState<MainLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  // editable fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  async function load() {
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
      const sites = await apiListSites(token);
      setSite(sites.find((s) => s.main_location_id === id) ?? null);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load site");
      setSite(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const title = useMemo(() => site?.name ?? "Site", [site?.name]);

  useEffect(() => {
    if (!site) return;
    setName(site.name ?? "");
    setDescription(site.description ?? "");
    setLatitude(site.latitude == null ? "" : String(site.latitude));
    setLongitude(site.longitude == null ? "" : String(site.longitude));
  }, [site]);

  const canSaveDetails = useMemo(() => {
    if (!site) return false;
    const lat = toOptionalFloat(latitude);
    const lng = toOptionalFloat(longitude);
    const latOk = latitude.trim().length === 0 || lat != null;
    const lngOk = longitude.trim().length === 0 || lng != null;

    const changed =
      name.trim() !== (site.name ?? "").trim() ||
      description.trim() !== (site.description ?? "").trim() ||
      (latitude.trim() || "") !==
        (site.latitude == null ? "" : String(site.latitude)) ||
      (longitude.trim() || "") !==
        (site.longitude == null ? "" : String(site.longitude));

    return !saving && changed && name.trim().length > 0 && latOk && lngOk;
  }, [description, latitude, longitude, name, saving, site]);

  async function saveDetails() {
    if (!token || !siteId || !site) return;
    if (!name.trim()) {
      Alert.alert("Missing name", "Site name is required.");
      return;
    }

    const lat = toOptionalFloat(latitude);
    const lng = toOptionalFloat(longitude);
    if (latitude.trim().length > 0 && lat == null) {
      Alert.alert(
        "Invalid latitude",
        "Please enter a valid latitude (number)."
      );
      return;
    }
    if (longitude.trim().length > 0 && lng == null) {
      Alert.alert(
        "Invalid longitude",
        "Please enter a valid longitude (number)."
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await apiUpdateSite(token, siteId, {
        name: name.trim(),
        description: description.trim(),
        latitude: lat ?? undefined,
        longitude: lng ?? undefined,
      });
      setSite(updated);
    } catch (e: any) {
      Alert.alert("Save failed", e?.message ?? "Unable to save site changes");
    } finally {
      setSaving(false);
    }
  }

  async function pickAndUpload() {
    if (!token || !siteId) return;

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to pick an image."
      );
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });

    if (res.canceled) return;
    const asset = res.assets[0];
    if (!asset?.uri) return;
    const file = await toUploadFileFromPickedAsset(asset, `site-${siteId}`);

    setSaving(true);
    try {
      const updated = await apiUpdateSite(token, siteId, {
        imageFile: file,
      });
      setSite(updated);
    } catch (e: any) {
      Alert.alert("Upload failed", e?.message ?? "Unable to upload image");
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

  if (error) {
    return (
      <Screen style={styles.center}>
        <Feather name="alert-triangle" size={18} color={theme.colors.danger} />
        <Text style={styles.errorTitle}>Couldn’t load site</Text>
        <Text style={styles.errorBody}>{error}</Text>
        <PrimaryButton
          title="Retry"
          onPress={load}
          style={{ marginTop: 12, alignSelf: "stretch" }}
        />
        <SecondaryButton
          title="Back to Sites"
          onPress={() => router.replace("/(app)/sites")}
          style={{ marginTop: 10, alignSelf: "stretch" }}
        />
      </Screen>
    );
  }

  if (!site) {
    return (
      <Screen style={styles.center}>
        <Feather name="map-pin" size={18} color={theme.colors.muted} />
        <Text style={styles.emptyTitle}>No site selected</Text>
        <Text style={styles.emptyBody}>
          Pick a site first, then come back to edit its details.
        </Text>
        <PrimaryButton
          title="Choose a Site"
          onPress={() => router.replace("/(app)/sites")}
          style={{ marginTop: 12, alignSelf: "stretch" }}
        />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      <KeyboardAvoidingView
        // iOS: push content above keyboard.
        // Android: let the OS handle resize/pan and we scroll to focused inputs manually.
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? headerHeight : 0}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader
            title={title}
            subtitle="Edit site details and cover photo."
          />

          <Card style={{ marginTop: 12 }}>
            <Pressable
              onPress={() => site.image && setLightbox(true)}
              disabled={!site.image || saving}
              accessibilityRole="button"
              accessibilityLabel={
                site.image ? "Open site image fullscreen" : "No site image"
              }
              style={({ pressed }) => [
                styles.imageWrap,
                pressed && site.image && !saving ? { opacity: 0.95 } : null,
                !site.image ? { borderStyle: "dashed" } : null,
              ]}
            >
              {site.image ? (
                <>
                  <Image
                    source={{ uri: site.image }}
                    style={styles.image}
                    resizeMode="cover"
                  />
                  <View pointerEvents="none" style={styles.imageOverlay}>
                    {saving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <View style={styles.overlayBadge}>
                        <Feather name="maximize-2" size={14} color="#fff" />
                        <Text style={styles.overlayBadgeText}>View</Text>
                      </View>
                    )}
                  </View>
                </>
              ) : (
                <View style={styles.imageEmpty}>
                  <View style={styles.emptyIcon}>
                    <Feather
                      name="image"
                      size={18}
                      color={theme.colors.primary}
                    />
                  </View>
                  <Text style={styles.imageEmptyTitle}>Add a cover photo</Text>
                  <Text style={styles.imageEmptyText}>
                    This image is shown as the site’s main header.
                  </Text>
                </View>
              )}
            </Pressable>

            <View style={styles.actions}>
              <PrimaryButton
                title={saving ? "Uploading…" : "Upload from gallery"}
                onPress={pickAndUpload}
                disabled={saving}
              />
              <SecondaryButton
                title="Manage categories"
                onPress={() => router.push("/(app)/categories")}
                disabled={saving}
              />
              <SecondaryButton
                title="Back to POIs"
                onPress={() => router.push("/(app)/pois")}
                disabled={saving}
              />
            </View>

            <View style={styles.tipRow}>
              <Feather name="info" size={14} color={theme.colors.muted} />
              <Text style={styles.tip}>
                Tip: use a wide image (landscape) so it looks good on all
                devices.
              </Text>
            </View>
          </Card>

          <Card style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Site details</Text>

            <View
              onLayout={(e) => {
                fieldY.current.name = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.label}>Name *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                onFocus={() => scrollToField("name")}
                style={styles.input}
                placeholder="Site name"
                placeholderTextColor={theme.colors.muted}
                returnKeyType="next"
              />
            </View>

            <View
              onLayout={(e) => {
                fieldY.current.description = e.nativeEvent.layout.y;
              }}
            >
              <Text style={styles.label}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                onFocus={() => scrollToField("description")}
                style={[
                  styles.input,
                  { minHeight: 90, textAlignVertical: "top" },
                ]}
                multiline
                placeholder="Short description…"
                placeholderTextColor={theme.colors.muted}
              />
            </View>

            <View style={styles.row2}>
              <View
                style={{ flex: 1 }}
                onLayout={(e) => {
                  fieldY.current.latitude = e.nativeEvent.layout.y;
                }}
              >
                <Text style={styles.label}>Latitude</Text>
                <TextInput
                  value={latitude}
                  onChangeText={setLatitude}
                  onFocus={() => scrollToField("latitude")}
                  style={styles.input}
                  placeholder="e.g. 51.5074"
                  placeholderTextColor={theme.colors.muted}
                  keyboardType="numeric"
                />
              </View>
              <View
                style={{ flex: 1 }}
                onLayout={(e) => {
                  fieldY.current.longitude = e.nativeEvent.layout.y;
                }}
              >
                <Text style={styles.label}>Longitude</Text>
                <TextInput
                  value={longitude}
                  onChangeText={setLongitude}
                  onFocus={() => scrollToField("longitude")}
                  style={styles.input}
                  placeholder="e.g. -0.1278"
                  placeholderTextColor={theme.colors.muted}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <PrimaryButton
              title={saving ? "Saving…" : "Save changes"}
              onPress={saveDetails}
              disabled={!canSaveDetails}
              style={{ marginTop: 12 }}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>

      <ImageLightbox
        visible={lightbox}
        uri={site.image ?? null}
        title="Site cover"
        onClose={() => setLightbox(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 6,
  },
  content: {
    paddingBottom: Platform.OS === "android" ? 260 : 40,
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
  emptyTitle: {
    marginTop: 6,
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 16,
  },
  emptyBody: {
    color: theme.colors.muted,
    textAlign: "center",
    lineHeight: 18,
  },
  imageWrap: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
  },
  image: {
    width: "100%",
    height: 220,
  },
  imageOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    alignItems: "flex-end",
    justifyContent: "flex-end",
    padding: 10,
    backgroundColor: "rgba(0,0,0,0.08)",
  },
  overlayBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  overlayBadgeText: {
    color: "#fff",
    fontWeight: "900",
    letterSpacing: 0.2,
    fontSize: 12,
  },
  imageEmpty: {
    height: 220,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  emptyIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: theme.colors.softGreen,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  imageEmptyTitle: {
    color: theme.colors.text,
    fontWeight: "900",
    fontSize: 16,
  },
  imageEmptyText: {
    color: theme.colors.muted,
    textAlign: "center",
    lineHeight: 18,
  },
  actions: {
    marginTop: 12,
    gap: 10,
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
  tipRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  tip: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
});
