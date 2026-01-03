import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { theme } from "@/src/theme/theme";

export function PrimaryButton({
  title,
  onPress,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        disabled ? styles.disabled : null,
        pressed && !disabled ? styles.pressed : null,
        style,
      ]}
    >
      <Text style={styles.text}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    backgroundColor: "#A6B9AB",
  },
  text: {
    color: "#fff",
    fontWeight: "800",
    letterSpacing: 0.2,
  },
});


