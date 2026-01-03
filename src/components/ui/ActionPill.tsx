import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { theme } from "@/src/theme/theme";

export function ActionPill({
  icon,
  label,
  onPress,
  disabled,
  multiline,
  style,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  multiline?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        disabled ? styles.disabled : null,
        pressed && !disabled ? styles.pressed : null,
        style,
      ]}
    >
      <Feather name={icon} size={16} color={disabled ? theme.colors.muted : theme.colors.primary} />
      <Text
        numberOfLines={multiline ? 2 : 1}
        ellipsizeMode="tail"
        style={[styles.text, disabled ? { color: theme.colors.muted } : null]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    minHeight: 44,
  },
  pressed: {
    opacity: 0.92,
  },
  disabled: {
    opacity: 0.65,
  },
  text: {
    color: theme.colors.text,
    fontWeight: "900",
    letterSpacing: 0.2,
    fontSize: 12,
    flexShrink: 1,
    textAlign: "center",
  },
});




