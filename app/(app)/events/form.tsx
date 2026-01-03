import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";

import { apiCreateEvent, apiGetEvent, apiUpdateEvent } from "@/src/api/client";
import type { EventStatus } from "@/src/api/types";
import { useAuth } from "@/src/auth/AuthProvider";
import { Chip } from "@/src/components/Chip";
import { ImageLightbox } from "@/src/components/ImageLightbox";
import { PrimaryButton } from "@/src/components/PrimaryButton";
import { SecondaryButton } from "@/src/components/SecondaryButton";
import { Screen } from "@/src/components/Screen";
import type { UploadFile } from "@/src/lib/imageUpload";
import { toUploadFileFromPickedAsset } from "@/src/lib/imageUpload";
import { theme } from "@/src/theme/theme";

function guessMime(uri: string) {
  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function isValidDate(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s.trim());
}

function isValidTimeOrEmpty(s: string) {
  const t = s.trim();
  if (!t) return true;
  // accept HH:MM (backend will store as time)
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatLocalDate(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatLocalTime(d: Date) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export default function EventFormScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { token } = useAuth();
  const { eventId, mode } = useLocalSearchParams<{ eventId?: string; mode?: string }>();

  const isEdit = !!eventId && mode !== "create";

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<EventStatus>("published");

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [dateSnapshot, setDateSnapshot] = useState<string | null>(null);
  const [timeSnapshot, setTimeSnapshot] = useState<string | null>(null);

  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<UploadFile | null>(null);
  const [lightbox, setLightbox] = useState<{ visible: boolean; uri: string | null; title: string }>({
    visible: false,
    uri: null,
    title: "Image",
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEdit ? "Edit event" : "New event",
    });
  }, [isEdit, navigation]);

  useEffect(() => {
    if (!token || !isEdit || !eventId) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const ev = await apiGetEvent(token, String(eventId));
        if (!alive) return;
        setName(ev.name ?? "");
        setLocation(ev.location ?? "");
        setDate(String(ev.date ?? ""));
        setTime(ev.time ? String(ev.time).slice(0, 5) : "");
        setDescription(ev.description ?? "");
        setStatus((ev.status as EventStatus) ?? "published");
        setExistingImageUrl(ev.image_url ?? null);
      } catch (e: any) {
        Alert.alert("Load failed", e?.message ?? "Unable to load event");
        router.back();
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [eventId, isEdit, router, token]);

  const canSave = useMemo(() => {
    return (
      !!token &&
      !saving &&
      name.trim().length > 0 &&
      location.trim().length > 0 &&
      isValidDate(date) &&
      isValidTimeOrEmpty(time) &&
      description.trim().length > 0
    );
  }, [date, description, location, name, saving, time, token]);

  function currentDateValue() {
    if (isValidDate(date)) {
      const [y, m, d] = date.split("-").map((x) => Number(x));
      const dt = new Date();
      dt.setFullYear(y, (m ?? 1) - 1, d ?? 1);
      dt.setHours(0, 0, 0, 0);
      return dt;
    }
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }

  function currentTimeValue() {
    const now = new Date();
    if (isValidTimeOrEmpty(time) && time.trim()) {
      const [hh, mm] = time.split(":").map((x) => Number(x));
      now.setHours(hh ?? 0, mm ?? 0, 0, 0);
      return now;
    }
    now.setSeconds(0, 0);
    return now;
  }

  function openDatePicker() {
    setDateSnapshot(date);
    setShowDatePicker(true);
  }

  function openTimePicker() {
    setTimeSnapshot(time);
    setShowTimePicker(true);
  }

  function closeDatePicker(commit: boolean) {
    if (!commit && dateSnapshot != null) setDate(dateSnapshot);
    setShowDatePicker(false);
    setDateSnapshot(null);
  }

  function closeTimePicker(commit: boolean) {
    if (!commit && timeSnapshot != null) setTime(timeSnapshot);
    setShowTimePicker(false);
    setTimeSnapshot(null);
  }

  function imageUri() {
    return pendingImage?.uri ?? existingImageUrl;
  }

  async function pickImage() {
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

    try {
      const base = isEdit ? `event-${eventId ?? "edit"}` : "event-new";
      const file = await toUploadFileFromPickedAsset(asset, base);
      setPendingImage(file);
    } catch (e: any) {
      Alert.alert("Image error", e?.message ?? "Could not prepare image for upload");
    }
  }

  function onPressImage() {
    const uri = imageUri();
    if (!uri) {
      pickImage();
      return;
    }

    Alert.alert("Event image", "What would you like to do?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "View",
        onPress: () => setLightbox({ visible: true, uri, title: name || "Event image" }),
      },
      { text: "Replace", onPress: pickImage },
      pendingImage
        ? {
            text: "Remove pending",
            style: "destructive",
            onPress: () => setPendingImage(null),
          }
        : undefined,
    ].filter(Boolean) as any);
  }

  async function onSave() {
    if (!token) return;
    if (!name.trim() || !location.trim() || !description.trim()) {
      Alert.alert("Missing fields", "Name, location, and description are required.");
      return;
    }
    if (!isValidDate(date)) {
      Alert.alert("Invalid date", "Use format YYYY-MM-DD (example: 2025-12-31).");
      return;
    }
    if (!isValidTimeOrEmpty(time)) {
      Alert.alert("Invalid time", "Use format HH:MM (example: 18:30) or leave empty.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        location: location.trim(),
        date: date.trim(),
        time: time.trim() || undefined,
        description: description.trim(),
        status,
        imageFile: pendingImage,
      };

      if (isEdit && eventId) {
        await apiUpdateEvent(token, String(eventId), payload);
        router.back();
      } else {
        await apiCreateEvent(token, payload);
        router.back();
      }
    } catch (e: any) {
      Alert.alert("Save failed", e?.message ?? "Unable to save event");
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
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <Screen style={{ paddingTop: 6 }}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Event</Text>

            <Text style={styles.label}>Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholder="Event name"
              placeholderTextColor={theme.colors.muted}
            />

            <Text style={styles.label}>Location *</Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              style={styles.input}
              placeholder="Event location"
              placeholderTextColor={theme.colors.muted}
            />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Date *</Text>
                <Pressable onPress={openDatePicker} style={styles.pickerInput}>
                  <Text style={[styles.pickerText, !date ? styles.pickerPlaceholder : null]}>
                    {date || "Select date"}
                  </Text>
                  <Feather name="calendar" size={16} color={theme.colors.muted} />
                </Pressable>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Time</Text>
                <Pressable onPress={openTimePicker} style={styles.pickerInput}>
                  <Text style={[styles.pickerText, !time ? styles.pickerPlaceholder : null]}>
                    {time || "Select time"}
                  </Text>
                  <Feather name="clock" size={16} color={theme.colors.muted} />
                </Pressable>
              </View>
            </View>

            <Text style={styles.label}>Status</Text>
            <View style={styles.chipsWrap}>
              {(["published", "draft", "cancelled"] as const).map((s) => (
                <Chip key={s} label={s} selected={status === s} onPress={() => setStatus(s)} />
              ))}
            </View>

            <Text style={styles.label}>Description *</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              style={[styles.input, { minHeight: 110, textAlignVertical: "top" }]}
              multiline
              placeholder="Describe the event…"
              placeholderTextColor={theme.colors.muted}
            />

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Image</Text>
            <Pressable onPress={onPressImage} style={styles.imageWrap}>
              {imageUri() ? (
                <>
                  <Image source={{ uri: imageUri()! }} style={styles.image} resizeMode="cover" />
                  <View pointerEvents="none" style={styles.imageOverlay}>
                    <View style={styles.overlayBadge}>
                      <Feather name="upload" size={14} color="#fff" />
                      <Text style={styles.overlayBadgeText}>Tap to change</Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.imageEmpty}>
                  <View style={styles.emptyIcon}>
                    <Feather name="image" size={18} color={theme.colors.primary} />
                  </View>
                  <Text style={styles.imageEmptyTitle}>Add an image (optional)</Text>
                  <Text style={styles.imageEmptyText}>This will be shown on the event card.</Text>
                </View>
              )}
            </Pressable>

            <View style={{ height: 18 }} />

            <PrimaryButton
              title={saving ? "Saving…" : isEdit ? "Save changes" : "Create event"}
              onPress={onSave}
              disabled={!canSave}
            />

            <View style={{ height: 10 }} />

            <SecondaryButton title="Cancel" onPress={() => router.back()} disabled={saving} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

      {/* Date picker */}
      {Platform.OS === "ios" ? (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => closeDatePicker(false)}
        >
          <Pressable style={styles.pickerBackdrop} onPress={() => closeDatePicker(false)}>
            <Pressable style={styles.pickerSheet} onPress={() => {}}>
              <View style={styles.pickerHeader}>
                <Pressable onPress={() => closeDatePicker(false)} hitSlop={10}>
                  <Text style={styles.pickerHeaderBtn}>Cancel</Text>
                </Pressable>
                <Text style={styles.pickerHeaderTitle}>Select date</Text>
                <Pressable onPress={() => closeDatePicker(true)} hitSlop={10}>
                  <Text style={[styles.pickerHeaderBtn, { color: theme.colors.primary }]}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={currentDateValue()}
                mode="date"
                display="spinner"
                themeVariant="light"
                textColor={theme.colors.text}
                accentColor={theme.colors.primary}
                onChange={(_, selected) => {
                  if (!selected) return;
                  setDate(formatLocalDate(selected));
                }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : (
        showDatePicker && (
          <DateTimePicker
            value={currentDateValue()}
            mode="date"
            display="default"
            onChange={(e: any, selected?: Date) => {
              if (e?.type === "dismissed") {
                closeDatePicker(false);
                return;
              }
              closeDatePicker(true);
              if (!selected) return;
              setDate(formatLocalDate(selected));
            }}
          />
        )
      )}

      {/* Time picker */}
      {Platform.OS === "ios" ? (
        <Modal
          visible={showTimePicker}
          transparent
          animationType="fade"
          onRequestClose={() => closeTimePicker(false)}
        >
          <Pressable style={styles.pickerBackdrop} onPress={() => closeTimePicker(false)}>
            <Pressable style={styles.pickerSheet} onPress={() => {}}>
              <View style={styles.pickerHeader}>
                <Pressable onPress={() => closeTimePicker(false)} hitSlop={10}>
                  <Text style={styles.pickerHeaderBtn}>Cancel</Text>
                </Pressable>
                <Text style={styles.pickerHeaderTitle}>Select time</Text>
                <Pressable onPress={() => closeTimePicker(true)} hitSlop={10}>
                  <Text style={[styles.pickerHeaderBtn, { color: theme.colors.primary }]}>Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={currentTimeValue()}
                mode="time"
                display="spinner"
                themeVariant="light"
                textColor={theme.colors.text}
                accentColor={theme.colors.primary}
                onChange={(_, selected) => {
                  if (!selected) return;
                  setTime(formatLocalTime(selected));
                }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : (
        showTimePicker && (
          <DateTimePicker
            value={currentTimeValue()}
            mode="time"
            display="default"
            onChange={(e: any, selected?: Date) => {
              if (e?.type === "dismissed") {
                closeTimePicker(false);
                return;
              }
              closeTimePicker(true);
              if (!selected) return;
              setTime(formatLocalTime(selected));
            }}
          />
        )
      )}

      <ImageLightbox
        visible={lightbox.visible}
        uri={lightbox.uri}
        title={lightbox.title}
        onClose={() => setLightbox((p) => ({ ...p, visible: false }))}
      />
      </Screen>
    </TouchableWithoutFeedback>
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
  pickerInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 48,
  },
  pickerText: {
    flex: 1,
    color: theme.colors.text,
    fontWeight: "800",
  },
  pickerPlaceholder: {
    color: theme.colors.muted,
    fontWeight: "800",
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingBottom: 18,
  },
  pickerHeader: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerHeaderTitle: {
    color: theme.colors.text,
    fontWeight: "900",
  },
  pickerHeaderBtn: {
    color: theme.colors.muted,
    fontWeight: "900",
  },
  row2: {
    flexDirection: "row",
    gap: 10,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 14,
  },
  imageWrap: {
    marginTop: 8,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
  },
  image: {
    width: "100%",
    height: 200,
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
    height: 200,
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
});


