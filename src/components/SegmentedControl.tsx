import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { theme } from "@/src/theme/theme";

export type SegmentedOption<T extends string> = {
  key: T;
  label: string;
};

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  style,
  fullWidth = false,
}: {
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (next: T) => void;
  style?: ViewStyle;
  fullWidth?: boolean;
}) {
  const content = (
    <View style={[styles.track, fullWidth ? styles.trackFull : null, style]}>
      {options.map((opt) => {
        const selected = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            style={({ pressed }) => [
              styles.item,
              fullWidth ? styles.itemFull : null,
              selected ? styles.itemSelected : styles.itemUnselected,
              pressed ? { opacity: 0.9, transform: [{ scale: 0.99 }] } : null,
            ]}
          >
            <Text style={[styles.text, selected ? styles.textSelected : styles.textUnselected]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  if (fullWidth) return content;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {content}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  trackFull: {
    width: "100%",
    justifyContent: "space-between",
  },
  item: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  itemFull: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  itemSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  itemUnselected: {
    backgroundColor: "#FFFFFF",
    borderColor: "transparent",
  },
  text: {
    fontWeight: "900",
    fontSize: 12,
  },
  textSelected: {
    color: "#fff",
  },
  textUnselected: {
    color: theme.colors.text,
  },
});









