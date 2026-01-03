import { Modal, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";

import { theme } from "@/src/theme/theme";

export type SelectOption<T extends string> = { key: T; label: string; description?: string };

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  style,
}: {
  label: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (next: T) => void;
  style?: ViewStyle;
}) {
  const [open, setOpen] = useState(false);

  const current = useMemo(
    () => options.find((o) => o.key === value) ?? options[0],
    [options, value]
  );

  return (
    <>
      <View style={[styles.field, style]}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.input, pressed ? { opacity: 0.92 } : null]}
        >
          <Text style={styles.value} numberOfLines={1}>
            {current?.label ?? String(value)}
          </Text>
          <Feather name="chevron-down" size={18} color={theme.colors.muted} />
        </Pressable>
      </View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10}>
              <Feather name="x" size={18} color={theme.colors.muted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
            {options.map((opt) => {
              const selected = opt.key === value;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    onChange(opt.key);
                    setOpen(false);
                  }}
                  style={[styles.option, selected ? styles.optionSelected : null]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, selected ? styles.optionLabelSelected : null]}>
                      {opt.label}
                    </Text>
                    {!!opt.description && <Text style={styles.optionDesc}>{opt.description}</Text>}
                  </View>
                  {selected && <Feather name="check" size={18} color={theme.colors.primary} />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "900",
    color: theme.colors.muted,
  },
  input: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  value: {
    flex: 1,
    color: theme.colors.text,
    fontWeight: "900",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 14,
    paddingTop: 12,
    maxHeight: "70%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    marginBottom: 10,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: theme.colors.text,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: "#fff",
    marginBottom: 10,
  },
  optionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.softGreen,
  },
  optionLabel: {
    fontWeight: "900",
    color: theme.colors.text,
  },
  optionLabelSelected: {
    color: theme.colors.primaryDark,
  },
  optionDesc: {
    marginTop: 4,
    color: theme.colors.muted,
    fontWeight: "700",
    fontSize: 12,
  },
});









